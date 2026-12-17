import type { NewsItem } from "./types";
import { titleTokens } from "./text";

const SIMILARITY = 0.6;

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

/** `dup` in `keep` einfließen lassen (Quellen + verlinkte Meldung). */
function absorb(keep: NewsItem, dup: NewsItem): void {
  const names = new Set([...keep.alsoIn, dup.source, ...dup.alsoIn]);
  names.delete(keep.source);
  keep.alsoIn = [...names];
  const links = new Set(keep.related.map((r) => r.link));
  for (const r of [{ title: dup.title, source: dup.source, link: dup.link }, ...dup.related]) {
    if (r.link !== keep.link && !links.has(r.link)) {
      keep.related.push(r);
      links.add(r.link);
    }
  }
}

const copy = (i: NewsItem): NewsItem => ({ ...i, alsoIn: [...i.alsoIn], related: [...(i.related ?? [])] });

/**
 * Stufe 1 (ohne KI, vor dem Claude-Aufruf): gleicher Link oder sehr ähnliche
 * Überschrift. Behalten wird jeweils die älteste Meldung.
 */
export function dedupe(items: NewsItem[]): NewsItem[] {
  const sorted = [...items].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const kept: { item: NewsItem; tokens: Set<string> }[] = [];
  const links = new Set<string>();

  for (const item of sorted) {
    const linkKey = item.link.split("?")[0];
    if (links.has(linkKey)) continue;
    const tokens = titleTokens(item.title);
    const dup = kept.find((k) => jaccard(k.tokens, tokens) >= SIMILARITY);
    if (dup) {
      absorb(dup.item, item);
      continue;
    }
    kept.push({ item: copy(item), tokens });
    links.add(linkKey);
  }
  return kept.map((k) => k.item);
}

/**
 * Stufe 2 (nach dem Claude-Aufruf): Meldungen, die Claude als dasselbe Ereignis
 * erkannt hat (auch mit ganz anderem Titel), zu einer Karte zusammenführen.
 * `duplicates` bildet Meldungs-ID → ID der Meldung zum selben Ereignis ab.
 * Ketten (A→B, B→C) landen in einer Gruppe; sichtbar bleibt die älteste Meldung.
 */
export function mergeDuplicates(items: NewsItem[], duplicates: Record<string, string>): NewsItem[] {
  const present = new Set(items.map((i) => i.id));
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    while (parent.has(x)) x = parent.get(x)!;
    return x;
  };
  for (const [a, b] of Object.entries(duplicates)) {
    if (!present.has(a) || !present.has(b)) continue;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  }

  const groups = new Map<string, NewsItem[]>();
  for (const item of items) {
    const root = find(item.id);
    groups.set(root, [...(groups.get(root) ?? []), item]);
  }

  return [...groups.values()].map((group) => {
    if (group.length === 1) return group[0];
    group.sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
    const keep = copy(group[0]);
    for (const dup of group.slice(1)) absorb(keep, dup);
    // Ohne eigenes Sentiment das einer zusammengeführten Meldung übernehmen
    keep.sentiment ??= group.find((g) => g.sentiment)?.sentiment ?? null;
    return keep;
  });
}
