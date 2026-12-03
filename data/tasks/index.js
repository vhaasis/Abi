// Alle Aufgaben und Diagnose-Items
import * as ana from "./analysis.js";
import * as sto from "./stochastik.js";
import * as la from "./linalg.js";
import * as zus from "./zusatz.js";
import * as tb from "./teilb.js";

// zusatz = true: Profil-BPE 19–21 bzw. Wahlgebiete BPE 22 (laut KM 2027 nicht Prüfungsstoff)
export const TASKS = [...ana.TASKS, ...sto.TASKS, ...la.TASKS, ...zus.TASKS, ...tb.TASKS];
export const DIAGNOSE = [...ana.DIAGNOSE, ...sto.DIAGNOSE, ...la.DIAGNOSE];
