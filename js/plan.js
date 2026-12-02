// Lernplan bis zur Prüfung: Phasen + Wochenschwerpunkte nach Zeitrichtwert × (1 − Beherrschung)
import { BPE } from "../data/curriculum.js";
import { load, mastery, dueErrors } from "./store.js";

const DAY = 86400000;
const CONTENT_SG = new Set(["analysis", "linalg", "stochastik"]);

// Im Lernplan: Prüfungsstoff + in den Einstellungen gewählte Zusatzthemen (Profil-BPE, Wahlgebiete)
export function inScope(b) {
  return b.relevant || (!!b.zusatz && !!load().settings.zusatz?.[b.id]);
}

export function priorities(available) {
  const m = mastery();
  const diag = load().diagnose?.perBpe || {};
  return BPE.filter(b => inScope(b) && (CONTENT_SG.has(b.sg) || b.zusatz)).map(b => {
    const mv = m[b.id]?.value ?? diag[b.id] ?? 0.4; // unbekannt → als eher schwach annehmen
    const zrw = b.zrw || 8;
    // Zusatzthemen (nicht KM-Prüfungsstoff) halb gewichten
    return { bpe: b, mastery: mv, known: m[b.id] != null || diag[b.id] != null, weight: (zrw * (1 - mv) + 1) * (b.zusatz ? 0.5 : 1), hasTasks: available.has(b.id) };
  }).sort((a, b) => b.weight - a.weight);
}

export function buildPlan(available) {
  const s = load();
  const exam = new Date(s.settings.examDate + "T08:00:00").getTime();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weeks = Math.max(1, Math.ceil((exam - today.getTime()) / (7 * DAY)));
  const simWeeks = Math.min(6, Math.max(1, Math.floor(weeks / 4)));
  const learnWeeks = Math.max(0, weeks - simWeeks);
  const gapWeeks = Math.round(learnWeeks * 0.4);

  const pr = priorities(available);
  const remaining = pr.map(p => ({ ...p, rest: p.weight }));
  const out = [];
  for (let w = 0; w < weeks; w++) {
    const start = new Date(today.getTime() + w * 7 * DAY);
    let phase, focus;
    if (w >= learnWeeks) {
      phase = "Simulation & Wiederholung";
      focus = pr.slice(0, 3).map(p => p.bpe);
    } else {
      phase = w < gapWeeks ? "Lücken schließen" : "Alle Sachgebiete im Wechsel";
      let pool = remaining.slice();
      if (w >= gapWeeks) { // Sachgebiete rotieren
        const sg = ["analysis", "linalg", "stochastik"][(w - gapWeeks) % 3];
        const inSg = pool.filter(p => p.bpe.sg === sg);
        pool = inSg.length ? inSg.concat(pool.filter(p => p.bpe.sg !== sg)) : pool;
        pool = [...pool.slice(0, inSg.length).sort((a, b) => b.rest - a.rest), ...pool.slice(inSg.length).sort((a, b) => b.rest - a.rest)];
      } else pool.sort((a, b) => b.rest - a.rest);
      focus = pool.slice(0, 2).map(p => p.bpe);
      for (const f of focus) { const r = remaining.find(x => x.bpe.id === f.id); r.rest = Math.max(0, r.rest - (r.bpe.zrw || 8) * 0.6); }
    }
    out.push({ week: w + 1, start, phase, focus, sim: w >= learnWeeks });
  }
  return { weeks, simWeeks, learnWeeks, gapWeeks, plan: out, priorities: pr };
}

// Tagesliste: fällige Wiederholungen zuerst, dann Übungen zum Wochenschwerpunkt
export function today(tasks, available) {
  const { plan } = buildPlan(available);
  const wk = plan[0];
  const items = [];
  for (const e of dueErrors()) items.push({ kind: "review", error: e });
  const done = new Set(load().attempts.map(a => a.taskId + "/" + a.partId));
  const focusIds = wk ? wk.focus.map(b => b.id) : [];
  const cand = tasks.filter(t => t.bpe.some(k => focusIds.includes(k.split(".")[0])));
  const fresh = cand.filter(t => !t.parts.every(p => done.has(t.id + "/" + p.id)));
  for (const t of (fresh.length ? fresh : cand).slice(0, 3)) items.push({ kind: "task", task: t });
  if (!items.some(i => i.kind === "task")) {
    const any = tasks.filter(t => !t.parts.every(p => done.has(t.id + "/" + p.id))).slice(0, 2);
    for (const t of any) items.push({ kind: "task", task: t });
  }
  if (wk?.sim) items.push({ kind: "exam" });
  return { week: wk, items };
}
