# Mathe-Abi 2027 (eAN) – Berufliches Gymnasium BW

Web-App zur Vorbereitung auf die schriftliche Abiturprüfung Mathematik auf erhöhtem Anforderungsniveau. Prüfungstermin ist Mittwoch, 05.05.2027. Die App läuft im Browser auf Handy und Laptop, lässt sich als App installieren (PWA) und funktioniert offline.

Plan, Datenmodell und Themenliste: [docs/PLAN.md](docs/PLAN.md)

## Starten

```bash
python3 -m http.server 8000   # dann http://localhost:8000 öffnen
```

Es gibt keinen Build-Schritt. Zum Veröffentlichen genügt ein beliebiger statischer Hoster, zum Beispiel GitHub Pages.

## Stand: Ausbaustufe 1 (Analysis)

- **Diagnosetest:** 12 Items, automatisch ausgewertet, ergibt einen Startwert pro BPE
- **Üben nach Thema:** Sachgebiet → BPE → Aufgabe, mit gestuften Tipps. Die Lösung lässt sich erst nach allen Tipps oder nach dem Abgeben ansehen.
- **Prüfungssimulation „Teil A – Analysis“:** Timer im Prüfungstakt (110 min / 30 BE), Auswertung nach Raster in BE
- **Eingabe als Text oder Foto:**
  - Endergebnis wird automatisch geprüft
  - Selbstbewertung des Rechenwegs nach Raster
  - optional KI-Bewertung des Rechenwegs mit eigenem Claude-API-Schlüssel
- **Fehlerprotokoll:** Wiederholung nach 1, 3, 7 und 14 Tagen
- **Fortschritt und Lernplan:** Beherrschung pro BPE und Kompetenz, Wochenplan bis zur Prüfung

## Aufgaben und Quellen

- 7 echte IQB-Aufgaben (Pool 2022–2025, Teil A, erhöhtes Niveau). Aufgabentext und Erwartungshorizont sind wörtlich übernommen.
- 15 KI-Übungen, sichtbar als **KI-Übung** markiert
- Jede Aufgabe speichert Quelle, Jahr, Teil, BPE, BE, Lösung und den BW-Abgleich.

## Prüfungen

```bash
node tools/dump_tasks.mjs > /tmp/tasks.json && python3 tools/verify_tasks.py /tmp/tasks.json   # Lösungen mit sympy nachrechnen
node tests/check.test.mjs && node tests/grading.test.mjs    # automatische Ergebnisprüfung
node tests/e2e.cjs           # Browser-Test Handy und Laptop (Playwright)
```
