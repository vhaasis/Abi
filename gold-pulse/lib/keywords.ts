/**
 * Relevanz-Begriffe (Englisch + Deutsch). Abgleich erfolgt auf Wortgrenzen,
 * Groß-/Kleinschreibung egal. Mehrwort-Begriffe sind erlaubt.
 */
export const KEYWORDS: string[] = [
  // Gold & Edelmetalle
  "gold", "xau", "xauusd", "xau/usd", "bullion", "precious metal", "precious metals",
  "silver", "xag", "goldpreis", "edelmetall", "edelmetalle", "safe haven", "safe-haven",
  // Fed & Zinsen
  "fed", "fomc", "federal reserve", "powell", "rate cut", "rate cuts", "rate hike", "rate hikes",
  "interest rate", "interest rates", "zinsen", "zinssenkung", "zinserhöhung", "leitzins",
  // US-Dollar
  "dollar", "usd", "dxy", "greenback", "us-dollar",
  // Inflation
  "inflation", "cpi", "pce", "ppi", "deflation", "verbraucherpreise",
  // Arbeitsmarkt
  "nfp", "nonfarm", "non-farm", "payrolls", "jobless claims", "unemployment", "jobs report",
  "arbeitsmarkt", "arbeitslosenquote",
  // Renditen
  "yield", "yields", "real yield", "real yields", "treasury", "treasuries", "tips", "rendite", "renditen",
  // Notenbanken
  "central bank", "central banks", "pboc", "notenbank", "zentralbank", "reserves",
  // Geopolitik
  "geopolitical", "geopolitics", "war", "sanctions", "missile", "invasion", "conflict",
  "tariff", "tariffs", "iran", "israel", "russia", "ukraine", "middle east", "krieg", "geopolitik",
  // ETFs
  "etf outflows", "etf inflows", "gld",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const KEYWORD_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(${KEYWORDS.map(escape).sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}\\p{N}])`,
  "iu",
);

export function isRelevant(text: string): boolean {
  return KEYWORD_RE.test(text);
}
