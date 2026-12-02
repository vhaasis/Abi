// Lernstand im localStorage (nur auf diesem Gerät). Export/Import als JSON.
import { EXAM, ZUSATZ_DEFAULT } from "../data/curriculum.js";

const KEY = "abi27";
export const SRS_DAYS = [1, 3, 7, 14];
const DAY = 86400000;

const fresh = () => ({
  v: 1,
  settings: { examDate: EXAM.date, minutesPerDay: 45, apiKey: "", model: "claude-opus-5-5", zusatz: { ...ZUSATZ_DEFAULT } },
  attempts: [], errors: [], exams: [], diagnose: null,
});

let mem = null;
export function load() {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { mem = fresh(); }
  mem = { ...fresh(), ...mem, settings: { ...fresh().settings, ...(mem.settings || {}) } };
  return mem;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch { return false; }
}
export const state = () => load();
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function startOfDay(ts = Date.now()) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }

// ---------------------------------------------------------------- Versuche
export function addAttempt(a) {
  const s = load();
  const rec = { id: uid(), ts: Date.now(), hintsUsed: 0, solutionSeen: false, errorTags: [], ...a };
  s.attempts.push(rec);
  // Fehlerprotokoll: nicht volle BE (im Üben/Simulation/Diagnose) → Fehler mit Wiederholungsplan
  if ((a.mode === "practice" || a.mode === "exam") && rec.be < rec.beMax) addError(rec);
  if (a.mode === "review") reviewDone(a.errorId, rec.be >= rec.beMax);
  save();
  return rec;
}

function addError(att) {
  const s = load();
  const open = s.errors.find(e => !e.done && e.taskId === att.taskId && e.partId === att.partId);
  if (open) { open.tags = [...new Set([...open.tags, ...att.errorTags])]; open.stage = 0; open.due = startOfDay() + SRS_DAYS[0] * DAY; open.note = att.note || open.note; return; }
  s.errors.push({
    id: uid(), taskId: att.taskId, partId: att.partId, bpe: att.bpe || [], tags: att.errorTags || [], note: att.note || "",
    created: Date.now(), stage: 0, due: startOfDay() + SRS_DAYS[0] * DAY, history: [], done: false,
  });
}

// Wiederholung: geschafft → nächste Stufe (1→3→7→14 Tage nach dem Fehler), sonst wieder bei 1 Tag
export function reviewDone(errorId, success) {
  const s = load();
  const e = s.errors.find(x => x.id === errorId);
  if (!e) return;
  e.history.push({ ts: Date.now(), ok: success });
  if (success) {
    e.stage += 1;
    if (e.stage >= SRS_DAYS.length) { e.done = true; e.due = null; }
    else e.due = startOfDay() + (SRS_DAYS[e.stage] - SRS_DAYS[e.stage - 1]) * DAY;
  } else { e.stage = 0; e.due = startOfDay() + SRS_DAYS[0] * DAY; }
  save();
}
export const dueErrors = (now = Date.now()) => load().errors.filter(e => !e.done && e.due <= now).sort((a, b) => a.due - b.due);
export const openErrors = () => load().errors.filter(e => !e.done);

// ---------------------------------------------------------------- Beherrschung pro BPE (0..1 oder null)
export function mastery() {
  const s = load();
  const acc = {};
  const now = Date.now();
  for (const a of s.attempts) {
    const ageDays = (now - a.ts) / DAY;
    let w = Math.pow(0.5, ageDays / 21); // Halbwertszeit 3 Wochen
    if (a.mode === "diagnose") w *= 0.7;
    let score = a.beMax ? a.be / a.beMax : 0;
    score *= Math.max(0.4, 1 - 0.12 * (a.hintsUsed || 0)) * (a.solutionSeen && a.be < a.beMax ? 0.8 : 1);
    for (const kid of a.bpe || []) {
      const b = String(kid).split(".")[0];
      for (const key of [b, kid]) { (acc[key] ||= { s: 0, w: 0, n: 0 }); acc[key].s += score * w; acc[key].w += w; acc[key].n++; }
    }
  }
  const out = {};
  for (const [kk, v] of Object.entries(acc)) out[kk] = { value: v.w ? v.s / v.w : null, n: v.n };
  return out;
}

export function addExam(e) { const s = load(); s.exams.push({ id: uid(), ...e }); save(); }
export function setDiagnose(d) { load().diagnose = d; save(); }
export function setSettings(patch) { Object.assign(load().settings, patch); save(); }
export function exportJSON() { const s = { ...load(), settings: { ...load().settings, apiKey: "" } }; return JSON.stringify(s, null, 1); }
export function importJSON(txt) {
  const obj = JSON.parse(txt);
  if (!obj || obj.v !== 1 || !Array.isArray(obj.attempts)) throw new Error("Keine gültige Abi27-Datei");
  const key = load().settings.apiKey;
  mem = { ...fresh(), ...obj, settings: { ...fresh().settings, ...obj.settings, apiKey: key } };
  save();
}
export function reset() { mem = fresh(); save(); }
export const daysUntilExam = () => Math.ceil((new Date(load().settings.examDate + "T08:00:00") - Date.now()) / DAY);
