// Umrechnung Bewertungseinheiten → Notenpunkte
// Quelle: Lehrerfreund, „Notenschlüsselrechner für das Abitur ab 2020/2021“ (geändert 04.09.2026)
//   https://www.lehrerfreund.de/schule/1s/notenschluesselrechner-abitur-ab-2021/4833
//   und Rechner https://www.lehrerfreund.de/notenschluesselrechner/form-abitur-standard
// Prozentgrenzen = KMK-Standard (Vereinbarung zur Gestaltung der gymnasialen Oberstufe, Anlage 1).
// Sonderfall Baden-Württemberg laut Lehrerfreund: Prozentwerte werden AUFGERUNDET, dann abgelesen
// (z. B. 16 von 60 = 26,6 % → 27 % → 2 Notenpunkte). Rundungsmodus „aufrunden“.

export const GRADING_SOURCE = {
  label: "Lehrerfreund: Notenschlüsselrechner für das Abitur (KMK-Standard, BW: Rundungsmodus „aufrunden“)",
  url: "https://www.lehrerfreund.de/schule/1s/notenschluesselrechner-abitur-ab-2021/4833",
};

// [Notenpunkte, mindestens zu erreichender Anteil in %]
export const NP_THRESHOLDS = [
  [15, 95], [14, 90], [13, 85], [12, 80], [11, 75], [10, 70], [9, 65], [8, 60],
  [7, 55], [6, 50], [5, 45], [4, 40], [3, 33], [2, 27], [1, 20], [0, 0],
];

// BW-Rundung: Prozentsatz auf ganze Prozent aufrunden
export function percentBW(be, beMax) {
  if (!beMax) return 0;
  return Math.ceil((be / beMax) * 100 - 1e-9);
}

export function notenpunkte(be, beMax) {
  const p = percentBW(be, beMax);
  return NP_THRESHOLDS.find(([, min]) => p >= min)[0];
}

// Mindest-BE für jeden Notenpunkt bei gegebener Maximalpunktzahl (für die Anzeige als Schlüssel)
export function schluessel(beMax) {
  return NP_THRESHOLDS.map(([np]) => {
    let be = 0;
    while (be <= beMax && notenpunkte(be, beMax) < np) be++;
    return { np, minBE: be };
  });
}
