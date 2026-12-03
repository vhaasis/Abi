# Abi 2027 Mathe (eAN) – Wirtschaftsgymnasium BW: Plan und Datenmodell

## 1. Grundlagen (gelesen, nicht geraten)

| Dokument | Inhalt für die App |
|---|---|
| KM BW, *Anforderungen Abitur 2027*, Abschnitt 2.2.1 Mathematik (eAN) | Prüfungsstoff: **BPE 1–18 sowie die gemeinsamen Inhalte von BPE 19.1, 20.1 und 21.1**. 300 min inkl. Auswahlzeit, Teil A höchstens 110 min, 100 BE. Teil A: Aufgaben 1–4 Pflicht; dazu entweder **2 von 4 Aufgaben 5** (Sachgebiete 1 und 2) **oder Aufgabe 6 (PLA)** aus dem verbleibenden Sachgebiet. Hilfsmittel: Rechtschreibwerk; in Teil B und für die PLA zusätzlich WTR, IQB-Formelsammlung und eingeführte Merkhilfe. Teil B: **Analysis 30 BE, Stochastik und Lineare Algebra je 20 BE**. Die Lehrkraft wählt pro Sachgebiet 1 von 2 Aufgaben. |
| KM BW, *Terminplan Abitur 2026/27* | Schriftliche Prüfung Mathematik (eAN): **Mittwoch, 05.05.2027** |
| Bildungsplan M_OS_eN vom 23.07.2020 (44 Seiten) | Vollständige Themenliste → `data/curriculum.js` |
| IQB, Abiturprüfungsaufgaben Mathematik (Pools 2017–2025) | Echte Aufgaben mit Erwartungshorizont, z. B. 22 Analysisaufgaben für Teil A (erhöhtes Niveau, 2022–2025) |

**Wichtige Abgrenzung beim Matrix-Teil:** Prüfungsrelevant sind nur die *gemeinsamen* Inhalte von 19.1, 20.1 und 21.1. Das sind Matrix-Schreibweise, Einheits- und Diagonalmatrix, Addition, S-Multiplikation, Matrix·Vektor, Matrizenmultiplikation und Invertieren. Die WG-Inhalte zu Produktionsprozessen und Verflechtungsmatrizen (19.1 Matrizengleichungen im Produktionskontext, 19.2, 19.3) gehören laut Wortlaut **nicht** zum Prüfungsstoff. Dasselbe gilt für das Potenzieren von Matrizen (nur in 21.1). Auch BPE 22 (Wahlgebiete, z. B. Hypothesentests, partielle Integration, Quotientenregel als eigene Regel) ist kein Prüfungsstoff.

