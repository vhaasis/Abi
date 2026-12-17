import type { NewsItem } from "./types";
import { titleTokens } from "./text";

const SIMILARITY = 0.6;

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

/**
 * Entfernt Duplikate (gleicher Link oder sehr ähnliche Überschrift).
 * Behalten wird jeweils die älteste Meldung; weitere Quellen landen in `alsoIn`.
 */
export function dedupe(items: NewsItem[]): NewsItem[] {
  const sorted = [...items].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const kept: { item: NewsItem; tokens: Set<string> }[] = [];
  const links = new Map<string, NewsItem>();

  for (const item of sorted) {
    const linkKey = item.link.split("?")[0];
    if (links.has(linkKey)) continue;
    const tokens = titleTokens(item.title);
    const dup = kept.find((k) => jaccard(k.tokens, tokens) >= SIMILARITY);
    if (dup) {
      const names = new Set([...dup.item.alsoIn, item.source, ...item.alsoIn]);
      names.delete(dup.item.source);
      dup.item.alsoIn = [...names];
      continue;
    }
    const copy = { ...item, alsoIn: [...item.alsoIn] };
    kept.push({ item: copy, tokens });
    links.set(linkKey, copy);
  }
  return kept.map((k) => k.item);
}
