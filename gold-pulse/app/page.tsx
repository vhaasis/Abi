"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Filters, type RangeFilter, type SentimentFilter } from "@/components/Filters";
import { Header } from "@/components/Header";
import { NewsCard } from "@/components/NewsCard";
import { SummaryBar } from "@/components/SummaryBar";
import type { NewsResponse, PriceResponse } from "@/lib/types";

const NEWS_INTERVAL = 5 * 60 * 1000;
const PRICE_INTERVAL = 60 * 1000;
const RANGE_MS: Record<RangeFilter, number> = { "1h": 3600e3, "24h": 86400e3, "7d": 7 * 86400e3 };

export default function Home() {
  const [news, setNews] = useState<NewsResponse | null>(null);
  const [price, setPrice] = useState<PriceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [netError, setNetError] = useState<string | null>(null);
  const [sentiment, setSentiment] = useState<SentimentFilter>("all");
  const [range, setRange] = useState<RangeFilter>("24h");
  const [now, setNow] = useState(0); // wird im Effect gesetzt (kein Date.now() beim Rendern)

  const loadNews = useCallback(async (force: boolean) => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/news${force ? "?refresh=1" : ""}`, { cache: "no-store" });
      const data = (await res.json()) as NewsResponse;
      // Bei Serverfehler alte Liste behalten
      if (res.ok || data.items.length) setNews(data);
      setNetError(res.ok ? null : data.sentimentStatus.message ?? "Fehler beim Laden");
    } catch {
      setNetError("Keine Verbindung – zeige zuletzt geladene News.");
    } finally {
      setRefreshing(false);
      setLoading(false);
      setNow(Date.now());
    }
  }, []);

  const loadPrice = useCallback(async () => {
    try {
      const res = await fetch("/api/price", { cache: "no-store" });
      setPrice((await res.json()) as PriceResponse);
    } catch {
      /* Kurs ist optional */
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initiales Laden
    setNow(Date.now());
    loadNews(false);
    loadPrice();
    const n = setInterval(() => loadNews(false), NEWS_INTERVAL);
    const p = setInterval(loadPrice, PRICE_INTERVAL);
    const t = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => [n, p, t].forEach(clearInterval);
  }, [loadNews, loadPrice]);

  const visible = useMemo(() => {
    if (!news) return [];
    return news.items.filter(
      (i) =>
        now - Date.parse(i.publishedAt) <= RANGE_MS[range] &&
        (sentiment === "all" || i.sentiment?.sentiment === sentiment),
    );
  }, [news, now, range, sentiment]);

  const failed = news?.sources.filter((s) => !s.ok) ?? [];
  const status = news?.sentimentStatus;

  return (
    <>
      <Header
        price={price}
        refreshing={refreshing}
        fetchedAt={news?.fetchedAt ?? null}
        onRefresh={() => {
          loadNews(true);
          loadPrice();
        }}
      />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-3 px-4 pt-4 pb-24">
        {netError && <Notice tone="error">{netError}</Notice>}
        {status && status.state !== "ok" && status.message && (
          <Notice tone={status.state === "missing_key" ? "info" : "warn"}>{status.message}</Notice>
        )}
        {failed.length > 0 && (
          <Notice tone="info">
            {failed.length} Quelle{failed.length > 1 ? "n" : ""} gerade nicht erreichbar:{" "}
            {failed.map((f) => f.name).join(", ")}
          </Notice>
        )}

        <SummaryBar items={news?.items ?? []} now={now} />
        <Filters sentiment={sentiment} range={range} onSentiment={setSentiment} onRange={setRange} />

        {loading ? (
          <ul className="space-y-2" aria-busy>
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="h-[86px] animate-pulse rounded-lg border border-line bg-panel" />
            ))}
          </ul>
        ) : visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-500">Keine Meldungen für diesen Filter.</p>
        ) : (
          <ul className="space-y-2">
            {visible.map((item) => (
              <NewsCard key={item.id} item={item} now={now} />
            ))}
          </ul>
        )}
        {!loading && <p className="pt-1 text-center font-mono text-[11px] text-zinc-600">{visible.length} Meldungen · Auto-Refresh alle 5 Min.</p>}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-gold/30 bg-ink/95 backdrop-blur">
        <p className="mx-auto max-w-2xl px-4 py-2.5 text-center text-[12px] font-medium text-gold">
          ⚠ Automatische KI-Einschätzung, keine Anlageberatung.
        </p>
      </footer>
    </>
  );
}

function Notice({ tone, children }: { tone: "error" | "warn" | "info"; children: React.ReactNode }) {
  const cls = {
    error: "border-bear/40 bg-bear/10 text-red-200",
    warn: "border-amber-500/40 bg-amber-500/10 text-amber-200",
    info: "border-line bg-panel text-zinc-400",
  }[tone];
  return <div role="status" className={`rounded-lg border px-3 py-2 text-[13px] ${cls}`}>{children}</div>;
}
