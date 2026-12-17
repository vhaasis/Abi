import { readJson, writeJson } from "./cache";
import { dedupe, mergeDuplicates } from "./dedupe";
import { FEED_FORCE_MIN_INTERVAL_MS, FEED_MIN_INTERVAL_MS, MAX_AGE_MS } from "./feeds.config";
import { fetchAllFeeds } from "./fetchFeeds";
import { applySentiment } from "./sentiment";
import type { NewsItem, NewsResponse } from "./types";

const STORE_FILE = "news-store.json";

let last: NewsResponse | null = null;
let lastAt = 0;
let inFlight: Promise<NewsResponse> | null = null;

/**
 * Feeds laden → filtern → Duplikate entfernen → Sentiment.
 * Meldungen werden in data/news-store.json gesammelt, damit der 7-Tage-Filter
 * auch dann funktioniert, wenn ein Feed nur die letzten 10 Einträge liefert.
 */
async function run(): Promise<NewsResponse> {
  const stored = await readJson<NewsItem[]>(STORE_FILE, []);
  const { items: fresh, sources } = await fetchAllFeeds();

  const cutoff = Date.now() - MAX_AGE_MS;
  const merged = new Map<string, NewsItem>();
  for (const it of stored) if (Date.parse(it.publishedAt) >= cutoff) merged.set(it.id, it);
  for (const it of fresh) {
    const prev = merged.get(it.id);
    merged.set(it.id, { ...it, alsoIn: prev?.alsoIn ?? [], related: prev?.related ?? [] });
  }

  const unique = dedupe([...merged.values()]);
  const { items: rated, duplicates, state, message } = await applySentiment(unique);

  // Gespeichert wird vor dem KI-Zusammenführen, damit Duplikate beim nächsten Lauf
  // wieder korrekt einer Gruppe zugeordnet werden können.
  await writeJson(STORE_FILE, rated).catch((e) => console.warn("[news] Speichern fehlgeschlagen:", e));

  const items = mergeDuplicates(rated, duplicates);
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return {
    items,
    sources,
    sentimentStatus: { state, message },
    fetchedAt: new Date().toISOString(),
  };
}

export async function getNews(force = false): Promise<NewsResponse> {
  const age = Date.now() - lastAt;
  const minAge = force ? FEED_FORCE_MIN_INTERVAL_MS : FEED_MIN_INTERVAL_MS;
  // Nach einem Sentiment-Fehler früher erneut versuchen, sobald jemand aktualisiert.
  if (last && age < minAge && !(force && last.sentimentStatus.state !== "ok" && age > 5000)) return last;
  if (!inFlight) {
    inFlight = run()
      .then((r) => {
        last = r;
        lastAt = Date.now();
        return r;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}
