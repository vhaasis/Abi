import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { readJson, writeJson } from "./cache";
import { hash } from "./text";
import type { NewsItem, SentimentResult, SentimentState } from "./types";

const MODEL = "claude-haiku-5-5";
const BATCH_SIZE = 20;
const CACHE_FILE = "sentiment-cache.json";
const DUP_FILE = "duplicates.json";
/** Bekannte Meldungen in diesem Zeitfenster gehen als Vergleich für Duplikate mit. */
const DUP_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_KNOWN = 40;
const RATE_LIMIT_BACKOFF_MS = 60 * 1000;

const SYSTEM_PROMPT = `Du bist Analyst für den Goldmarkt (XAU/USD). Du bekommst eine nummerierte Liste neuer Finanz-Schlagzeilen (teils mit kurzem Teaser) und schätzt für jede ein, wie sie kurzfristig auf den Goldpreis in US-Dollar wirkt. Außerdem erkennst du Meldungen, die über dasselbe Ereignis berichten.

Typische Zusammenhänge:
- BULLISH für Gold: Zinssenkungen oder dovishe Fed-Signale, schwacher US-Dollar (fallender DXY), fallende Realrenditen bzw. US-Renditen, hohe oder steigende Inflation, geopolitische Krisen, Kriege und Unsicherheit (Safe-Haven-Nachfrage), Goldkäufe von Zentralbanken, ETF-Zuflüsse, schwache US-Konjunkturdaten (z. B. schwache NFP, steigende Arbeitslosigkeit, schwache PMIs).
- BEARISH für Gold: Zinserhöhungen oder hawkishe Fed-Signale, starker US-Dollar, steigende Realrenditen bzw. US-Renditen, starke US-Konjunkturdaten (sie stützen Dollar und Renditen), Risk-on-Stimmung mit Abzug aus sicheren Häfen, Entspannung geopolitischer Konflikte, ETF-Abflüsse, Zentralbank-Verkäufe.
- NEUTRAL: kein klarer Bezug zu Gold, gemischte Signale, oder Daten genau im Rahmen der Erwartung.

Regeln:
- Beziehe Erwartungen mit ein: "X vs Y estimate" – entscheidend ist die Abweichung von der Prognose, nicht der absolute Wert.
- Meldungen über Gold selbst: Ein gemeldeter Kursanstieg ist bullish, ein Kursrückgang bearish.
- confidence (0–100): wie sicher die Richtung ist. Indirekte oder schwache Zusammenhänge höchstens 60.
- reason: höchstens 15 Wörter, auf Deutsch, nennt den Wirkmechanismus (z. B. "Schwache Arbeitsmarktdaten erhöhen Chance auf Fed-Zinssenkung").
- Gib für jede neue Meldung genau einen Eintrag mit ihrer Nummer als id zurück.

Duplikate (Feld duplicate_of):
- Ein Duplikat berichtet über dasselbe konkrete Ereignis wie eine andere Meldung: dieselbe Datenveröffentlichung (z. B. dieselben US-Erstanträge), dieselbe Notenbank-Entscheidung, dieselbe Aussage derselben Person, dasselbe Einzelereignis. Die Überschriften dürfen völlig unterschiedlich formuliert sein.
- Gib dann die Nummer der anderen Meldung als Text an: "3" für eine neue Meldung oder "K2" für eine bereits bekannte Meldung. Sonst null.
- Nur dasselbe Thema reicht NICHT: zwei verschiedene Fed-Redner, zwei verschiedene Datenreihen oder ein allgemeiner Marktbericht ("session wrap", Tagesüberblick) und eine Einzelmeldung sind keine Duplikate.
- Im Zweifel null.`;

const BatchSchema = z.object({
  results: z.array(
    z.object({
      id: z.number().int(),
      sentiment: z.enum(["bullish", "bearish", "neutral"]),
      confidence: z.number(),
      reason: z.string(),
      duplicate_of: z.string().nullable(),
    }),
  ),
});

type Cache = Record<string, SentimentResult>;
/** Meldungs-ID → ID einer Meldung zum selben Ereignis */
export type DuplicateMap = Record<string, string>;

let backoffUntil = 0;
let cacheMemo: Cache | null = null;
let dupMemo: DuplicateMap | null = null;

async function loadCache(): Promise<Cache> {
  if (!cacheMemo) cacheMemo = await readJson<Cache>(CACHE_FILE, {});
  return cacheMemo;
}

async function loadDuplicates(): Promise<DuplicateMap> {
  if (!dupMemo) dupMemo = await readJson<DuplicateMap>(DUP_FILE, {});
  return dupMemo;
}

export const cacheKey = (item: Pick<NewsItem, "title" | "teaser">) =>
  hash(`${item.title}\n${item.teaser}`);

function clampReason(reason: string): string {
  const words = reason.trim().split(/\s+/);
  return words.length > 15 ? words.slice(0, 15).join(" ") + "…" : reason.trim();
}

