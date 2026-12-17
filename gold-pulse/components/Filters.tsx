export type SentimentFilter = "all" | "bullish" | "bearish" | "neutral";
export type RangeFilter = "1h" | "24h" | "7d";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; cls?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-md border border-line bg-panel p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition ${
              active ? `bg-white/10 ${o.cls ?? "text-zinc-100"}` : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Filters(props: {
  sentiment: SentimentFilter;
  range: RangeFilter;
  onSentiment: (v: SentimentFilter) => void;
  onRange: (v: RangeFilter) => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="sm:flex-1">
        <Segmented
          label="Sentiment"
          value={props.sentiment}
          onChange={props.onSentiment}
          options={[
            { value: "all", label: "Alle" },
            { value: "bullish", label: "Bullish", cls: "text-bull" },
            { value: "bearish", label: "Bearish", cls: "text-bear" },
            { value: "neutral", label: "Neutral" },
          ]}
        />
      </div>
      <Segmented
        label="Zeitraum"
        value={props.range}
        onChange={props.onRange}
        options={[
          { value: "1h", label: "1 h" },
          { value: "24h", label: "24 h" },
          { value: "7d", label: "7 Tage" },
        ]}
      />
    </div>
  );
}
