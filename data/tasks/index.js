// Alle Aufgaben und Diagnose-Items
import * as ana from "./analysis.js";
import * as sto from "./stochastik.js";
import * as la from "./linalg.js";

export const TASKS = [...ana.TASKS, ...sto.TASKS, ...la.TASKS];
export const DIAGNOSE = [...ana.DIAGNOSE, ...sto.DIAGNOSE, ...la.DIAGNOSE];