**Noch offen:** Die eingeführte Merkhilfe liegt bei schule-bw.de. Die Seite leitet inzwischen auf lehrerfortbildung-bw.de um, deshalb konnte ich die Merkhilfe noch nicht laden. Die Umrechnung von BE in Notenpunkte folgt dem Lehrerfreund-Notenschlüsselrechner für das Abitur (https://www.lehrerfreund.de/schule/1s/notenschluesselrechner-abitur-ab-2021/4833). Er nutzt die KMK-Prozentgrenzen: 15 NP ab 95 %, 14 ab 90 % … 4 ab 40 %, 3 ab 33 %, 2 ab 27 %, 1 ab 20 %. Für BW gilt laut Lehrerfreund der Rundungsmodus „aufrunden“ (umgesetzt in `js/grading.js`).

## 2. Themenliste (Sachgebiet > BPE > Kompetenz)

Die vollständige Liste mit allen Teilkompetenzen steht in `data/curriculum.js` und wird in der App unter „Fortschritt“ angezeigt. Kurzfassung:

- **Analysis:** BPE 1 (1.1–1.5), 2 (2.1–2.3), 3 (3.1–3.5), 4 (4.1–4.6), 6 (6.1–6.3), 10 (10.1–10.6), 11 (11.1–11.3), 12 (12.1–12.8), 13 (13.1–13.3), 14 (14.1), 15 (15.1)
- **Lineare Algebra / Analytische Geometrie:** BPE 7 (7.1–7.3), 16 (16.1–16.7), 18 (18.1), Matrizen „M“ (gemeinsame Inhalte 19.1/20.1/21.1: M.1–M.3)
- **Stochastik:** BPE 17 (17.1–17.11)
- **Prozessbezogen (in allen Sachgebieten):** BPE 5 (Modellieren/Problemlösen), 8 (Problemlösen), 9 (Modellieren)
- **Zusatz (nicht KM-Prüfungsstoff 2027, trotzdem in der App):** 19.1 (Produktionskontext), 19.2/19.3, 20.2/20.3, 21.1 (Potenzieren), 21.2–21.4, 22 (Wahlgebiete). Aufgaben tragen `zusatz: true` und `bwFit.status = "zusatz"`. Im Lernplan nur, wenn in den Einstellungen gewählt (Standard: 19 und 22), mit halbem Gewicht.

## 3. Datenmodell

### 3.1 Aufgabe (`data/tasks/*.js`)

```js
{
  id: "iqb-2024-eA-A-ana-1-2",
  origin: "iqb" | "upload" | "ki",        // "ki" = KI-Übung, immer sichtbar markiert
  source: {                               // Herkunft, Pflicht bei iqb/upload
    name: "IQB – Gemeinsamer Abituraufgabenpool der Länder",
    ref: "2024_M_erhoeht_A_Analysis_1_2", // Kennung aus dem PDF
    url: "https://www.iqb.hu-berlin.de/media/…",
    solutionFrom: "IQB-Erwartungshorizont" // bzw. "KI (nachgerechnet)"
  },
  year: 2024,
  niveau: "eA",
  teil: "A" | "B" | "PLA",
  hilfsmittel: "ohne" | "WTR+FS+MH",
  sachgebiet: "analysis" | "linalg" | "stochastik",
  bpe: ["3.4", "13.3"],                   // Kompetenz-IDs aus curriculum.js
  bwFit: { status: "passt" | "teilweise" | "passt_nicht", note: "…", rules: ["hypothesentest"] },
  iqbGruppe: 1,                           // IQB-Aufgabengruppe (keine Zuordnung zu BW-Aufgabennummern geraten)
  intro: "Text mit $\\LaTeX$",
  figure: { src: "assets/…png", alt: "…", credit: "IQB" } | null,
  parts: [{
    id: "a", be: 1, afb: "I",             // AFB aus IQB-Standardbezug, wo vorhanden
    prompt: "…",
    hints: ["Tipp 1 (allgemein)", "Tipp 2 (Ansatz)", "Tipp 3 (erster Schritt)"],
    solution: ["Schritt 1", "Schritt 2", …],    // EH wörtlich bzw. ausgeführt
    rubric: [{ be: 1, c: "Kriterium für einen BE-Punkt" }], // Summe = be
    check: { type: "number" | "expr" | "choice" | "none", value, tol, vars }, // Selbstprüfung des Endergebnisses
  }],
  addedBy: { hints: "KI", rubric: "KI" }  // was über das Original hinaus ergänzt wurde
}
```

Regeln:
- `origin: "iqb"` nur für Aufgaben, die wörtlich aus einer offiziellen IQB-PDF übernommen wurden. Die Lösung stammt aus dem Erwartungshorizont.
- `origin: "upload"` für Aufgaben aus PDFs, die du hochlädst. Quelle, Jahr, Teil, BPE, BE und Lösung werden aus dem PDF übernommen.
- `origin: "ki"` für selbst erzeugte Übungen. Sie tragen den Hinweis „KI-Übung“ und werden nie als Abituraufgabe ausgegeben.
- Jede Lösung wird in `tools/verify_tasks.py` mit sympy nachgerechnet, bevor die Aufgabe aufgenommen wird.

### 3.2 Lernstand (localStorage `abi27`, nur auf dem Gerät)

```js
{
  v: 1,
  settings: { examDate: "2027-05-05", minutesPerDay: 45, apiKey?: "…" /* optional, nur lokal */ },
  attempts: [{ id, ts, taskId, partId, mode: "diagnose"|"practice"|"exam"|"review",
               be, beMax, hintsUsed, solutionSeen, grader: "self"|"auto"|"ki", errorTags: [] }],
  errors:   [{ id, taskId, partId, bpe: [], tags: [], note, created,
               stage: 0..4, due, history: [{ ts, ok }], done: false }],
  exams:    [{ id, started, finished, limitMin, taskIds, be, beMax }],
  diagnose: { done: ts, perBpe: { "12": 0.6, … } }
}
```

- **Wiederholung:** Ein Fehler bekommt Termine nach 1, 3, 7 und 14 Tagen (`stage` 0→3). Gelingt die Wiederholung, geht es zur nächsten Stufe; nach der 14-Tage-Stufe ist der Fehler erledigt. Misslingt sie, beginnt die Folge wieder bei 1 Tag.
- **Beherrschung pro BPE:** gewichteter Anteil der erreichten an den möglichen BE. Neuere Versuche zählen stärker, genutzte Tipps und angesehene Lösungen senken den Wert. Ohne Daten gilt der Diagnosewert.
- **Lernplan:** Die Wochen bis zum 05.05.2027 werden in Phasen geteilt: Lücken schließen → alle Sachgebiete im Wechsel → in den letzten 6 Wochen Simulationen. Jede Woche bekommt BPE-Schwerpunkte nach *Zeitrichtwert × (1 − Beherrschung)*. Fällige Wiederholungen stehen immer zuerst auf der Tagesliste.

### 3.3 Feedback zum Rechenweg

1. **Immer verfügbar (offline):** Das Endergebnis wird automatisch geprüft, wo das möglich ist. Danach bewertest du dich anhand des Rasters selbst (BE pro Kriterium) und wählst einen Fehlertyp. Der Erwartungshorizont zeigt dir den Rechenweg Schritt für Schritt.
2. **Optional mit eigenem Claude-API-Schlüssel:** Text und/oder Foto gehen zusammen mit Aufgabe, Erwartungshorizont und Raster an Claude. Zurück kommt eine Schritt-für-Schritt-Bewertung als JSON: welcher Schritt stimmt, wo der erste Fehler liegt, BE-Vorschlag pro Kriterium und Fehlertypen. Die Bewertung ist als KI-Vorschlag gekennzeichnet, du bestätigst sie. Der Schlüssel bleibt im Browser des Geräts.

## 4. Architektur

- Statische Web-App (HTML/CSS/ES-Module) ohne Build-Schritt. Sie läuft auf Handy und Laptop, ist als PWA installierbar und funktioniert offline (Service Worker).
- KaTeX liegt im Repo, damit die Formeldarstellung auch offline klappt.
- Keine Server-Komponente: Der Lernstand liegt in `localStorage`. Export/Import als JSON-Datei ermöglicht den Wechsel zwischen Handy und Laptop.

## 5. Ausbaustufen

1. **MVP: Analysis** (erledigt)
   - IQB-Teil-A-Aufgaben (eA, 2022–2025) und nachgerechnete KI-Übungen
   - alle sechs Funktionen in Grundform
2. **Stochastik und Lineare Algebra, Teil A** (erledigt)
   - IQB-Teil-A-Aufgaben ohne Abbildung: 7 Stochastik, 11 AG/LA (A1 = Matrizen, A2 = Analytische Geometrie)
   - BW-Abgleich: Ebenenscharen „passt teilweise“ (nicht ausdrücklich in BPE 16); Populations-/Produktionsmatrizen der A1-Variante nicht übernommen (nur gemeinsame Matrix-Inhalte prüfungsrelevant)
   - KI-Übungen zu allen Kompetenzen von BPE 7, 16, 17, 18 und M; Konfidenzintervalle (BPE 17.11) bewusst ausgelassen, weil der Bildungsplan kein Rechenverfahren festlegt
   - Simulation Teil A mit wählbaren Sachgebieten
3. **Zusatzthemen** (erledigt)
   - IQB A1-Aufgaben mit Produktions-, Populations- und Übergangsmatrizen (2022, 2023, 2024), als Zusatz markiert
   - KI-Übungen: BPE 19 (Verflechtung, Matrizengleichung, Kosten), 20 (Abbildungen, Verkettung), 21 (Übergang, Population), 22 (Quotientenregel, partielle Integration, uneigentliche Integrale, Mittelwert, Folgen/Reihen, komplexe Zahlen, Splines, Hypothesentest, Leontief)
   - 22.g/22.h (Methoden, Geschichte) ohne Rechenaufgaben
4. **Teil B (WTR)** (dieser Stand)
   - IQB eA, WTR-Version: Analysis 2024/2 und 2024/3, Stochastik 2022/2, 2023/1, 2024/1, AG/LA A2 2024/1 und 2025, AG/LA A1 2022
   - BW-Abgleich: Hypothesentest (2024 Sto 1, Aufgabe 2) und Übergangsmatrizen (2022 A1, Aufgabe 2) als nicht prüfungsrelevant markiert; Ebenenscharen „teilweise“; IQB Analysis Teil B hat 40 statt 30 BE
   - Nachrechnung in `tools/verify_teilb.py`
   - Simulation Teil B (190 min / 70 BE, nach BE hochgerechnet) und volle Prüfung Teil A + B
5. Import deiner PDFs (Schulaufgaben, BW-Abiture): Felder aus dem PDF übernehmen und vor Aufnahme nachrechnen
6. Volle Prüfungssimulation: 300 min, Teil A mit Wahl (2×A5 oder PLA) und hartem 110-min-Schnitt, Teil B 70 BE
