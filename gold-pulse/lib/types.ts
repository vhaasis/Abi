export type Sentiment = "bullish" | "bearish" | "neutral";

export interface SentimentResult {
  sentiment: Sentiment;
  confidence: number; // 0–100
  reason: string; // max. 15 Wörter, Deutsch
}

export interface RelatedItem {
  title: string;
  source: string;
  link: string;
}

/** Eine News-Meldung – bewusst nur Metadaten, kein Artikeltext. */
export interface NewsItem {
  id: string;
  title: string;
  teaser: string; // max. 1–2 Sätze
  source: string;
  publishedAt: string; // ISO
  link: string;
  alsoIn: string[]; // weitere Quellen mit derselben Story
  related: RelatedItem[]; // zusammengeführte Meldungen zum selben Ereignis
  sentiment: SentimentResult | null; // null = (noch) nicht bewertet
}

export interface SourceStatus {
  name: string;
  ok: boolean;
  items: number;
  error?: string;
}

export type SentimentState = "ok" | "missing_key" | "rate_limited" | "error";

export interface NewsResponse {
  items: NewsItem[];
  sources: SourceStatus[];
  sentimentStatus: { state: SentimentState; message?: string };
  fetchedAt: string;
}

export interface PriceResponse {
  price: number | null;
  updatedAt: string | null;
  error?: string;
}
