import type { NewsItem } from "@/lib/types";

const DAY = 24 * 60 * 60 * 1000;

export function SummaryBar({ items, now }: { items: NewsItem[]; now: number }) {
  const recent = items.filter((i) => now - Date.parse(i.publishedAt) <= DAY && i.sentiment);
  const c = { bullish: 0, bearish: 0, neutral: 0 };
  for (const i of recent) c[i.sentiment!.sentiment]++;
  const total = recent.length;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  const bias =
    !total ? null : c.bullish > c.bearish ? "bullish" : c.bearish > c.bullish ? "bearish" : "neutral";

  return (
    <section className="rounded-lg border border-line bg-panel px-4 py-3" aria-label="Stimmung der letzten 24 Stunden">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[11px] font-semibold tracking-[0.14em] text-zinc-500 uppercase">Stimmung · 24 h</h2>
        <span className="font-mono text-[11px] text-zinc-500">{total} bewertet</span>
      </div>

      {total === 0 ? (
        <div className="mt-2.5 h-2 rounded-full bg-zinc-800" />
      ) : (
        <div className="mt-2.5 flex h-2 gap-0.5 overflow-hidden rounded-full">
          {c.bullish > 0 && <div className="bg-bull" style={{ width: `${pct(c.bullish)}%` }} />}
          {c.neutral > 0 && <div className="bg-zinc-600" style={{ width: `${pct(c.neutral)}%` }} />}
          {c.bearish > 0 && <div className="bg-bear" style={{ width: `${pct(c.bearish)}%` }} />}
        </div>
      )}

      <div className="mt-2 flex justify-between font-mono text-[12px]">
        <span className="text-bull">▲ {pct(c.bullish)}% <span className="text-zinc-500">({c.bullish})</span></span>
        <span className="text-zinc-400">■ {pct(c.neutral)}% <span className="text-zinc-500">({c.neutral})</span></span>
        <span className="text-bear">▼ {pct(c.bearish)}% <span className="text-zinc-500">({c.bearish})</span></span>
      </div>
      {bias && (
        <p className="mt-1.5 text-[12px] text-zinc-400">
          Überwiegend{" "}
          <span className={bias === "bullish" ? "text-bull" : bias === "bearish" ? "text-bear" : "text-zinc-300"}>
            {bias === "bullish" ? "bullish" : bias === "bearish" ? "bearish" : "ausgeglichen"}
          </span>{" "}
          für Gold
        </p>
      )}
    </section>
  );
}