const stamp = (it: NewsItem) => `${it.source}, ${it.publishedAt.slice(0, 16).replace("T", " ")} UTC`;

/** Bereits bewertete Meldungen aus der Nähe des Batch-Zeitraums – Vergleichsbasis für Duplikate. */
function pickKnown(batch: NewsItem[], all: NewsItem[]): NewsItem[] {
  const times = batch.map((b) => Date.parse(b.publishedAt));
  const from = Math.min(...times) - DUP_WINDOW_MS;
  const to = Math.max(...times) + DUP_WINDOW_MS;
  const inBatch = new Set(batch.map((b) => b.id));
  return all
    .filter((it) => it.sentiment && !inBatch.has(it.id))
    .filter((it) => {
      const t = Date.parse(it.publishedAt);
      return t >= from && t <= to;
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, MAX_KNOWN);
}

interface BatchResult {
  sentiment: SentimentResult;
  duplicateOf: string | null; // Meldungs-ID
}

async function classifyBatch(client: Anthropic, batch: NewsItem[], known: NewsItem[]): Promise<Map<number, BatchResult>> {
  const list = batch
    .map((it, i) => `${i + 1}. ${it.title} (${stamp(it)})${it.teaser ? `\n   Teaser: ${it.teaser}` : ""}`)
    .join("\n");
  const knownList = known.map((it, i) => `K${i + 1}. ${it.title} (${stamp(it)})`).join("\n");

  const content =
    `Bewerte diese ${batch.length} neuen Meldungen:\n\n${list}` +
    (known.length
      ? `\n\nBereits bekannte Meldungen (nicht bewerten, nur zum Abgleich für duplicate_of):\n\n${knownList}`
      : "");

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    output_config: { effort: "low", format: zodOutputFormat(BatchSchema) },
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") throw new Error("Anfrage vom Modell abgelehnt");
  if (!response.parsed_output) throw new Error(`Keine gültige JSON-Antwort (stop_reason: ${response.stop_reason})`);

  // "3" → batch[2].id, "K2" → known[1].id
  const resolve = (ref: string | null, self: number): string | null => {
    const m = ref?.trim().match(/^(K?)(\d+)$/i);
    if (!m) return null;
    const n = Number(m[2]) - 1;
    if (m[1]) return known[n]?.id ?? null;
    return n !== self ? (batch[n]?.id ?? null) : null;
  };

  const out = new Map<number, BatchResult>();
  for (const r of response.parsed_output.results) {
    const idx = r.id - 1;
    if (idx < 0 || idx >= batch.length) continue;
    out.set(idx, {
      sentiment: {
        sentiment: r.sentiment,
        confidence: Math.round(Math.min(100, Math.max(0, r.confidence))),
        reason: clampReason(r.reason),
      },
      duplicateOf: resolve(r.duplicate_of, idx),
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
): Promise<{ items: NewsItem[]; duplicates: DuplicateMap; state: SentimentState; message?: string }> {
  const cache = await loadCache();
  const duplicates = await loadDuplicates();
  const withCached = items.map((it) => ({ ...it, sentiment: cache[cacheKey(it)] ?? null }));
  const todo = withCached.filter((it) => !it.sentiment);
  if (!todo.length) return { items: withCached, duplicates, state: "ok" };

  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      items: withCached,
      duplicates,
      state: "missing_key",
      message: "ANTHROPIC_API_KEY fehlt – News werden ohne KI-Einschätzung angezeigt.",
    };
  }
  if (Date.now() < backoffUntil) {
    return { items: withCached, duplicates, state: "rate_limited", message: "API-Limit erreicht – neuer Versuch in Kürze." };
  }

  const client = new Anthropic({ maxRetries: 1, timeout: 60_000 });
  let state: SentimentState = "ok";
  let message: string | undefined;

  for (let start = 0; start < todo.length; start += BATCH_SIZE) {
    const batch = todo.slice(start, start + BATCH_SIZE);
    try {
      // Frühere Batches dieses Laufs sind jetzt ebenfalls "bekannt"
      const results = await classifyBatch(client, batch, pickKnown(batch, withCached));
      batch.forEach((it, i) => {
        const r = results.get(i);
        if (!r) return;
        it.sentiment = r.sentiment;
        cache[cacheKey(it)] = r.sentiment;
        if (r.duplicateOf) duplicates[it.id] = r.duplicateOf;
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
  // Einträge zu Meldungen, die es nicht mehr gibt (älter als 7 Tage), entfernen
  const ids = new Set(items.map((i) => i.id));
  for (const id of Object.keys(duplicates)) if (!ids.has(id)) delete duplicates[id];
  await writeJson(DUP_FILE, duplicates).catch((e) => console.warn("[sentiment] Duplikate nicht gespeichert:", e));
  // `todo` enthält dieselben Objekte wie `withCached` → Ergebnisse sind schon eingetragen.
  return { items: withCached, duplicates, state, message };
}
