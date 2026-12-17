import type { SentimentResult } from "@/lib/types";

const STYLES = {
  bullish: { label: "BULLISH", cls: "bg-bull/15 text-bull ring-bull/40", arrow: "▲" },
  bearish: { label: "BEARISH", cls: "bg-bear/15 text-bear ring-bear/40", arrow: "▼" },
  neutral: { label: "NEUTRAL", cls: "bg-zinc-500/15 text-zinc-300 ring-zinc-500/40", arrow: "■" },
} as const;

export function SentimentBadge({
  sentiment,
  onClick,
  expanded,
}: {
  sentiment: SentimentResult | null;
  onClick?: () => void;
  expanded?: boolean;
}) {
  if (!sentiment) {
    return (
      <span
        title="Noch keine KI-Einschätzung"
        className="inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-500 ring-1 ring-inset ring-zinc-700"
      >
        –
      </span>
    );
  }
  const s = STYLES[sentiment.sentiment];
  return (
    <button
      type="button"
      onClick={onClick}
      title={sentiment.reason}
      aria-expanded={expanded}
      aria-label={`${s.label}, ${sentiment.confidence} Prozent. Begründung anzeigen`}
      className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ring-1 ring-inset transition hover:brightness-125 ${s.cls}`}
    >
      <span className="text-[8px]">{s.arrow}</span>
      {s.label}
      <span className="opacity-70">{sentiment.confidence}%</span>
    </button>
  );
}
