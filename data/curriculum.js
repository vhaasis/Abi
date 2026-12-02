// Themenliste Mathematik eAN, Berufliches Gymnasium BW
// Quelle: Bildungsplan 44 – 6512.-240/211 vom 23.07.2020, M_OS_eN
//   https://www.bildungsplaene-bw.de/,Lde/M_OS_eN
// Prüfungsstoff laut KM "Anforderungen Abitur 2027", Abschnitt 2.2.1:
//   "BPE 1 bis 18 sowie die gemeinsamen Inhalte von BPE 19.1, 20.1 und 21.1"
// Struktur: Sachgebiet > BPE > Kompetenz (Teil-BPE). Die Kompetenztexte sind
// gekürzte Wiedergaben der Zielformulierungen, die Inhalte stammen aus der Inhaltsspalte.
// zrw = Zeitrichtwert in Stunden laut Bildungsplan.

export const EXAM = {
  date: "2027-05-05", // KM Terminplan Abitur 2026/27: Mi, 05.05.2027, 2.2.1 Mathematik (eAN)
  totalMinutes: 300,
  teilAMaxMinutes: 110,
  totalBE: 100,
  teilB: { analysis: 30, stochastik: 20, linalg: 20 },
  sources: [
    { label: "KM BW: Anforderungen Abitur 2027 (Berufliches Gymnasium), 2.2.1 Mathematik (eAN)",
      url: "https://km.baden-wuerttemberg.de/fileadmin/redaktion/m-km/intern/PDF/Dateien/Berufliche_Schulen/Homepage_Anforderungen_Abitur_2027.pdf" },
    { label: "KM BW: Terminplan Abitur 2026/27",
      url: "https://km.baden-wuerttemberg.de/fileadmin/redaktion/m-km/intern/PDF/Dateien/Berufliche_Schulen/Terminplan_Abitur_2026_27_Internet_barrierefrei.pdf" },
    { label: "Bildungsplan Mathematik eAN (M_OS_eN), 23.07.2020",
      url: "https://www.bildungsplaene-bw.de/,Lde/M_OS_eN" },
  ],
  // Wortlaut KM 2027 (gekürzt): Teil A ohne Hilfsmittel (außer Rechtschreibwerk); Aufgaben 1–4 Pflicht;
  // dazu entweder zwei aus vier Aufgaben 5 (Sachgebiete 1 und 2) oder Aufgabe 6 (PLA, verbleibendes
  // Sachgebiet, mit WTR/Formelsammlung/Merkhilfe). Teil A (außer PLA) spätestens nach 110 min abgeben.
  // Teil B: WTR, IQB-Formelsammlung, eingeführte Merkhilfe; Lehrkraft wählt je Sachgebiet eine von zwei Aufgaben.
};

export const SACHGEBIETE = [
  { id: "analysis", name: "Analysis" },
  { id: "linalg", name: "Lineare Algebra / Analytische Geometrie" },
  { id: "stochastik", name: "Stochastik" },
  { id: "prozess", name: "Prozessbezogen (alle Sachgebiete)" },
  { id: "wahl", name: "Wahlgebiete (BPE 22)" },
];

