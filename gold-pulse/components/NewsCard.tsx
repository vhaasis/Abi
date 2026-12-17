"use client";

import { useState } from "react";
import type { NewsItem } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { SentimentBadge } from "./SentimentBadge";

const EDGE = {
  bullish: "before:bg-bull",
  bearish: "before:bg-bear",
  neutral: "before:bg-zinc-600",
  none: "before:bg-zinc-800",
} as const;

export function NewsCard({ item, now }: { item: NewsItem; now: number }) {
  const [open, setOpen] = useState(false);
  const edge = EDGE[item.sentiment?.sentiment ?? "none"];
  const related = item.related ?? [];

  return (
    <li
      className={`relative overflow-hidden rounded-lg border border-line bg-panel px-4 py-3 before:absolute before:inset-y-0 before:left-0 before:w-[3px] ${edge}`}
    >
      <div className="flex items-start justify-between gap-3">
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[15px] leading-snug font-medium text-zinc-100 hover:text-gold"
        >
          {item.title}
        </a>
        <SentimentBadge sentiment={item.sentiment} expanded={open} onClick={() => setOpen((o) => !o)} />
      </div>

      {item.teaser && <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-zinc-400">{item.teaser}</p>}

      {open && (item.sentiment || related.length > 0) && (
        <div className="mt-2 space-y-1.5 rounded bg-white/[0.03] px-2.5 py-1.5 text-[12px] text-zinc-300">
          {item.sentiment && (
            <p>
              <span className="text-zinc-500">KI-Begründung: </span>
              {item.sentiment.reason}
            </p>
          )}
          {related.length > 0 && (
            <div>
              <p className="text-zinc-500">Auch berichtet:</p>
              <ul className="mt-0.5 space-y-0.5">
                {related.map((r) => (
                  <li key={r.link} className="truncate">
                    <span className="font-mono text-[11px] text-zinc-500">{r.source} · </span>
                    <a href={r.link} target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-gold">
                      {r.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-x-2 font-mono text-[11px] text-zinc-500">
        <span className="text-zinc-400">{item.source}</span>
        {item.alsoIn.length > 0 && <span>+ {item.alsoIn.join(", ")}</span>}
        {related.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="rounded px-1 text-zinc-400 underline decoration-dotted underline-offset-2 hover:text-gold"
          >
            {related.length + 1} Berichte
          </button>
        )}
        <span aria-hidden>·</span>
        <time dateTime={item.publishedAt} title={new Date(item.publishedAt).toLocaleString("de-DE")}>
          {timeAgo(item.publishedAt, now)}
        </time>
      </div>
    </li>
  );
}
