import Parser from "rss-parser";
import { FEEDS, FEED_TIMEOUT_MS, MAX_AGE_MS, type FeedConfig } from "./feeds.config";
import { isRelevant } from "./keywords";
import { hash, makeTeaser, stripHtml } from "./text";
import type { NewsItem, SourceStatus } from "./types";

const parser = new Parser();

async function fetchFeed(feed: FeedConfig): Promise<NewsItem[]> {
  const res = await fetch(feed.url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; GoldPulse/1.0; RSS reader)" },
    signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const parsed = await parser.parseString(await res.text());
  const now = Date.now();

  const items: NewsItem[] = [];
  for (const entry of parsed.items) {
    const title = stripHtml(entry.title ?? "");
    const link = entry.link ?? "";
    if (!title || !link) continue;
    const date = new Date(entry.isoDate ?? entry.pubDate ?? "");
    if (Number.isNaN(date.getTime())) continue;
    if (now - date.getTime() > MAX_AGE_MS) continue;
    // Nur der Snippet für den Teaser – kompletter Artikelinhalt wird nicht übernommen.
    const teaser = makeTeaser(entry.contentSnippet ?? entry.summary, title);
    if (!isRelevant(`${title} ${teaser}`)) continue;
    items.push({
      id: hash(link),
      title,
      teaser,
      source: feed.name,
      publishedAt: date.toISOString(),
      link,
      alsoIn: [],
      related: [],
      sentiment: null,
    });
  }
  return items;
}

/** Lädt alle aktiven Feeds parallel. Ein ausgefallener Feed stoppt die anderen nicht. */
export async function fetchAllFeeds(): Promise<{ items: NewsItem[]; sources: SourceStatus[] }> {
  const active = FEEDS.filter((f) => f.enabled);
  const results = await Promise.allSettled(active.map(fetchFeed));

  const items: NewsItem[] = [];
  const sources: SourceStatus[] = [];
  results.forEach((r, i) => {
    const feed = active[i];
    const label = `${feed.name} (${new URL(feed.url).pathname})`;
    if (r.status === "fulfilled") {
      items.push(...r.value);
      sources.push({ name: label, ok: true, items: r.value.length });
    } else {
      const err = r.reason instanceof Error ? r.reason.message : String(r.reason);
      console.warn(`[feeds] ${feed.url} fehlgeschlagen: ${err}`);
      sources.push({ name: label, ok: false, items: 0, error: err });
    }
  });
  return { items, sources };
}