// relevant: true = Prüfungsstoff Abitur 2027 eAN; zusatz = im Bildungsplan, aber nicht KM-Prüfungsstoff 2027
export const BPE = [
  // ---------- Eingangsklasse ----------
  { id: "1", sg: "analysis", title: "Vertiefung der Mathematik aus Sekundarstufe I", zrw: 15, relevant: true, k: [
    { id: "1.1", t: "Zahlbereiche N, Z, Q, R; Teilmengen mit Mengensymbolen, Ungleichungen, Intervallschreibweise" },
    { id: "1.2", t: "Funktionsbegriff; eindeutige Zuordnung; Definitions-, Wertebereich, Definitionslücke (auch im Kontext)" },
    { id: "1.3", t: "Darstellungsformen von Funktionen (Tabelle, Term, Graph, Text) wechseln; Fachsprache und Symbolschreibweise" },
    { id: "1.4", t: "Geraden: besondere Geraden, Steigungswinkel m = tan α, lineare Ungleichungen, Lagebeziehung, Orthogonalität m₁·m₂ = −1" },
    { id: "1.5", t: "Potenzen mit rationalen Exponenten, Potenzgesetze" },
  ]},
  { id: "2", sg: "analysis", title: "Potenzfunktionen und zugehörige Gleichungen", zrw: 10, relevant: true, k: [
    { id: "2.1", t: "Potenzfunktionen xⁿ, x⁻ⁿ, x^(1/n): Graphen, globales Verhalten, Asymptoten, Symmetrie, Stetigkeit (anschaulich)" },
    { id: "2.2", t: "Transformationen (Spiegelung an x-Achse, Streckung/Verschiebung in y, Verschiebung in x) von x², 1/x, √x" },
    { id: "2.3", t: "Einfache Potenz- und Wurzelgleichungen algebraisch lösen; Probe bei Wurzelgleichungen" },
  ]},
  { id: "3", sg: "analysis", title: "Polynomfunktionen und zugehörige Gleichungen", zrw: 20, relevant: true, k: [
    { id: "3.1", t: "Darstellungsformen: allgemeine Form, Produktform, Scheitelform" },
    { id: "3.2", t: "Eigenschaften: globales Verhalten, Symmetrie, Achsenschnittpunkte, Vielfachheit von Nullstellen (auch mit Parameter)" },
    { id: "3.3", t: "Ansatz und Bedingungen zum Aufstellen von Polynomtermen aus Graph, Text, Tabelle" },
    { id: "3.4", t: "Polynomgleichungen: Umkehrung, Ausklammern + Satz vom Nullprodukt, Lösungsformel, Substitution, numerisch; quadratische Ungleichungen" },
    { id: "3.5", t: "Polynomfunktionen in Anwendungen; einfache Optimierungsprobleme (Zielfunktion, D, W, Max/Min)" },
  ]},
  { id: "4", sg: "analysis", title: "Exponentialfunktionen und zugehörige Gleichungen", zrw: 20, relevant: true, k: [
    { id: "4.1", t: "Exponentialfunktionen qˣ und eˣ; Eulersche Zahl; Basiswechsel qˣ = e^(x·ln q)" },
    { id: "4.2", t: "Transformationen von y = eˣ inkl. Streckung in x-Richtung und Reihenfolge" },
    { id: "4.3", t: "Eigenschaften: Asymptote, globales Verhalten, Achsenschnittpunkte, Monotonie, Einfluss der Parameter" },
    { id: "4.4", t: "Funktionsterme f(x) = a·e^(bx) + d bzw. a·qˣ + d aus Graph, Text, Tabelle aufstellen" },
    { id: "4.5", t: "Logarithmus; Exponentialgleichungen (Umkehrung, Ausklammern + Nullprodukt, Substitution)" },
    { id: "4.6", t: "Lineares, exponentielles und beschränktes Wachstum; Parameter im Sachzusammenhang deuten" },
  ]},
  { id: "5", sg: "prozess", title: "Modellieren mit Funktionen und Problemlösen", zrw: 10, relevant: true, k: [
    { id: "5.1", t: "Modellieren und Problemlösen: Sachzusammenhang erfassen, Modell begründen und anwenden (auch Regression), Ergebnis interpretieren, reflektieren" },
  ]},
  { id: "6", sg: "analysis", title: "Änderungsrate und grafisches Differenzieren", zrw: 10, relevant: true, k: [
    { id: "6.1", t: "Momentane vs. durchschnittliche Änderungsrate im Anwendungskontext" },
    { id: "6.2", t: "Durchschnittliche Änderungsrate als Sekantensteigung; momentane als Tangentensteigung (grafisch)" },
    { id: "6.3", t: "Grafisches Differenzieren; Graph der Ableitungsfunktion; Hypothesen zu Ableitungsregeln" },
  ]},
  { id: "7", sg: "linalg", title: "Vektorielle Geometrie – Grundlagen", zrw: 15, relevant: true, k: [
    { id: "7.1", t: "Vektoren als Pfeilklassen/Verschiebung; Koordinatensystem im R³; Orts- und Verbindungsvektor; Projektion/Spiegelung an Koordinatenebenen" },
    { id: "7.2", t: "Addition, S-Multiplikation, Kollinearität; Betrag, Abstand zweier Punkte; Teilung von Strecken" },
    { id: "7.3", t: "Skalarprodukt, Orthogonalität, Winkel zwischen Vektoren; Anwendung bei Dreiecken und Vierecken" },
  ]},
  // ---------- Jahrgangsstufen 1 und 2 ----------
  { id: "8", sg: "prozess", title: "Problemlösen", zrw: 10, relevant: true, k: [
    { id: "8.1", t: "Problemlöseschema: Problem analysieren, Strategien wählen (systematisch probieren, zerlegen, Analogien, vorwärts/rückwärts), Lösung reflektieren" },
  ]},
  { id: "9", sg: "prozess", title: "Modellieren", zrw: 10, relevant: true, k: [
    { id: "9.1", t: "Modellierungskreislauf; Modellwahl begründen (Geometrie, Stochastik, Algebra, Analysis); Güte des Modells reflektieren" },
  ]},
  { id: "10", sg: "analysis", title: "Trigonometrische Funktionen und zugehörige Gleichungen", zrw: 15, relevant: true, k: [
    { id: "10.1", t: "Grad- und Bogenmaß; sin und cos am Einheitskreis; Eigenschaften (D, W, Amplitude, Periode, Symmetrie)" },
    { id: "10.2", t: "Transformationen zu f(x) = a·sin(b(x−c)) + d bzw. a·cos(b(x−c)) + d, Reihenfolge" },
    { id: "10.3", t: "Eigenschaften aus dem Term: Wertebereich, Amplitude, Periode, Extrempunkte, Schnittpunkte mit Mittellinie; Graph skizzieren" },
    { id: "10.4", t: "Term einer allgemeinen Sinus-/Kosinusfunktion aus Graph, Text, Tabelle bestimmen" },
    { id: "10.5", t: "Trigonometrische Gleichungen: alle Lösungen im Definitionsbereich; Symmetrie, Periode, Substitution; Darstellung unendlich vieler Lösungen" },
    { id: "10.6", t: "Periodische Vorgänge modellieren und deuten" },
  ]},
  { id: "11", sg: "analysis", title: "Verknüpfung, Verkettung und Umkehrung von Funktionen", zrw: 5, relevant: true, k: [
    { id: "11.1", t: "Summen- und Produktfunktionen: Achsenschnittpunkte, Symmetrie, Asymptote" },
    { id: "11.2", t: "Verkettung: innere und äußere Funktion identifizieren" },
    { id: "11.3", t: "Umkehrbarkeit am Graphen; Wurzel- und ln-Funktion als Umkehrfunktionen" },
  ]},
  { id: "12", sg: "analysis", title: "Differenzialrechnung", zrw: 25, relevant: true, k: [
    { id: "12.1", t: "Differenzenquotient, Differenzialquotient (propädeutischer Grenzwert); anschauliche Differenzierbarkeit" },
    { id: "12.2", t: "Ableitungen von Potenzfunktionen, eˣ, sin, cos, ln" },
    { id: "12.3", t: "Faktor-, Summen-, Produkt-, Kettenregel und Kombinationen (Quotientenregel nur als Kombination)" },
    { id: "12.4", t: "Graph von f aus Graph von f′; Stammfunktionen (Grundfunktionen, Linearkombination, lineare Verkettung, 1/x → ln x)" },
    { id: "12.5", t: "Tangentengleichung; prüfen, ob eine Gerade Tangente ist" },
    { id: "12.6", t: "Extrem- und Wendepunkte mit notwendigen/hinreichenden Bedingungen; Zusammenhang f, f′, f″" },
    { id: "12.7", t: "Strenge Monotonie, globale Extrema, Wertemenge" },
    { id: "12.8", t: "Änderungsraten, Krümmung, Extrem- und Wendepunkte im Sachzusammenhang interpretieren" },
  ]},
  { id: "13", sg: "analysis", title: "Integralrechnung", zrw: 15, relevant: true, k: [
    { id: "13.1", t: "Bestimmtes Integral als Bestandsrekonstruktion, Fläche, Grenzwert von Ober-/Untersummen; orientierte Flächen; Eigenschaften" },
    { id: "13.2", t: "Integralfunktion, Hauptsatz; bestimmte Integrale und Integrationsgrenzen berechnen" },
    { id: "13.3", t: "Flächen (Graph–x-Achse, zwischen zwei Graphen), Rotationsvolumen um die x-Achse, Anwendungen" },
  ]},
  { id: "14", sg: "analysis", title: "Aufstellen von Funktionstermen", zrw: 5, relevant: true, k: [
    { id: "14.1", t: "Bedingungen formalisieren (z. B. Hochpunkt, Asymptote, Periode, tangentialer Übergang, steilste Stelle) und LGS lösen" },
  ]},
  { id: "15", sg: "analysis", title: "Optimieren", zrw: 15, relevant: true, k: [
    { id: "15.1", t: "Optimierung an Funktionsgraphen, in Stochastik und Vektorgeometrie sowie in Anwendungen; Gültigkeitsbereich interpretieren" },
  ]},
  { id: "16", sg: "linalg", title: "Vektorielle Geometrie – Vertiefung", zrw: 25, relevant: true, k: [
    { id: "16.1", t: "Geraden in Parameterform; besondere Lage; Punktprobe; Spurpunkte; Schnittwinkel mit Koordinatenebenen" },
    { id: "16.2", t: "Lagebeziehung von Geraden; Schnittpunkt, Schnittwinkel" },
    { id: "16.3", t: "Vektorprodukt, Normalenvektor; Ebene in Parameter- und Koordinatenform; Ebenengleichungen aufstellen" },
    { id: "16.4", t: "Besondere Lage von Ebenen; Punktprobe; Spurpunkte, Spurgeraden" },
    { id: "16.5", t: "Lage Gerade–Ebene und Ebene–Ebene; Durchstoßpunkt, Schnittgerade; Orthogonalität" },
    { id: "16.6", t: "Abstände (Punkt–Punkt/Gerade/Ebene, parallele Geraden/Ebenen, Gerade–Ebene); Lotfußpunkt, Spiegelung; Volumen Quader, Pyramide" },
    { id: "16.7", t: "Geometrische Probleme im Sachzusammenhang (Bewegungen, Schattenwurf/Projektion)" },
  ]},
  { id: "17", sg: "stochastik", title: "Stochastik", zrw: 45, relevant: true, k: [
    { id: "17.1", t: "Zufallsexperimente (mit/ohne Zurücklegen), Laplace, Simulation, relative Häufigkeit, Wahrscheinlichkeitsverteilung" },
    { id: "17.2", t: "Ergebnis, Ereignis, Gegenereignis, verknüpfte Ereignisse, Mengen- und Symbolschreibweise" },
    { id: "17.3", t: "Baumdiagramm, Vierfeldertafel, Pfadregeln, Additionssatz, bedingte Wahrscheinlichkeit, stochastische Unabhängigkeit" },
    { id: "17.4", t: "Kombinatorik: Permutation, Variation, Kombination (Binomialkoeffizient)" },
    { id: "17.5", t: "Diskrete Zufallsgröße, Wahrscheinlichkeitsfunktion, Erwartungswert (faires Spiel)" },
    { id: "17.6", t: "Bernoulli-Kette, Formel von Bernoulli, kumulierte Wahrscheinlichkeit, unbekannte Kenngröße ermitteln" },
    { id: "17.7", t: "Binomialverteilung: Wahrscheinlichkeits- und Verteilungsfunktion, Histogramm, Einfluss von n und p" },
    { id: "17.8", t: "Erwartungswert, Varianz, Standardabweichung der Binomialverteilung; Approximation durch Glockenkurve" },
    { id: "17.9", t: "Normalverteilung: Dichtefunktion, μ, σ, Wahrscheinlichkeiten als Fläche" },
    { id: "17.10", t: "Sigma-Regeln; Prognoseintervalle (90 %, 95 %, 99 %)" },
    { id: "17.11", t: "Punktschätzung, Konfidenzintervalle; Zusammenhang Stichprobenumfang – Intervalllänge" },
  ]},
  { id: "18", sg: "linalg", title: "Lineare Gleichungssysteme", zrw: 10, relevant: true, k: [
    { id: "18.1", t: "LGS mit bis zu drei Unbekannten (auch mit Parameter), Gauß-Algorithmus, Lösungsvielfalt, Vektorschreibweise der Lösungsmenge" },
  ]},
  // Nur die GEMEINSAMEN Inhalte von 19.1, 20.1 und 21.1 sind prüfungsrelevant:
  { id: "M", sg: "linalg", title: "Matrizen – gemeinsame Inhalte von BPE 19.1/20.1/21.1", zrw: 0, relevant: true, k: [
    { id: "M.1", t: "Matrix-Schreibweise; Einheitsmatrix, Diagonalmatrix" },
    { id: "M.2", t: "Addition, skalare Multiplikation, Matrix·Vektor, Matrizenmultiplikation" },
    { id: "M.3", t: "Invertieren von Matrizen" },
  ]},
  // ---------- Zusatzthemen: im Bildungsplan, aber laut KM „Anforderungen Abitur 2027“ NICHT Prüfungsstoff
  // (Prüfungsstoff sind nur die gemeinsamen Inhalte von 19.1/20.1/21.1 → BPE "M").
  // zusatz: "profil" = profilspezifische Matrizen-BPE, "wahl" = Wahlgebiete BPE 22.
  { id: "19", sg: "linalg", title: "WG: Produktionsprozesse durch Matrizen", zrw: 25, relevant: false, zusatz: "profil", profil: "WG", k: [
    { id: "19.1", t: "Matrizengleichungen im Kontext ein- und zweistufiger Produktionsprozesse lösen, z. B. A·z = r; kv = kR·C + kZ·B + kE (Rechenoperationen: siehe BPE M)" },
    { id: "19.2", t: "Ein- und zweistufige Produktionsprozesse mit Verflechtungsdiagramm, Tabelle, Matrix beschreiben; Zahlenwerte deuten" },
    { id: "19.3", t: "Verflechtungsmatrizen (RZ, ZE, RE) verknüpfen; Produktions- und Rohstoffvektor; Erlös, Kosten, Gewinn" },
  ]},
  { id: "20", sg: "linalg", title: "TG: Abbildungen mit Matrizen", zrw: 25, relevant: false, zusatz: "profil", profil: "TG", k: [
    { id: "20.2", t: "Elementare Abbildungen in der Ebene (Verschiebung, Spiegelung an Achsen, Streckung, Drehung um den Ursprung); x′ = A·x + c; Bildpunkt, Bildgerade" },
    { id: "20.3", t: "Verkettung elementarer Abbildungen (z. B. Spiegelung an achsenparalleler Gerade, Drehung um beliebigen Punkt, Drehstreckung)" },
  ]},
  { id: "21", sg: "linalg", title: "AG, BTG, EG, SGG: Austausch- und Populationsprozesse", zrw: 25, relevant: false, zusatz: "profil", profil: "AG/BTG/EG/SGG", k: [
    { id: "21.1", t: "Potenzieren von Matrizen (übrige Rechenoperationen: siehe BPE M)" },
    { id: "21.2", t: "Übergangsprozesse mit Text, Diagramm, Tabelle, Matrix beschreiben" },
    { id: "21.3", t: "Stochastische Matrizen, Verteilungsvektor, Stabilitätsvektor (Fixvektor), Grenzmatrix, absorbierender Zustand" },
    { id: "21.4", t: "Populationsentwicklung: Vermehrungs-/Überlebensraten, Startpopulation, Zyklus und Zykluslänge, zyklisches Wachstum/Abnahme" },
  ]},
  { id: "22", sg: "wahl", title: "Wahlgebiete", zrw: 20, relevant: false, zusatz: "wahl", k: [
    // Der Bildungsplan fasst alles unter BPE 22.1 zusammen; die Unterteilung a–h dient nur der Übersicht.
    { id: "22.a", t: "Vertiefung Differenzial-/Integralrechnung: Quotientenregel, Stetigkeit und Differenzierbarkeit, partielle Integration, Mittelwert, uneigentliche Integrale" },
    { id: "22.b", t: "Folgen und Reihen: Monotonie, Beschränktheit, Grenzwert; arithmetische und geometrische Reihe, Konvergenz" },
    { id: "22.c", t: "Komplexe Zahlen: Rechnen in algebraischer Form, quadratische Gleichungen" },
    { id: "22.d", t: "Hypothesentests: links- und rechtsseitiger Test, Fehler 1. Art, Interpretation Fehler 2. Art" },
    { id: "22.e", t: "Leontief-Modell: Verflechtungsdiagramm, Input-Output-Tabelle, Technologiematrix, Leontief-Inverse, Produktions- und Marktvektor" },
    { id: "22.f", t: "Splines: kubische Splines, B-Splines" },
    { id: "22.g", t: "Methoden mathematischen Arbeitens (Argumentieren, Kommunizieren, Beweisen)" },
    { id: "22.h", t: "Geschichte der Mathematik (kubische Gleichungen, Zahlensysteme, Ethno-Mathematik, Eulerscher Polyedersatz)" },
  ]},
];

