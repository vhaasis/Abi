// Gemeinsame Helfer für die Aufgabendateien
export const IQB = "IQB – Gemeinsamer Abituraufgabenpool der Länder";
export const iqbUrl = (f) => `https://www.iqb.hu-berlin.de/media/exercise_files/Abituraufgaben_Mathematik/${f}_Aufgabe.pdf`;
export const r = String.raw;

// KI-Übung (selbst erstellt, KEINE Abituraufgabe)
export function kiTask(sachgebiet, id, bpe, title, parts, opts = {}) {
  return {
    id, origin: "ki", title, year: null, niveau: "eA", teil: opts.teil || "A", hilfsmittel: opts.hilfsmittel || "ohne", sachgebiet, bpe,
    source: { name: "KI-Übung (selbst erstellt, keine Abituraufgabe)", solutionFrom: "KI, mit sympy nachgerechnet" },
    bwFit: { status: "passt", note: "Nach Bildungsplan erstellt." },
    addedBy: { hints: "KI", rubric: "KI" }, intro: opts.intro || "", parts,
  };
}
