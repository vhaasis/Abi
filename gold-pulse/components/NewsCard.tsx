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

      {open && item.sentiment && (
        <p className="mt-2 rounded bg-white/[0.03] px-2.5 py-1.5 text-[12px] text-zinc-300">
          <span className="text-zinc-500">KI-Begründung: </span>
          {item.sentiment.reason}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-x-2 font-mono text-[11px] text-zinc-500">
        <span className="text-zinc-400">{item.source}</span>
        {item.alsoIn.length > 0 && <span>+ {item.alsoIn.join(", ")}</span>}
        <span aria-hidden>·</span>
        <time dateTime={item.publishedAt} title={new Date(item.publishedAt).toLocaleString("de-DE")}>
          {timeAgo(item.publishedAt, now)}
        </time>
      </div>
    </li>
  );
}
