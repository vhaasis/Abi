/**
 * RSS-Quellen für Gold Pulse.
 * Neue Quelle hinzufügen: einfach einen Eintrag ergänzen.
 * `enabled: false` = Feed wird übersprungen (z. B. wenn er blockiert).
 *
 * Stand der Prüfung (Dez. 2026):
 *  - ForexLive heißt jetzt investingLive (alte URL leitet weiter).
 *  - FXStreet antwortet auf Server-Abrufe mit 403 (Bot-Schutz).
 *  - Kitco bietet keinen öffentlichen RSS-Feed mehr an (404).
 */
export interface FeedConfig {
  name: string; // Anzeigename der Quelle
  url: string;
  enabled: boolean;
}

export const FEEDS: FeedConfig[] = [
  { name: "investingLive", url: "https://investinglive.com/feed/news", enabled: true },
  { name: "Investing.com", url: "https://www.investing.com/rss/news_11.rss", enabled: true }, // Rohstoffe
  { name: "Investing.com", url: "https://www.investing.com/rss/commodities_Metals.rss", enabled: true }, // Metalle-Analysen
  { name: "Investing.com", url: "https://www.investing.com/rss/news_1.rss", enabled: true }, // Forex
  { name: "Investing.com", url: "https://www.investing.com/rss/news_14.rss", enabled: true }, // Wirtschaft
  { name: "Investing.com", url: "https://www.investing.com/rss/news_95.rss", enabled: true }, // Konjunkturdaten
  { name: "FXStreet", url: "https://www.fxstreet.com/rss/news", enabled: false },
  { name: "Kitco", url: "https://www.kitco.com/rss/KitcoNews.xml", enabled: false },
];

/** Timeout pro Feed in ms */
export const FEED_TIMEOUT_MS = 8000;
/** Feeds höchstens so oft neu laden (Server-Drosselung) */
export const FEED_MIN_INTERVAL_MS = 2 * 60 * 1000;
/** Manueller Refresh: frühestens nach dieser Zeit erneut laden */
export const FEED_FORCE_MIN_INTERVAL_MS = 20 * 1000;
/** Meldungen älter als das werden verworfen */
export const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
