import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { readJson, writeJson } from "./cache";
import { hash } from "./text";
import type { NewsItem, SentimentResult, SentimentState } from "./types";

const MODEL = "claude-haiku-5-5";
const BATCH_SIZE = 20;
const CACHE_FILE = "sentiment-cache.json";
const RATE_LIMIT_BACKOFF_MS = 60 * 1000;

const SYSTEM_PROMPT = `Du bist Analyst für den Goldmarkt (XAU/USD). Du bekommst eine nummerierte Liste von Finanz-Schlagzeilen (teils mit kurzem Teaser) und schätzt für jede ein, wie sie kurzfristig auf den Goldpreis in US-Dollar wirkt.

Typische Zusammenhänge:
- BULLISH für Gold: Zinssenkungen oder dovishe Fed-Signale, schwacher US-Dollar (fallender DXY), fallende Realrenditen bzw. US-Renditen, hohe oder steigende Inflation, geopolitische Krisen, Kriege und Unsicherheit (Safe-Haven-Nachfrage), Goldkäufe von Zentralbanken, ETF-Zuflüsse, schwache US-Konjunkturdaten (z. B. schwache NFP, steigende Arbeitslosigkeit, schwache PMIs).
- BEARISH für Gold: Zinserhöhungen oder hawkishe Fed-Signale, starker US-Dollar, steigende Realrenditen bzw. US-Renditen, starke US-Konjunkturdaten (sie stützen Dollar und Renditen), Risk-on-Stimmung mit Abzug aus sicheren Häfen, Entspannung geopolitischer Konflikte, ETF-Abflüsse, Zentralbank-Verkäufe.
- NEUTRAL: kein klarer Bezug zu Gold, gemischte Signale, oder Daten genau im Rahmen der Erwartung.

Regeln:
- Beziehe Erwartungen mit ein: "X vs Y estimate" – entscheidend ist die Abweichung von der Prognose, nicht der absolute Wert.
- Meldungen über Gold selbst: Ein gemeldeter Kursanstieg ist bullish, ein Kursrückgang bearish.
- confidence (0–100): wie sicher die Richtung ist. Indirekte oder schwache Zusammenhänge höchstens 60.
- reason: höchstens 15 Wörter, auf Deutsch, nennt den Wirkmechanismus (z. B. "Schwache Arbeitsmarktdaten erhöhen Chance auf Fed-Zinssenkung").
- Gib für jede Meldung genau einen Eintrag mit ihrer Nummer als id zurück.`;

const BatchSchema = z.object({
  results: z.array(
    z.object({
      id: z.number().int(),
      sentiment: z.enum(["bullish", "bearish", "neutral"]),
      confidence: z.number(),
      reason: z.string(),
    }),
  ),
});

type Cache = Record<string, SentimentResult>;

let backoffUntil = 0;
let cacheMemo: Cache | null = null;

async function loadCache(): Promise<Cache> {
  if (!cacheMemo) cacheMemo = await readJson<Cache>(CACHE_FILE, {});
  return cacheMemo;
}

export const cacheKey = (item: Pick<NewsItem, "title" | "teaser">) =>
  hash(`${item.title}\n${item.teaser}`);

function clampReason(reason: string): string {
  const words = reason.trim().split(/\s+/);
  return words.length > 15 ? words.slice(0, 15).join(" ") + "…" : reason.trim();
}

async function classifyBatch(client: Anthropic, batch: NewsItem[]): Promise<Map<number, SentimentResult>> {
  const list = batch
    .map((it, i) => `${i + 1}. ${it.title}${it.teaser ? `\n   Teaser: ${it.teaser}` : ""}`)
    .join("\n");

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    output_config: { effort: "low", format: zodOutputFormat(BatchSchema) },
    messages: [{ role: "user", content: `Bewerte diese ${batch.length} Meldungen:\n\n${list}` }],
  });

  if (response.stop_reason === "refusal") throw new Error("Anfrage vom Modell abgelehnt");
  if (!response.parsed_output) throw new Error(`Keine gültige JSON-Antwort (stop_reason: ${response.stop_reason})`);

  const out = new Map<number, SentimentResult>();
  for (const r of response.parsed_output.results) {
    if (r.id < 1 || r.id > batch.length) continue;
    out.set(r.id - 1, {
      sentiment: r.sentiment,
      confidence: Math.round(Math.min(100, Math.max(0, r.confidence))),
      reason: clampReason(r.reason),
    });
  }
  return out;
}

/**
 * Ergänzt das Sentiment. Bereits bewertete Meldungen kommen aus dem Cache;
 * nur neue gehen gebündelt an die API. Fehler lassen Meldungen unbewertet.
 */
export async function applySentiment(
  items: NewsItem[],
): Promise<{ items: NewsItem[]; state: SentimentState; message?: string }> {
  const cache = await loadCache();
  const withCached = items.map((it) => ({ ...it, sentiment: cache[cacheKey(it)] ?? null }));
  const todo = withCached.filter((it) => !it.sentiment);
  if (!todo.length) return { items: withCached, state: "ok" };

  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      items: withCached,
      state: "missing_key",
      message: "ANTHROPIC_API_KEY fehlt – News werden ohne KI-Einschätzung angezeigt.",
    };
  }
  if (Date.now() < backoffUntil) {
    return { items: withCached, state: "rate_limited", message: "API-Limit erreicht – neuer Versuch in Kürze." };
  }

  const client = new Anthropic({ maxRetries: 1, timeout: 60_000 });
  let state: SentimentState = "ok";
  let message: string | undefined;

  for (let start = 0; start < todo.length; start += BATCH_SIZE) {
    const batch = todo.slice(start, start + BATCH_SIZE);
    try {
      const results = await classifyBatch(client, batch);
      batch.forEach((it, i) => {
        const r = results.get(i);
        if (r) {
          it.sentiment = r;
          cache[cacheKey(it)] = r;
        }
      });
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) {
        backoffUntil = Date.now() + RATE_LIMIT_BACKOFF_MS;
        state = "rate_limited";
        message = "API-Limit erreicht – neuer Versuch in Kürze.";
      } else if (err instanceof Anthropic.AuthenticationError) {
        state = "error";
        message = "API-Key ungültig – bitte ANTHROPIC_API_KEY prüfen.";
      } else if (err instanceof Anthropic.APIConnectionError) {
        state = "error";
        message = "Claude-API nicht erreichbar – neuer Versuch beim nächsten Refresh.";
      } else if (err instanceof Anthropic.APIError) {
        state = "error";
        message = `Claude-API-Fehler ${err.status ?? ""}: ${err.message}`.trim();
      } else {
        state = "error";
        message = err instanceof Error ? err.message : String(err);
      }
      console.warn(`[sentiment] ${message}`);
      break; // restliche Batches beim nächsten Refresh
    }
  }

  await writeJson(CACHE_FILE, cache).catch((e) => console.warn("[sentiment] Cache nicht gespeichert:", e));
  // `todo` enthält dieselben Objekte wie `withCached` → Ergebnisse sind schon eingetragen.
  return { items: withCached, state, message };
}