// Merkmale, bei denen eine IQB-Aufgabe NICHT zum BW-Prüfungsstoff passt (Abgleich mit Bildungsplan):
export const BW_MISMATCH_RULES = [
  { key: "hypothesentest", label: "Hypothesentest (nur Wahlgebiet BPE 22)" },
  { key: "partielle_integration", label: "Partielle Integration (nur Wahlgebiet BPE 22)" },
  { key: "uneigentliches_integral", label: "Uneigentliches Integral (nur Wahlgebiet BPE 22)" },
  { key: "integration_substitution", label: "Integration durch Substitution (nicht im Bildungsplan)" },
  { key: "cas_mms", label: "CAS/MMS-Aufgabe (BW BG: WTR)" },
  { key: "matrizen_profil", label: "Profilspezifische Matrizeninhalte (BPE 19.2+, 20.2+, 21.2+)" },
  { key: "stetige_vert_ausser_normal", label: "Stetige Verteilungen außer Normalverteilung" },
  { key: "funktionenschar_ortskurve", label: "Ortskurven von Scharen (nicht explizit im Bildungsplan)" },
];

// Zusatz-BPE, die standardmäßig in den Lernplan kommen (Wirtschaftsgymnasium: Profil 19, dazu Wahlgebiete)
export const ZUSATZ_DEFAULT = { "19": true, "20": false, "21": false, "22": true };

export const bpeById = Object.fromEntries(BPE.map(b => [b.id, b]));
export function bpeOfKompetenz(kid) { return String(kid).split(".")[0]; }
export function kompetenzById(kid) {
  for (const b of BPE) for (const k of b.k) if (k.id === kid) return { ...k, bpe: b };
  return null;
}
