"use client";

import { useEffect, useRef, useState } from "react";
import type { PriceResponse } from "@/lib/types";

const fmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Header({
  price,
  onRefresh,
  refreshing,
  fetchedAt,
}: {
  price: PriceResponse | null;
  onRefresh: () => void;
  refreshing: boolean;
  fetchedAt: string | null;
}) {
  const prev = useRef<number | null>(null);
  const [tick, setTick] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    const p = price?.price ?? null;
    if (p != null && prev.current != null && p !== prev.current) {
      setTick(p > prev.current ? "up" : "down");
      const t = setTimeout(() => setTick(null), 1500);
      prev.current = p;
      return () => clearTimeout(t);
    }
    prev.current = p;
  }, [price?.price]);

  const priceCls = tick === "up" ? "text-bull" : tick === "down" ? "text-bear" : "text-zinc-100";

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-50" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gold" />
          </span>
          <h1 className="text-[17px] font-semibold tracking-tight">
            Gold <span className="text-gold">Pulse</span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right leading-tight" title={price?.error ? `Kursquelle: ${price.error}` : undefined}>
            <div className="font-mono text-[10px] tracking-wider text-zinc-500">XAU/USD</div>
            <div className={`font-mono text-[15px] font-semibold tabular-nums transition-colors ${priceCls}`}>
              {price?.price != null ? fmt.format(price.price) : "—"}
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="News aktualisieren"
            title={fetchedAt ? `Zuletzt aktualisiert: ${new Date(fetchedAt).toLocaleTimeString("de-DE")}` : "Aktualisieren"}
            className="grid h-9 w-9 place-items-center rounded-md border border-line bg-panel text-zinc-300 transition hover:border-gold/50 hover:text-gold disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
