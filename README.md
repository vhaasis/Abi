# Mathe-Abi 2027 (eAN) – Berufliches Gymnasium BW

Web-App zur Vorbereitung auf die schriftliche Abiturprüfung Mathematik auf erhöhtem Anforderungsniveau. Prüfungstermin ist Mittwoch, 05.05.2027. Die App läuft im Browser auf Handy und Laptop, lässt sich als App installieren (PWA) und funktioniert offline.

Plan, Datenmodell und Themenliste: [docs/PLAN.md](docs/PLAN.md)

## Starten

```bash
python3 -m http.server 8000   # dann http://localhost:8000 öffnen
```

Es gibt keinen Build-Schritt. Zum Veröffentlichen genügt ein beliebiger statischer Hoster, zum Beispiel GitHub Pages.

## Stand: Ausbaustufe 4 (Analysis, Stochastik, Lineare Algebra – Teil A und Teil B, dazu Zusatzthemen)

- **Diagnosetest:** 20 Items aus allen drei Sachgebieten, automatisch ausgewertet, ergibt einen Startwert pro BPE
- **Üben nach Thema:** Sachgebiet → BPE → Aufgabe, mit gestuften Tipps. Die Lösung lässt sich erst nach allen Tipps oder nach dem Abgeben ansehen.
- **Prüfungssimulation:**
  - Teil A: Sachgebiete wählbar und gemischt, Timer im Prüfungstakt (110 min / 30 BE)
  - Teil B (WTR): eine Aufgabe oder je eine pro Sachgebiet, Zeit nach BE hochgerechnet (190 min / 70 BE)
  - volle Prüfung: Teil A und Teil B hintereinander
  - Auswertung nach Raster in BE und Notenpunkte nach Lehrerfreund-Schlüssel
- **Eingabe als Text oder Foto:**
  - Endergebnis wird automatisch geprüft
  - Selbstbewertung des Rechenwegs nach Raster
  - optional KI-Bewertung des Rechenwegs mit eigenem Claude-API-Schlüssel
- **Fehlerprotokoll:** Wiederholung nach 1, 3, 7 und 14 Tagen
- **Fortschritt und Lernplan:** Beherrschung pro BPE und Kompetenz, Wochenplan bis zur Prüfung
- **Zusatzthemen:** Profil-Matrizen (BPE 19 WG, 20 TG, 21 AG/BTG/EG/SGG) und Wahlgebiete (BPE 22). Sie sind als **Zusatz: nicht KM-Prüfungsstoff 2027** markiert. In den Einstellungen wählst du, welche davon in den Lernplan kommen (Standard: 19 und 22 an). Dort zählen sie halb. In der Simulation sind sie nur auf Wunsch dabei.

## Aufgaben und Quellen

- 29 echte IQB-Aufgaben aus Teil A (Pool 2022–2025, erhöhtes Niveau): 7 Analysis, 7 Stochastik, 11 AG/LA, 4 Zusatz (Produktions-, Populations- und Übergangsmatrizen)
- 8 echte IQB-Aufgaben aus Teil B (WTR-Version, 2022–2025): 2 Analysis, 3 Stochastik, 3 AG/LA. Abbildungen aus den Original-PDFs. Teile mit Hypothesentest oder Übergangsmatrizen sind als BW-Wahlgebiet bzw. BW-Profil markiert.
- Aufgabentext und Erwartungshorizont sind wörtlich übernommen.
- 49 KI-Übungen (15 Analysis, 8 Stochastik, 10 Lineare Algebra, 16 Zusatz), sichtbar als **KI-Übung** markiert
- Automatische Prüfung auch für 3D-Punkte, Geraden (als Punktmenge), Ebenen (Koordinatenform bis auf Vielfaches) und Wertelisten wie Matrixeinträge
- Jede Aufgabe speichert Quelle, Jahr, Teil, BPE, BE, Lösung und den BW-Abgleich.

## Prüfungen

```bash
node tools/dump_tasks.mjs > /tmp/tasks.json && python3 tools/verify_tasks.py /tmp/tasks.json   # Lösungen mit sympy nachrechnen
node tests/check.test.mjs && node tests/grading.test.mjs    # automatische Ergebnisprüfung
node tests/e2e.cjs           # Browser-Test Handy und Laptop (Playwright)
```
