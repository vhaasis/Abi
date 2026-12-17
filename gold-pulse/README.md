# Gold Pulse

Aktuelle News zu **XAU/USD** aus Finanz-RSS-Feeds, jeweils mit einer automatischen KI-Einschätzung für den Goldkurs: **BULLISH**, **BEARISH** oder **NEUTRAL** inkl. Confidence und kurzer Begründung.

> Automatische KI-Einschätzung, keine Anlageberatung.

## Schnellstart

Voraussetzung: Node.js 20.9 oder neuer.

```bash
cd gold-pulse
npm install
cp .env.example .env.local     # dann den API-Key eintragen
npm run dev                    # → http://localhost:3000
```

In `.env.local`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Den Key bekommst du in der [Claude Console](https://console.anthropic.com) unter *API Keys*. Er wird nur serverseitig in den API-Routen verwendet und landet nie im Browser. `.env.local` ist per `.gitignore` vom Commit ausgeschlossen.

**Ohne Key** läuft die App trotzdem: Die News werden angezeigt, die Badges bleiben grau („–“) und oben erscheint ein Hinweis.

Produktion: `npm run build && npm start`.

## So funktioniert es

```
RSS-Feeds ──► Relevanz-Filter ──► Duplikate entfernen ──► Sentiment (Cache → Claude) ──► /api/news ──► UI
                                                                                  gold-api.com ──► /api/price ──► Header
```

1. **Feeds laden** (`lib/fetchFeeds.ts`): alle aktiven Feeds parallel, 8 s Timeout je Feed. Fällt ein Feed aus, laufen die anderen weiter; die UI zeigt einen Hinweis.
2. **Nur Metadaten**: Überschrift, Teaser (max. 2 Sätze / 220 Zeichen), Quelle, Zeitstempel, Link. Es werden keine Artikel gescrapt.
3. **Relevanz-Filter** (`lib/keywords.ts`): Gold/XAU/Edelmetalle, Fed/Zinsen, USD/DXY, CPI/PCE, NFP/Arbeitsmarkt, Renditen, Notenbanken, Geopolitik, ETFs.
4. **Duplikate, Stufe 1** (`lib/dedupe.ts`, ohne KI): gleicher Link oder sehr ähnliche Überschrift (Wort-Überlappung ≥ 60 %). Das spart Token, bevor Claude gefragt wird.
5. **Sentiment** (`lib/sentiment.ts`): neue Meldungen gehen gebündelt (bis 20 pro Aufruf) an `claude-haiku-5-5` mit einem System-Prompt zu den Gold-Treibern. Die Antwort ist per Structured Outputs garantiert JSON (`sentiment`, `confidence`, `reason`). Ergebnisse werden in `data/sentiment-cache.json` gespeichert – dieselbe Meldung geht nie zweimal an die API.
   **Duplikate, Stufe 2:** Im selben Aufruf sieht Claude zusätzlich die bereits bekannten Überschriften der letzten 24 h (max. 40, nur Titel) und meldet per `duplicate_of`, wenn eine neue Meldung über dasselbe konkrete Ereignis berichtet – auch bei völlig anderem Titel (z. B. „US initial claims 181K vs 195K estimate“ und „US weekly jobless claims lowest in 57 years“). Diese Meldungen werden zu einer Karte zusammengeführt; sichtbar bleibt die älteste, die anderen stehen unter „Auch berichtet“ (Tippen auf „3 Berichte“). Die Zuordnungen liegen in `data/duplicates.json`; zusammengeführte Meldungen zählen in der 24-h-Zusammenfassung nur einmal.
6. **Drosselung**: Feeds werden serverseitig höchstens alle 2 Minuten neu geladen (manueller Refresh: alle 20 s). Die UI aktualisiert sich alle 5 Minuten selbst.
7. **Fehler**: API-Limit (429) → 60 s Pause, Meldungen bleiben unbewertet und werden beim nächsten Refresh nachgeholt. Ungültiger Key / API nicht erreichbar → Hinweis, App bleibt nutzbar.

Gesammelte Meldungen liegen in `data/news-store.json` (max. 7 Tage), damit der 7-Tage-Filter auch funktioniert, wenn ein Feed nur seine letzten 10 Einträge liefert. Den Ordner `data/` kannst du jederzeit löschen.

## Feeds anpassen

Alle Quellen stehen in [`lib/feeds.config.ts`](lib/feeds.config.ts). Neue Quelle = neue Zeile:

```ts
{ name: "Meine Quelle", url: "https://example.com/rss", enabled: true },
```

Stand der Prüfung (Dez. 2026):

| Quelle | Status |
|---|---|
| investingLive (ehem. ForexLive) | ✅ aktiv |
| Investing.com – Rohstoffe, Metalle, Forex, Wirtschaft, Konjunkturdaten | ✅ aktiv (nur Überschriften, kein Teaser) |
| FXStreet | ❌ 403 (Bot-Schutz) – deaktiviert |
| Kitco | ❌ kein öffentlicher RSS-Feed mehr – deaktiviert |

Suchbegriffe für den Relevanz-Filter stehen in [`lib/keywords.ts`](lib/keywords.ts).

## Kosten

Claude Haiku 5.5 kostet $0.10 pro 1 Mio. Input- und $0.50 pro 1 Mio. Output-Token. Ein Batch mit 20 Meldungen liegt grob bei 2–3k Input- (inkl. bekannter Überschriften für den Duplikat-Abgleich) und 1–2k Output-Token, also deutlich unter 0,1 Cent. Durch den Cache werden nur neue Meldungen bewertet.

## Struktur

```
app/page.tsx              UI (Client): Filter, Auto-Refresh, Liste
app/api/news/route.ts     News + Sentiment
app/api/price/route.ts    XAU/USD-Kurs (gold-api.com, 60 s Cache)
components/               Header, SummaryBar, Filters, NewsCard, SentimentBadge
lib/                      Feeds, Filter, Dedupe, Sentiment, Cache
```

## Hinweis zum Hosting

Der Cache ist eine JSON-Datei im Projektordner. Das passt für lokalen Betrieb und klassische Server (VPS, Docker). Auf Serverless-Plattformen wie Vercel ist das Dateisystem flüchtig – dort funktioniert die App, der Cache hält aber nur so lange wie die jeweilige Instanz.
