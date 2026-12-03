import { BPE, SACHGEBIETE, EXAM, bpeById, kompetenzById, ZUSATZ_DEFAULT } from "../data/curriculum.js";
import { TASKS, DIAGNOSE } from "../data/tasks/index.js";
import * as S from "./store.js";
import { checkAnswer, inputHint } from "./check.js";
import { ERROR_TAGS, gradeWithClaude, resizeImage } from "./feedback.js";
import { buildPlan, today as todayPlan, inScope } from "./plan.js";
import { notenpunkte, percentBW, schluessel, GRADING_SOURCE } from "./grading.js";

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const taskById = Object.fromEntries(TASKS.map(t => [t.id, t]));
const AVAILABLE = new Set(TASKS.flatMap(t => t.bpe.map(k => k.split(".")[0])));
const view = () => $("#view");
const fmtDate = (d) => new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const pct = (v) => (v == null ? "–" : Math.round(v * 100) + " %");

function typeset(el) {
  if (window.renderMathInElement) {
    window.renderMathInElement(el, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false });
  }
}
function render(html) { const v = view(); v.innerHTML = html; typeset(v); window.scrollTo(0, 0); return v; }

// ---------------------------------------------------------------- Badges
function originBadge(t) {
  if (t.origin === "ki") return `<span class="badge ki" title="Selbst erzeugte Übung – keine Abituraufgabe">KI-Übung</span>`;
  if (t.origin === "iqb") return `<span class="badge iqb">IQB-Pool ${t.year}</span>`;
  return `<span class="badge up">${esc(t.source.name)} ${t.year ?? ""}</span>`;
}
function fitBadge(t) {
  const m = { passt: ["fit-ok", "passt zu BW"], teilweise: ["fit-part", "passt teilweise zu BW"], passt_nicht: ["fit-no", "passt NICHT zu BW"], zusatz: ["fit-zus", "Zusatz: nicht KM-Prüfungsstoff 2027"] }[t.bwFit.status];
  return `<span class="badge ${m[0]}" title="${esc(t.bwFit.note)}">${m[1]}</span>`;
}
function metaLine(t) {
  const be = t.parts.reduce((s, p) => s + p.be, 0);
  return `<div class="meta">${originBadge(t)} ${fitBadge(t)} <span class="badge">Teil ${t.teil}</span> <span class="badge">${t.hilfsmittel === "ohne" ? "ohne Hilfsmittel" : "WTR + FS + Merkhilfe"}</span> <span class="badge">${be} BE</span> <span class="badge">BPE ${t.bpe.join(", ")}</span></div>`;
}
function sourceBox(t) {
  const added = t.origin === "iqb" ? " Tipps und Bewertungsraster sind KI-ergänzt; die Lösung ist der IQB-Erwartungshorizont." : "";
  return `<details class="source"><summary>Quelle</summary>
    <p>${esc(t.source.name)}${t.source.ref ? ` – <code>${esc(t.source.ref)}</code>` : ""}${t.year ? `, ${t.year}` : ""}, Teil ${t.teil}.
    ${t.source.url ? `<a href="${esc(t.source.url)}" target="_blank" rel="noopener">Original-PDF</a>.` : ""} Lösung: ${esc(t.source.solutionFrom)}.${added}</p>
    <p>BW-Abgleich: ${esc(t.bwFit.note)}</p></details>`;
}
function taskTitle(t) {
  if (t.origin === "ki") return esc(t.title);
  // "2024_M_erhoeht_A_Analysis_1_2" → "IQB 2024 · Teil A · Analysis 1.2"; "AGLA(A2)" → "AG/LA (A2)"
  const m = /^(\d{4})_M_[a-z]+_([AB])_([A-Za-z]+)(\(A\d\))?_(.+)$/.exec(t.source.ref || "");
  if (!m) return esc(t.source.ref || t.id);
  const name = m[3] === "AGLA" ? `AG/LA${m[4] ? " " + m[4] : ""}` : m[3];
  const num = m[5].replace(/^WTR_?/, "").replace(/_/g, "."); // Teil B: "WTR_2" → "2"
  return `IQB ${m[1]} · Teil ${m[2]} · ${name}${num ? " " + num : ""}`;
}

// ---------------------------------------------------------------- Router
const routes = {
  "": home, diagnose: diagnose, ueben: practiceIndex, bpe: bpeList, aufgabe: taskView,
  simulation: examStart, wiederholen: reviewList, fortschritt: progress, einstellungen: settings, quellen: sources,
};
function router() {
  const [path, query] = location.hash.replace(/^#\/?/, "").split("?");
  const [name, ...args] = path.split("/");
  const params = Object.fromEntries(new URLSearchParams(query || ""));
  $$("nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#/" + name || (name === "" && a.getAttribute("href") === "#/")));
  if (examTimer && name !== "simulation") stopTimer();
  (routes[name] || home)(...args.map(decodeURIComponent), params);
  updateDueBadge();
}
window.addEventListener("hashchange", router);

function updateDueBadge() {
  const n = S.dueErrors().length;
  const b = $("#due-badge"); if (b) { b.textContent = n; b.hidden = !n; }
}

// ---------------------------------------------------------------- Start
function home() {
  const st = S.state();
  const days = S.daysUntilExam();
  const t = todayPlan(TASKS, AVAILABLE);
  const items = t.items.map(it => {
    if (it.kind === "review") {
      const task = taskById[it.error.taskId];
      return `<li><a href="#/aufgabe/${task.id}?part=${it.error.partId}&review=${it.error.id}" class="row"><span class="pill rev">Wiederholen</span><span>${taskTitle(task)} – Teil ${it.error.partId}</span><span class="muted">Stufe ${it.error.stage + 1}/4</span></a></li>`;
    }
    if (it.kind === "exam") return `<li><a href="#/simulation" class="row"><span class="pill exam">Simulation</span><span>Teil A unter Zeitdruck</span></a></li>`;
    return `<li><a href="#/aufgabe/${it.task.id}" class="row"><span class="pill">Üben</span><span>${taskTitle(it.task)}</span>${originBadge(it.task)}</a></li>`;
  }).join("");
  render(`
    <section class="hero">
      <div><div class="big">${days > 0 ? days : 0}</div><div class="muted">Tage bis zur Prüfung<br>${new Date(st.settings.examDate + "T08:00:00").toLocaleDateString("de-DE", { weekday: "short" })}, ${fmtDate(st.settings.examDate)}</div></div>
      <div class="hero-txt"><h1>Mathe-Abi 2027 · eAN</h1><p>Wirtschaftsgymnasium BW · 300 min · 100 BE<br>Teil A ohne Hilfsmittel (max. 110 min), Teil B mit WTR</p></div>
    </section>
    ${!st.diagnose ? `<a class="cta" href="#/diagnose">Diagnosetest starten (ca. 35 min) →<span>Zeigt, wo du in Analysis, Stochastik und Lineare Algebra stehst, und stellt den Lernplan darauf ein.</span></a>` : ""}
    <section class="card"><h2>Heute${t.week ? ` · Woche ${t.week.week}: ${esc(t.week.phase)}` : ""}</h2>
      ${t.week ? `<p class="muted">Schwerpunkt: ${t.week.focus.map(b => `BPE ${b.id} ${esc(b.title)}${AVAILABLE.has(b.id) ? "" : " <em>(Aufgaben folgen)</em>"}`).join(" · ")}</p>` : ""}
      <ul class="list">${items || "<li class='muted'>Nichts fällig – such dir ein Thema unter „Üben“ aus.</li>"}</ul>
    </section>
    <section class="grid3">
      <a class="tile" href="#/ueben"><b>Üben</b><span>nach Thema, mit gestuften Tipps</span></a>
      <a class="tile" href="#/simulation"><b>Simulation</b><span>mit Timer und BE-Bewertung</span></a>
      <a class="tile" href="#/wiederholen"><b>Fehlerprotokoll</b><span>${S.openErrors().length} offen · ${S.dueErrors().length} fällig</span></a>
    </section>
    <p class="muted small">Ausbaustufe 4: Analysis, Stochastik, Lineare Algebra in Teil A und Teil B, dazu Profil-Matrizen und Wahlgebiete als Zusatz. <a href="#/quellen">Grundlagen &amp; Quellen</a></p>
  `);
}

// ---------------------------------------------------------------- Diagnose
let diag = null;
function diagnose(_a, params) {
  if (!diag || params.neu) diag = { i: 0, res: [] };
  if (diag.i >= DIAGNOSE.length) return diagnoseResult();
  const [tid, pid] = DIAGNOSE[diag.i];
  const t = taskById[tid], p = t.parts.find(x => x.id === pid);
  const v = render(`
    <div class="topbar"><h1>Diagnosetest</h1><span class="muted">${diag.i + 1} / ${DIAGNOSE.length}</span></div>
    <div class="progress"><i style="width:${(diag.i / DIAGNOSE.length) * 100}%"></i></div>
    <section class="card">
      <div class="meta">${originBadge(t)} <span class="badge">BPE ${t.bpe.join(", ")}</span> <span class="badge">ohne Hilfsmittel</span></div>
      ${t.intro ? `<p>${t.intro}</p>` : ""}<div class="prompt">${p.prompt}</div>
      ${answerInput(p, "d")}
      <div class="actions"><button class="btn primary" id="d-check">Prüfen</button><button class="btn ghost" id="d-skip">Weiß ich nicht</button></div>
      <div id="d-out"></div>
    </section>
    <p class="muted small">Im Diagnosetest gibt es keine Tipps. Rechne auf Papier und gib nur das Endergebnis ein.</p>`);
  bindChoice(v, "d");
  const next = (ok) => {
    diag.res.push({ tid, pid, ok, bpe: t.bpe, be: ok ? p.be : 0, beMax: p.be });
    S.addAttempt({ mode: "diagnose", taskId: tid, partId: pid, bpe: t.bpe, be: ok ? p.be : 0, beMax: p.be, grader: "auto" });
    diag.i++; diagnose(null, {});
  };
  $("#d-check").onclick = () => {
    const r = checkAnswer(p.check, readAnswer(v, "d"));
    if (r.status === "unlesbar") { $("#d-out").innerHTML = `<p class="warn">${esc(r.msg)}</p>`; return; }
    $("#d-out").innerHTML = `<p class="${r.status === "richtig" ? "good" : "bad"}">${r.status === "richtig" ? "✓ Richtig" : "✗ Nicht richtig"}</p>`;
    setTimeout(() => next(r.status === "richtig"), 700);
  };
  $("#d-skip").onclick = () => next(false);
}
function diagnoseResult() {
  const per = {};
  for (const r of diag.res) for (const k of r.bpe) { const b = k.split(".")[0]; (per[b] ||= { be: 0, max: 0 }); per[b].be += r.be; per[b].max += r.beMax; }
  const perBpe = Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.be / v.max]));
  S.setDiagnose({ done: Date.now(), perBpe });
  const total = diag.res.reduce((s, r) => s + r.be, 0), max = diag.res.reduce((s, r) => s + r.beMax, 0);
  const rows = Object.entries(perBpe).sort((a, b) => a[1] - b[1]).map(([k, v]) => `<tr><td>BPE ${k}</td><td>${esc(bpeById[k].title)}</td><td>${bar(v)}</td></tr>`).join("");
  diag = null;
  render(`<h1>Ergebnis Diagnosetest</h1>
    <section class="card"><p class="big2">${total} / ${max} BE</p><p>Die schwächsten Bereiche stehen oben. Der Lernplan setzt dort an.</p>
    <table class="tbl">${rows}</table></section>
    <div class="actions"><a class="btn primary" href="#/fortschritt">Zum Lernplan</a><a class="btn" href="#/ueben">Üben</a></div>`);
}

// ---------------------------------------------------------------- Üben: Themen
function practiceIndex() {
  const m = S.mastery();
  const groups = SACHGEBIETE.filter(g => g.id !== "prozess").map(g => {
    const rows = BPE.filter(b => b.sg === g.id && b.relevant).map(b => {
      const n = TASKS.filter(t => t.bpe.some(k => k.split(".")[0] === b.id)).length;
      return `<li><a class="row ${n ? "" : "disabled"}" ${n ? `href="#/bpe/${b.id}"` : ""}><span class="bpe">BPE ${b.id}</span><span class="grow">${esc(b.title)}</span><span class="muted small">${n ? n + " Aufg." : "folgt"}</span>${bar(m[b.id]?.value)}</a></li>`;
    }).join("");
    return rows ? `<section class="card"><h2>${g.name}</h2><ul class="list">${rows}</ul></section>` : "";
  }).join("");
  const zus = BPE.filter(b => b.zusatz).map(b => {
    const n = TASKS.filter(t => t.bpe.some(k => k.split(".")[0] === b.id)).length;
    const tag = b.profil ? `Profil ${b.profil}` : "Wahlgebiet";
    return `<li><a class="row ${n ? "" : "disabled"}" ${n ? `href="#/bpe/${b.id}"` : ""}><span class="bpe">BPE ${b.id}</span><span class="grow">${esc(b.title)} <span class="muted small">· ${tag}${inScope(b) ? " · im Lernplan" : ""}</span></span><span class="muted small">${n ? n + " Aufg." : "folgt"}</span>${bar(m[b.id]?.value)}</a></li>`;
  }).join("");
  render(`<h1>Üben nach Thema</h1><p class="muted">Sachgebiet → BPE → Aufgaben. Prozessbezogene BPE (5, 8, 9: Modellieren, Problemlösen) stecken in allen Aufgaben.</p>${groups}
    <section class="card" id="zusatz"><h2>Zusatzthemen: Profil-Matrizen und Wahlgebiete</h2>
      <p class="muted small">Diese Themen stehen im Bildungsplan. Laut KM „Anforderungen Abitur 2027“ gehören aber nur die gemeinsamen Matrix-Inhalte (BPE M) zum Prüfungsstoff. Alle Aufgaben hier sind mit <span class="badge fit-zus">Zusatz</span> markiert. Welche Zusatzthemen in deinen Lernplan kommen, stellst du in den Einstellungen ein.</p>
      <ul class="list">${zus}</ul></section>`);
}

function bpeList(id) {
  const b = bpeById[id];
  const tasks = TASKS.filter(t => t.bpe.some(k => k.split(".")[0] === id));
  const done = new Set(S.state().attempts.filter(a => a.mode !== "diagnose").map(a => a.taskId));
  const komp = b.k.map(k => `<li><b>${k.id}</b> ${esc(k.t)}</li>`).join("");
  const list = tasks.map(t => `<li><a class="row" href="#/aufgabe/${t.id}"><span class="grow">${taskTitle(t)}</span>${originBadge(t)}${t.teil === "B" ? `<span class="badge">Teil B · WTR</span>` : ""}<span class="muted small">${t.parts.reduce((s, p) => s + p.be, 0)} BE${done.has(t.id) ? " · ✓" : ""}</span></a></li>`).join("");
  render(`<a href="#/ueben" class="back">← Themen</a><h1>BPE ${b.id}: ${esc(b.title)}</h1>
    <details class="card"><summary>Kompetenzen laut Bildungsplan</summary><ul class="komp">${komp}</ul></details>
    <section class="card"><ul class="list">${list}</ul></section>`);
}

// ---------------------------------------------------------------- Antwort-Eingabe
function answerInput(p, key) {
  const c = p.check || { type: "none" };
  if (c.type === "choice") return `<div class="choice" data-key="${key}">${c.options.map(o => `<button class="btn opt" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
  if (c.type === "none") return "";
  return `<label class="final">Endergebnis ${c.label ? `<b>${esc(c.label)}</b>` : ""}<input id="${key}-final" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(inputHint(c))}"></label>`;
}
function bindChoice(el, key) {
  $$(`.choice[data-key="${key}"] .opt`, el).forEach(b => b.onclick = () => {
    $$(`.choice[data-key="${key}"] .opt`, el).forEach(x => x.classList.remove("sel")); b.classList.add("sel");
  });
}
function readAnswer(el, key) {
  const sel = $(`.choice[data-key="${key}"] .opt.sel`, el);
  if (sel) return sel.dataset.v;
  return $(`#${key}-final`, el)?.value ?? "";
}

// ---------------------------------------------------------------- Aufgabe (Üben / Wiederholen)
function taskView(id, params) {
  const t = taskById[id];
  if (!t) return render(`<p>Aufgabe nicht gefunden.</p>`);
  const parts = params.part ? t.parts.filter(p => p.id === params.part) : t.parts;
  const reviewErr = params.review ? S.state().errors.find(e => e.id === params.review) : null;
  const v = render(`
    <a href="${reviewErr ? "#/wiederholen" : "#/bpe/" + t.bpe[0].split(".")[0]}" class="back">← zurück</a>
    <h1>${taskTitle(t)}</h1>${metaLine(t)}
    ${reviewErr ? `<p class="note">Wiederholung (Stufe ${reviewErr.stage + 1} von 4: nach 1, 3, 7, 14 Tagen). Löse die Teilaufgabe ohne nachzuschauen.${reviewErr.note ? `<br>Deine Notiz: <em>${esc(reviewErr.note)}</em>` : ""}</p>` : ""}
    ${t.intro ? `<div class="intro">${t.intro}</div>` : ""}
    ${t.figure ? `<figure><img src="${t.figure.src}" alt="${esc(t.figure.alt)}"><figcaption>${esc(t.figure.credit)}</figcaption></figure>` : ""}
    ${parts.map(p => partCard(t, p, "practice")).join("")}
    ${sourceBox(t)}`);
  parts.forEach(p => bindPart(v, t, p, { mode: reviewErr ? "review" : "practice", errorId: reviewErr?.id }));
}

function partCard(t, p, mode) {
  const key = `p-${p.id}`;
  return `<section class="card part" id="${key}">
    <div class="parthead"><b>${t.parts.length > 1 ? p.id + ")" : "Aufgabe"}</b><span class="badge">${p.be} BE</span>${p.afb ? `<span class="badge" title="Anforderungsbereich">AFB ${p.afb}</span>` : ""}</div>
    <div class="prompt">${p.prompt}</div>
    <label class="work">Rechenweg (Text)<textarea id="${key}-text" rows="5" placeholder="Schreib deinen Lösungsweg Schritt für Schritt – oder lade ein Foto deiner Rechnung hoch."></textarea></label>
    <div class="photo"><label class="btn small">📷 Foto der Rechnung<input type="file" accept="image/*" capture="environment" id="${key}-photo" hidden></label><img id="${key}-prev" hidden alt="Vorschau deiner Rechnung"><button class="btn ghost small" id="${key}-rmphoto" hidden>Foto entfernen</button></div>
    ${answerInput(p, key)}
    ${mode === "practice" ? `<div class="hints" id="${key}-hints"></div>` : ""}
    <div class="actions part-actions">
      ${mode === "practice" && p.hints.length ? `<button class="btn" id="${key}-hint">💡 Tipp 1 von ${p.hints.length}</button>` : ""}
      ${mode === "practice" ? `<button class="btn primary" id="${key}-submit">Abgeben &amp; auswerten</button><button class="btn ghost" id="${key}-sol" ${p.hints.length ? "disabled" : ""} title="Erst nach allen Tipps oder nach dem Abgeben">Lösung zeigen</button>` : ""}
    </div>
    <div id="${key}-fb"></div>
  </section>`;
}

const photos = {};
function bindPart(v, t, p, ctx) {
  const key = `p-${p.id}`;
  bindChoice(v, key);
  let hintsUsed = 0, solutionSeen = false;
  const photoIn = $(`#${key}-photo`, v);
  photoIn.onchange = async () => {
    const f = photoIn.files[0]; if (!f) return;
    try { photos[key] = await resizeImage(f); const img = $(`#${key}-prev`, v); img.src = photos[key].dataUrl; img.hidden = false; $(`#${key}-rmphoto`, v).hidden = false; }
    catch { alert("Foto konnte nicht gelesen werden."); }
  };
  $(`#${key}-rmphoto`, v).onclick = () => { delete photos[key]; $(`#${key}-prev`, v).hidden = true; $(`#${key}-rmphoto`, v).hidden = true; photoIn.value = ""; };
  const hb = $(`#${key}-hint`, v), sb = $(`#${key}-sol`, v);
  if (hb) hb.onclick = () => {
    if (hintsUsed >= p.hints.length) return;
    const box = $(`#${key}-hints`, v);
    box.insertAdjacentHTML("beforeend", `<div class="hint"><b>Tipp ${hintsUsed + 1}${t.addedBy?.hints === "KI" ? " (KI)" : ""}:</b> ${p.hints[hintsUsed]}</div>`);
    typeset(box.lastElementChild);
    hintsUsed++;
    if (hintsUsed < p.hints.length) hb.textContent = `💡 Tipp ${hintsUsed + 1} von ${p.hints.length}`;
    else { hb.disabled = true; hb.textContent = "Alle Tipps gezeigt"; if (sb) sb.disabled = false; }
  };
  if (sb) sb.onclick = () => {
    if (!confirm("Lösung jetzt ansehen? Danach zählt die Teilaufgabe als „mit Lösung“.")) return;
    solutionSeen = true; showFeedback();
  };
  $(`#${key}-submit`, v).onclick = () => showFeedback();

  function showFeedback() {
    const ans = readAnswer(v, key);
    const text = $(`#${key}-text`, v).value;
    const auto = solutionSeen && !ans ? { status: "nicht_pruefbar", msg: "Lösung angesehen." } : checkAnswer(p.check, ans);
    feedbackPanel($(`#${key}-fb`, v), t, p, {
      auto, text, photo: photos[key], hintsUsed, solutionSeen,
      onSave: ({ be, tags, note, grader }) => {
        S.addAttempt({ mode: ctx.mode, errorId: ctx.errorId, taskId: t.id, partId: p.id, bpe: t.bpe, be, beMax: p.be, hintsUsed, solutionSeen, errorTags: tags, note, grader, answer: ans, text: text.slice(0, 2000), hasPhoto: !!photos[key] });
        updateDueBadge();
      },
    });
    $$(`#${key} .part-actions button`, v).forEach(b => b.disabled = true);
  }
}

// Feedback: Auto-Check + Erwartungshorizont + Raster (Selbstbewertung) + optional KI-Bewertung
function feedbackPanel(el, t, p, { auto, text, photo, hintsUsed, solutionSeen, onSave, saveLabel = "Bewertung speichern" }) {
  const st = S.state();
  const cls = { richtig: "good", falsch: "bad", unlesbar: "warn", nicht_pruefbar: "muted" }[auto.status];
  el.innerHTML = `<div class="fb">
    <p class="${cls}"><b>${{ richtig: "✓ Endergebnis richtig", falsch: "✗ Endergebnis falsch", unlesbar: "⚠ Endergebnis nicht lesbar", nicht_pruefbar: "Endergebnis" }[auto.status]}</b> – ${esc(auto.msg)}</p>
    <h3>Lösung <span class="muted small">(${esc(t.source.solutionFrom)})</span></h3>
    <ol class="steps">${p.solution.map(s => `<li>${s}</li>`).join("")}</ol>
    <h3>Rechenweg bewerten</h3>
    <p class="muted small">Hake ab, was in deiner Lösung richtig steht. Folgefehler: Richtiges Weiterrechnen mit einem falschen Zwischenergebnis zählt.</p>
    <ul class="rubric">${p.rubric.map((r, i) => `<li><label><input type="checkbox" data-i="${i}" data-be="${r.be}"> <span class="badge">${r.be} BE</span> ${r.c}</label><div class="kicmt" data-i="${i}"></div></li>`).join("")}</ul>
    ${st.settings.apiKey ? `<button class="btn" id="ki-btn" ${text.trim() || photo ? "" : "disabled title='Erst Rechenweg als Text oder Foto eingeben'"}>🤖 KI prüft meinen Rechenweg</button>` : `<p class="muted small">Tipp: Mit eigenem Claude-API-Schlüssel (Einstellungen) bekommst du hier eine Bewertung deines Rechenwegs aus Text oder Foto.</p>`}
    <div id="ki-out"></div>
    <div class="be-sum">Erreicht: <b id="be-now">0</b> / ${p.be} BE</div>
    <div class="tags">${ERROR_TAGS.map(tg => `<button class="chip" data-t="${esc(tg)}">${esc(tg)}</button>`).join("")}</div>
    <label class="work">Notiz für die Wiederholung (optional)<input id="fb-note" placeholder="z. B. Kettenregel: innere Ableitung vergessen"></label>
    <div class="actions"><button class="btn primary" id="fb-save">${saveLabel}</button></div>
    <div id="fb-done"></div></div>`;
  typeset(el);
  let grader = "self";
  const boxes = $$(".rubric input", el);
  const sum = () => { const s = boxes.reduce((a, b) => a + (b.checked ? +b.dataset.be : 0), 0); $("#be-now", el).textContent = s; return s; };
  boxes.forEach(b => b.onchange = () => { sum(); grader = grader === "ki" ? "ki+self" : grader; });
  // Ergebnis automatisch richtig und keine Tipps → letztes Kriterium (Ergebnis) vorschlagen
  if (auto.status === "richtig" && !solutionSeen) { boxes[boxes.length - 1].checked = true; sum(); }
  $$(".chip", el).forEach(c => c.onclick = () => c.classList.toggle("on"));
  const kb = $("#ki-btn", el);
  if (kb) kb.onclick = async () => {
    kb.disabled = true; $("#ki-out", el).innerHTML = `<p class="muted">KI prüft den Rechenweg …</p>`;
    try {
      const r = await gradeWithClaude({ apiKey: st.settings.apiKey, model: st.settings.model, task: t, part: p, text, image: photo });
      grader = "ki";
      r.kriterien.forEach(k => { boxes[k.index].checked = k.erreicht; $(`.kicmt[data-i="${k.index}"]`, el).innerHTML = `<span class="${k.erreicht ? "good" : "bad"}">KI:</span> ${esc(k.begruendung)}`; });
      $$(".chip", el).forEach(c => c.classList.toggle("on", r.fehlertypen.includes(c.dataset.t)));
      sum();
      $("#ki-out", el).innerHTML = `<div class="kibox"><p class="small muted">KI-Bewertung (${esc(r.model)}) – ein Vorschlag, bitte prüfen und bei Bedarf anpassen.</p>
        ${r.transkription ? `<details><summary>Gelesen vom Foto/Text</summary><pre>${esc(r.transkription)}</pre></details>` : ""}
        <ol class="ksteps">${r.schritte.map(s => `<li class="${s.bewertung}"><span>${esc(s.schritt)}</span><em>${esc(s.kommentar)}</em></li>`).join("")}</ol>
        ${r.ersterFehler ? `<p><b>Erster Fehler:</b> ${esc(r.ersterFehler)}</p>` : ""}<p><b>Nächster Schritt:</b> ${esc(r.tipp)}</p></div>`;
      typeset($("#ki-out", el)); $$(".kicmt", el).forEach(typeset);
    } catch (e) {
      $("#ki-out", el).innerHTML = `<p class="warn">KI-Bewertung fehlgeschlagen: ${esc(e.message || e)}</p>`;
    } finally { kb.disabled = false; }
  };
  $("#fb-save", el).onclick = () => {
    const be = sum();
    const tags = $$(".chip.on", el).map(c => c.dataset.t);
    onSave({ be, tags, note: $("#fb-note", el).value.trim(), grader });
    $("#fb-save", el).disabled = true;
    $("#fb-done", el).innerHTML = be < p.be
      ? `<p class="note">Gespeichert: ${be}/${p.be} BE. Steht im Fehlerprotokoll – Wiederholung nach 1, 3, 7 und 14 Tagen.</p>`
      : `<p class="good">Gespeichert: volle Punktzahl.</p>`;
  };
}

// ---------------------------------------------------------------- Wiederholen
function reviewList() {
  const st = S.state();
  const due = S.dueErrors(), open = S.openErrors().filter(e => !due.includes(e));
  const row = (e) => { const t = taskById[e.taskId]; return `<li><a class="row" href="#/aufgabe/${t.id}?part=${e.partId}&review=${e.id}"><span class="grow">${taskTitle(t)} – ${e.partId})<br><span class="muted small">${e.tags.map(esc).join(", ") || "ohne Fehlertyp"}${e.note ? " · " + esc(e.note) : ""}</span></span><span class="muted small">${e.due <= Date.now() ? "fällig" : "am " + fmtDate(e.due)}<br>Stufe ${e.stage + 1}/4</span></a></li>`; };
  const tagCount = {};
  st.errors.forEach(e => e.tags.forEach(tg => tagCount[tg] = (tagCount[tg] || 0) + 1));
  const tagHtml = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="chip on">${esc(k)} · ${n}</span>`).join(" ");
  render(`<h1>Fehlerprotokoll</h1>
    <p class="muted">Jede nicht voll gelöste Teilaufgabe kommt hierher. Wiederholt wird nach 1, 3, 7 und 14 Tagen. Klappt eine Wiederholung nicht, beginnt die Folge neu.</p>
    <section class="card"><h2>Fällig (${due.length})</h2><ul class="list">${due.map(row).join("") || "<li class='muted'>Nichts fällig.</li>"}</ul></section>
    <section class="card"><h2>Geplant (${open.length})</h2><ul class="list">${open.map(row).join("") || "<li class='muted'>Keine.</li>"}</ul></section>
    ${tagHtml ? `<section class="card"><h2>Deine häufigsten Fehlertypen</h2><div class="tags">${tagHtml}</div></section>` : ""}
    <p class="muted small">Erledigt: ${st.errors.filter(e => e.done).length}</p>`);
}

// ---------------------------------------------------------------- Simulation
let exam = null, examTimer = null;
const SG_NAME = { analysis: "Analysis", stochastik: "Stochastik", linalg: "Lineare Algebra" };
function stopTimer() { clearInterval(examTimer); examTimer = null; }
const MIN_PER_BE = EXAM.teilAMaxMinutes / 30; // Teil A: 30 BE in max. 110 min (KM-Schreiben 2024 / KM 2027)
const B_TOTAL_BE = EXAM.teilB.analysis + EXAM.teilB.stochastik + EXAM.teilB.linalg; // 70
const MIN_PER_BE_B = (EXAM.totalMinutes - EXAM.teilAMaxMinutes) / B_TOTAL_BE; // Teil B: 70 BE in der Restzeit (190 min)
const beOf = (t) => t.parts.reduce((a, p) => a + p.be, 0);
// Teil A: abwechselnd aus den gewählten Sachgebieten ziehen, damit eine gemischte Simulation entsteht
function pickA(chosen, base, target) {
  const pools = chosen.map(sg => base.filter(t => t.sachgebiet === sg).sort(() => Math.random() - 0.5));
  const pick = []; let s = 0, k = 0, stuck = 0;
  while (s < target && stuck < pools.length) {
    const pool = pools[k++ % pools.length];
    const i = pool.findIndex(t => s + beOf(t) <= target + 2);
    if (i < 0) { stuck++; continue; }
    stuck = 0; pick.push(pool[i]); s += beOf(pool[i]); pool.splice(i, 1);
  }
  return pick;
}

function examStart(sub) {
  if (exam && !exam.finished && sub !== "neu") return examRun();
  exam = null;
  const iqbAll = TASKS.filter(t => t.origin === "iqb" && t.teil === "A");
  const iqb = iqbAll.filter(t => !t.zusatz);
  const SG = [["analysis", "Analysis"], ["stochastik", "Stochastik"], ["linalg", "Lin. Algebra / Geometrie"]];
  const iqbB = TASKS.filter(t => t.origin === "iqb" && t.teil === "B" && !t.zusatz);
  render(`<h1>Prüfungssimulation</h1>
    <section class="card"><h2>Teil A (ohne Hilfsmittel)</h2>
      <p>Echte IQB-Aufgaben (erhöhtes Niveau). Die Zeit richtet sich nach dem Prüfungstakt: Teil A hat 30 BE in höchstens 110 min, das sind ${MIN_PER_BE.toFixed(1).replace(".", ",")} min pro BE. Während der Simulation gibt es keine Tipps. Am Ende bewertest du jede Teilaufgabe nach Erwartungshorizont und Raster.</p>
      <fieldset class="sg-pick" id="sg-a"><legend>Sachgebiete</legend>${SG.map(([id, name]) => `<label><input type="checkbox" value="${id}" checked> ${name} <span class="muted small">(${iqb.filter(t => t.sachgebiet === id).length} Aufg.)</span></label>`).join("")}
        <label><input type="checkbox" id="sim-zus"> + Zusatz: Profil-Matrizen <span class="muted small">(${iqbAll.filter(t => t.zusatz).length} Aufg., nicht KM-Prüfungsstoff)</span></label></fieldset>
      <div class="actions"><button class="btn primary" data-be="10">Kurz · ca. 10 BE · ${Math.round(10 * MIN_PER_BE)} min</button><button class="btn primary" data-be="20">Standard · ca. 20 BE · ${Math.round(20 * MIN_PER_BE)} min</button><button class="btn primary" data-be="30">Wie Teil A · ca. 30 BE · 110 min</button></div>
      <p class="small bad-txt" id="sg-warn" hidden>Bitte mindestens ein Sachgebiet wählen.</p>
    </section>
    <section class="card" id="sim-b"><h2>Teil B (mit WTR, Formelsammlung, Merkhilfe)</h2>
      <p>Echte IQB-Aufgaben aus Teil B (erhöhtes Niveau, WTR-Version). In BW hat Teil B ${B_TOTAL_BE} BE (Analysis ${EXAM.teilB.analysis}, Stochastik ${EXAM.teilB.stochastik}, Lineare Algebra ${EXAM.teilB.linalg}) und nach Teil A noch ${EXAM.totalMinutes - EXAM.teilAMaxMinutes} min. Das sind ${MIN_PER_BE_B.toFixed(1).replace(".", ",")} min pro BE. Die IQB-Aufgaben sind zum Teil größer (Analysis 40 BE). Die Zeit wird deshalb nach BE hochgerechnet.</p>
      <fieldset class="sg-pick" id="sg-b"><legend>Sachgebiete</legend>${SG.map(([id, name]) => `<label><input type="checkbox" value="${id}" checked> ${name} <span class="muted small">(${iqbB.filter(t => t.sachgebiet === id).length} Aufg.)</span></label>`).join("")}</fieldset>
      <div class="actions"><button class="btn primary" id="sim-b-one">Eine Aufgabe</button><button class="btn primary" id="sim-b-all">Wie Teil B · je eine Aufgabe pro Sachgebiet</button></div>
      <p class="small bad-txt" id="sg-warn-b" hidden>Bitte mindestens ein Sachgebiet wählen.</p>
    </section>
    <section class="card"><h2>Volle Prüfung (Teil A + Teil B)</h2>
      <p>Teil A mit ca. 30 BE aus allen Sachgebieten (max. 110 min), danach je eine Teil-B-Aufgabe zu Analysis, Stochastik und Lineare Algebra. Insgesamt ${EXAM.totalMinutes} min bei ${EXAM.totalBE} BE, hier hochgerechnet auf die BE der IQB-Aufgaben. Die echte Wahl in Teil A („2 von 4 Aufgaben 5“ oder PLA) bildet die App nicht nach.</p>
      <div class="actions"><button class="btn primary" id="sim-full">Volle Prüfung starten</button></div></section>
    ${pastExams()}`);
  const startB = (picked, label) => {
    if (!picked.length) return;
    const beMax = picked.reduce((a, t) => a + beOf(t), 0);
    exam = { kind: "B", label, tasks: picked.map(t => t.id), beMax, limitMin: Math.round(beMax * MIN_PER_BE_B), started: Date.now(), answers: {}, finished: false, grading: false };
    examRun();
  };
  const chosenB = () => { const c = $$("#sg-b input:checked").map(i => i.value); $("#sg-warn-b").hidden = c.length > 0; return c; };
  const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
  $("#sim-b-one").onclick = () => { const c = chosenB(); if (c.length) startB([rnd(iqbB.filter(t => c.includes(t.sachgebiet)))], "Teil B"); };
  $("#sim-b-all").onclick = () => { const c = chosenB(); if (c.length) startB(c.map(sg => rnd(iqbB.filter(t => t.sachgebiet === sg))).filter(Boolean), "Teil B"); };
  $("#sim-full").onclick = () => {
    const a = pickA(SG.map(([id]) => id), iqb, 30);
    const b = SG.map(([id]) => rnd(iqbB.filter(t => t.sachgebiet === id))).filter(Boolean);
    const beA = a.reduce((s, t) => s + beOf(t), 0), beB = b.reduce((s, t) => s + beOf(t), 0);
    exam = { kind: "full", label: "Volle Prüfung", tasks: [...a, ...b].map(t => t.id), beMax: beA + beB, limitMin: Math.min(EXAM.teilAMaxMinutes, Math.round(beA * MIN_PER_BE)) + Math.round(beB * MIN_PER_BE_B), started: Date.now(), answers: {}, finished: false, grading: false };
    examRun();
  };
  $$("[data-be]").forEach(b => b.onclick = () => {
    const target = +b.dataset.be;
    const chosen = $$("#sg-a input[value]:checked").map(i => i.value);
    $("#sg-warn").hidden = chosen.length > 0;
    if (!chosen.length) return;
    const pick = pickA(chosen, $("#sim-zus").checked ? iqbAll : iqb, target);
    if (!pick.length) return;
    const s = pick.reduce((a, t) => a + beOf(t), 0);
    exam = { kind: "A", label: "Teil A", tasks: pick.map(t => t.id), beMax: s, limitMin: Math.min(EXAM.teilAMaxMinutes, Math.round(s * MIN_PER_BE)), started: Date.now(), answers: {}, finished: false, grading: false };
    examRun();
  });
}
function pastExams() {
  const ex = S.state().exams.slice(-8).reverse();
  if (!ex.length) return "";
  return `<section class="card"><h2>Bisherige Simulationen</h2><table class="tbl">${ex.map(e => `<tr><td>${fmtDate(e.started)}</td><td>${esc(e.label || "Teil A")}</td><td>${e.be}/${e.beMax} BE</td><td>${pct(e.be / e.beMax)}</td><td>${Math.round((e.finished - e.started) / 60000)} von ${e.limitMin} min</td></tr>`).join("")}</table></section>`;
}
function examRun() {
  if (exam.grading) return examGrade();
  const tasks = exam.tasks.map(id => taskById[id]);
  const kind = exam.kind || "A";
  const hm = { A: "Ohne Hilfsmittel.", B: "Hilfsmittel: WTR, Formelsammlung, Merkhilfe.", full: `Teil A ohne Hilfsmittel (in der Prüfung Abgabe nach spätestens ${EXAM.teilAMaxMinutes} min), Teil B mit WTR, Formelsammlung und Merkhilfe.` }[kind];
  const firstB = tasks.findIndex(t => t.teil === "B");
  const v = render(`<div class="examtop"><b>Simulation ${esc(exam.label || "Teil A")} · ${exam.beMax} BE</b><span id="clock" class="clock"></span><button class="btn small primary" id="ex-end">Abgeben</button></div>
    <p class="muted small">${hm} Rechne auf Papier. Notiere hier Endergebnisse und Rechenweg, oder mach am Ende ein Foto.</p>
    <div id="exam-form">${tasks.map((t, i) => `${kind === "full" && i === 0 ? `<h2 class="exam-part">Teil A · ohne Hilfsmittel</h2>` : ""}${kind === "full" && i === firstB ? `<h2 class="exam-part">Teil B · mit WTR</h2>` : ""}<section class="card"><h2>Aufgabe ${i + 1}${t.teil === "B" ? ` · ${esc(SG_NAME[t.sachgebiet] || "")}` : ""}</h2>${t.intro ? `<div class="intro">${t.intro}</div>` : ""}${t.figure ? `<figure><img src="${t.figure.src}" alt="${esc(t.figure.alt)}"><figcaption>${esc(t.figure.credit)}</figcaption></figure>` : ""}
      ${t.parts.map(p => { const key = `e-${t.id}-${p.id}`.replace(/[^a-z0-9-]/gi, "_"); return `<div class="part"><div class="parthead"><b>${t.parts.length > 1 ? p.id + ")" : ""}</b><span class="badge">${p.be} BE</span></div><div class="prompt">${p.prompt}</div>${answerInput(p, key)}<label class="work">Rechenweg<textarea id="${key}-text" rows="3"></textarea></label></div>`; }).join("")}</section>`).join("")}</div>`);
  const form = $("#exam-form", v);
  const keys = tasks.flatMap(t => t.parts.map(p => `e-${t.id}-${p.id}`.replace(/[^a-z0-9-]/gi, "_")));
  keys.forEach(key => {
    bindChoice(form, key);
    const a = exam.answers[key];
    if (a) { const f = $(`#${key}-final`, form); if (f) f.value = a.ans; $(`#${key}-text`, form).value = a.text; const o = $(`.choice[data-key="${key}"] .opt[data-v="${a.ans}"]`, form); if (o) o.classList.add("sel"); }
  });
  const capture = () => { if (!exam) return; keys.forEach(key => { exam.answers[key] = { ans: readAnswer(form, key), text: $(`#${key}-text`, form)?.value ?? "" }; }); };
  form.addEventListener("input", capture);
  form.addEventListener("click", () => setTimeout(capture, 0));
  const tick = () => {
    const left = exam.started + exam.limitMin * 60000 - Date.now();
    const c = $("#clock"); if (!c) return;
    const m = Math.floor(Math.abs(left) / 60000), s = Math.floor((Math.abs(left) % 60000) / 1000);
    c.textContent = `${left < 0 ? "−" : ""}${m}:${String(s).padStart(2, "0")}`;
    c.classList.toggle("over", left < 0); c.classList.toggle("low", left > 0 && left < 5 * 60000);
    if (left <= 0 && !exam.timeUp) { exam.timeUp = true; alert(kind === "A" ? "Die Zeit ist um. In der Prüfung müsstest du Teil A jetzt abgeben." : "Die Zeit ist um. In der Prüfung müsstest du jetzt abgeben."); }
  };
  stopTimer(); tick(); examTimer = setInterval(tick, 1000);
  $("#ex-end").onclick = () => { if (confirm("Simulation abgeben und auswerten?")) { exam.finished = Date.now(); exam.grading = true; stopTimer(); examGrade(); } };
}
function examGrade() {
  const tasks = exam.tasks.map(id => taskById[id]);
  exam.scores ||= {};
  const items = tasks.flatMap(t => t.parts.map(p => ({ t, p, key: `e-${t.id}-${p.id}`.replace(/[^a-z0-9-]/gi, "_") })));
  const v = render(`<h1>Auswertung</h1><p class="muted">Bewerte jede Teilaufgabe nach Erwartungshorizont und Raster und speichere sie. Danach siehst du das Gesamtergebnis.</p>
    ${items.map(({ t, p, key }) => `<section class="card"><div class="meta">${originBadge(t)} <span class="badge">${p.be} BE</span></div>${t.intro ? `<div class="intro muted small">${t.intro}</div>` : ""}<div class="prompt">${p.prompt}</div>
      <p class="small">Deine Eingabe: <code>${esc(exam.answers[key]?.ans || "–")}</code></p><div id="${key}-fb"></div></section>`).join("")}
    <div id="ex-sum"></div>`);
  items.forEach(({ t, p, key }) => {
    const a = exam.answers[key] || { ans: "", text: "" };
    feedbackPanel($(`#${key}-fb`, v), t, p, {
      auto: checkAnswer(p.check, a.ans), text: a.text, photo: null, hintsUsed: 0, solutionSeen: false, saveLabel: "Teilaufgabe werten",
      onSave: ({ be, tags, note, grader }) => {
        if (exam.scores[key] == null) S.addAttempt({ mode: "exam", taskId: t.id, partId: p.id, bpe: t.bpe, be, beMax: p.be, errorTags: tags, note, grader, answer: a.ans });
        exam.scores[key] = be;
        if (Object.keys(exam.scores).length === items.length) examSummary(items);
      },
    });
  });
}
function examSummary(items) {
  const be = items.reduce((s, i) => s + exam.scores[i.key], 0);
  S.addExam({ label: exam.label || "Teil A", started: exam.started, finished: exam.finished, limitMin: exam.limitMin, taskIds: exam.tasks, be, beMax: exam.beMax });
  const p = be / exam.beMax;
  const np = notenpunkte(be, exam.beMax);
  $("#ex-sum").innerHTML = `<section class="card result"><h2>Ergebnis</h2><p class="big2">${be} / ${exam.beMax} BE · ${percentBW(be, exam.beMax)} %</p>
    <p>Das entspricht <b>${np} Notenpunkten</b> <span class="muted small">(Abitur-Schlüssel nach <a href="${GRADING_SOURCE.url}" target="_blank" rel="noopener">Lehrerfreund</a>: KMK-Prozentgrenzen, BW-Rundung „aufrunden“. Die Simulation deckt nur einen Teil der Prüfung ab, das Ergebnis ist deshalb eine Hochrechnung.)</span></p>
    <p>Zeit: ${Math.round((exam.finished - exam.started) / 60000)} von ${exam.limitMin} min</p>
    <div class="actions"><a class="btn primary" href="#/wiederholen">Fehlerprotokoll</a><button class="btn" id="ex-new">Neue Simulation</button></div></section>`;
  $("#ex-new").onclick = () => { exam = null; examStart("neu"); };
  exam = null;
  $("#ex-sum").scrollIntoView({ behavior: "smooth" });
}

// ---------------------------------------------------------------- Fortschritt & Lernplan
function bar(v) { return `<span class="bar" title="${pct(v)}"><i style="width:${v == null ? 0 : Math.round(v * 100)}%" class="${v == null ? "" : v < 0.5 ? "lo" : v < 0.8 ? "mid" : "hi"}"></i></span>`; }

function progress() {
  const m = S.mastery();
  const diagV = S.state().diagnose?.perBpe || {};
  const groups = SACHGEBIETE.map(g => {
    const rows = BPE.filter(b => b.sg === g.id && inScope(b)).map(b => {
      const v = m[b.id]?.value ?? diagV[b.id];
      const k = b.k.map(kk => `<li><span class="grow"><b>${kk.id}</b> ${esc(kk.t)}</span>${bar(m[kk.id]?.value)}</li>`).join("");
      return `<details class="bperow"><summary><span class="bpe">BPE ${b.id}</span><span class="grow">${esc(b.title)}${b.zusatz ? ' <span class="badge fit-zus">Zusatz</span>' : ""}</span><span class="muted small">${m[b.id]?.n || 0}×</span>${bar(v)}</summary><ul class="komp">${k}</ul></details>`;
    }).join("");
    return rows ? `<section class="card"><h2>${g.name}</h2>${rows}</section>` : "";
  }).join("");
  const P = buildPlan(AVAILABLE);
  const planRows = P.plan.map(w => `<tr class="${w.sim ? "sim" : ""}"><td>${w.week}</td><td>${fmtDate(w.start)}</td><td>${esc(w.phase)}</td><td>${w.focus.map(b => `BPE ${b.id} ${esc(b.title)}${AVAILABLE.has(b.id) ? "" : "*"}`).join("<br>")}</td></tr>`).join("");
  render(`<h1>Fortschritt &amp; Lernplan</h1>
    <section class="card"><h2>Lernplan bis ${fmtDate(S.state().settings.examDate)}</h2>
      <p class="muted small">${P.weeks} Wochen: ${P.gapWeeks} × Lücken schließen, ${P.learnWeeks - P.gapWeeks} × Sachgebiete im Wechsel, ${P.simWeeks} × Simulation &amp; Wiederholung. Schwerpunkte nach Zeitrichtwert × (1 − Beherrschung). Fällige Wiederholungen kommen jeden Tag zuerst. * = Aufgaben in der App folgen.</p>
      <div class="scroll"><table class="tbl plan"><tr><th>Wo.</th><th>ab</th><th>Phase</th><th>Schwerpunkte</th></tr>${planRows}</table></div></section>
    <h2>Beherrschung pro BPE</h2><p class="muted small">Gewichtet nach Aktualität. Tipps und angesehene Lösungen senken den Wert. Ohne eigene Versuche gilt der Diagnosewert.</p>
    ${groups}`);
}

// ---------------------------------------------------------------- Einstellungen
function settings() {
  const st = S.state().settings;
  const v = render(`<h1>Einstellungen</h1>
    <section class="card form">
      <label>Prüfungstermin<input type="date" id="s-date" value="${esc(st.examDate)}"></label>
      <label>Lernzeit pro Tag (min)<input type="number" id="s-min" min="10" max="240" value="${st.minutesPerDay}"></label>
      <label>Claude-API-Schlüssel (optional, für KI-Feedback zum Rechenweg)<input type="password" id="s-key" value="${esc(st.apiKey)}" placeholder="sk-ant-…" autocomplete="off"></label>
      <p class="muted small">Der Schlüssel wird nur in diesem Browser gespeichert und nur an api.anthropic.com gesendet. Für die KI-Bewertung gehen Aufgabe, Lösung, dein Text und dein Foto an Claude (${esc(st.model)}). Bei einer Ablehnung leitet die API automatisch auf ein Ersatzmodell um („server-side fallback“). Ohne Schlüssel funktioniert alles mit Selbstbewertung.</p>
      <div class="actions"><button class="btn primary" id="s-save">Speichern</button></div>
    </section>
    <section class="card form"><h2>Zusatzthemen im Lernplan</h2>
      <p class="muted small">Laut KM „Anforderungen Abitur 2027“ sind nur BPE 1–18 und die gemeinsamen Matrix-Inhalte Prüfungsstoff. Diese Themen kannst du zusätzlich in den Lernplan nehmen. Sie zählen dort halb. Üben kannst du sie immer.</p>
      ${BPE.filter(b => b.zusatz).map(b => `<label class="check"><input type="checkbox" data-zus="${b.id}" ${(st.zusatz ?? ZUSATZ_DEFAULT)[b.id] ? "checked" : ""}> BPE ${b.id}: ${esc(b.title)}${b.profil ? ` <span class="muted small">(Profil ${b.profil})</span>` : ""}</label>`).join("")}
      <div class="actions"><button class="btn primary" id="s-zus">Übernehmen</button></div>
    </section>
    <section class="card"><h2>Daten</h2><p class="muted small">Dein Lernstand liegt nur auf diesem Gerät. Mit Export/Import nimmst du ihn zwischen Handy und Laptop mit. Der API-Schlüssel wird nicht exportiert.</p>
      <div class="actions"><button class="btn" id="s-exp">Exportieren</button><label class="btn">Importieren<input type="file" accept="application/json" id="s-imp" hidden></label><button class="btn danger" id="s-reset">Alles zurücksetzen</button></div></section>`);
  $("#s-save").onclick = () => { S.setSettings({ examDate: $("#s-date").value || EXAM.date, minutesPerDay: +$("#s-min").value || 45, apiKey: $("#s-key").value.trim() }); toast("Gespeichert"); };
  $("#s-zus").onclick = () => { S.setSettings({ zusatz: Object.fromEntries($$("[data-zus]").map(i => [i.dataset.zus, i.checked])) }); toast("Lernplan angepasst"); };
  $("#s-exp").onclick = () => {
    const blob = new Blob([S.exportJSON()], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `abi27-lernstand-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $("#s-imp").onchange = async (e) => { try { S.importJSON(await e.target.files[0].text()); toast("Importiert"); } catch (err) { alert(err.message); } };
  $("#s-reset").onclick = () => { if (confirm("Wirklich den gesamten Lernstand löschen?")) { S.reset(); toast("Zurückgesetzt"); } };
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 1800); }

// ---------------------------------------------------------------- Quellen
function sources() {
  const src = EXAM.sources.map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("");
  const n = { iqb: TASKS.filter(t => t.origin === "iqb").length, ki: TASKS.filter(t => t.origin === "ki").length };
  render(`<h1>Grundlagen &amp; Quellen</h1>
    <section class="card"><h2>Prüfungsformat (KM, Anforderungen Abitur 2027)</h2><ul>
      <li>Prüfungsstoff: BPE 1–18 sowie die gemeinsamen Inhalte von BPE 19.1, 20.1 und 21.1</li>
      <li>300 min Arbeitszeit inkl. Auswahlzeit, 100 BE</li>
      <li>Teil A ohne Hilfsmittel, Abgabe spätestens nach 110 min: Aufgaben 1–4 Pflicht; dazu 2 von 4 Aufgaben 5 (Sachgebiete 1 und 2) <em>oder</em> Aufgabe 6 (PLA, mit WTR)</li>
      <li>Teil B mit WTR, IQB-Formelsammlung und Merkhilfe: Analysis 30 BE, Stochastik 20 BE, Lineare Algebra 20 BE</li>
      <li>Termin: Mittwoch, 05.05.2027</li></ul>
      <p class="note">Abgrenzung Matrizen: Prüfungsrelevant sind nur die gemeinsamen Inhalte von 19.1, 20.1 und 21.1: Schreibweise, Einheits- und Diagonalmatrix, Rechenoperationen, Invertieren. Die WG-Themen Produktionsprozesse und Verflechtungsmatrizen (19.2/19.3) gehören laut Wortlaut nicht dazu.</p>
      <p class="note">Trotzdem enthält die App alle Bildungsplan-Themen: die Profil-Matrizen (BPE 19 WG, 20 TG, 21 AG/BTG/EG/SGG) und die Wahlgebiete (BPE 22). Diese Aufgaben tragen das Etikett <span class="badge fit-zus">Zusatz: nicht KM-Prüfungsstoff 2027</span>. Ob sie in den Lernplan kommen, stellst du in den Einstellungen ein. Standard: BPE 19 und 22 sind an, BPE 20 und 21 aus.</p></section>
    <section class="card"><h2>Dokumente</h2><ul>${src}<li><a href="https://www.iqb.hu-berlin.de/de/schule/aufgaben/sekii/abiturpruefungsaufgaben-mathematik/" target="_blank" rel="noopener">IQB: Abiturprüfungsaufgaben Mathematik</a></li></ul></section>
    <section class="card"><h2>Aufgaben in dieser Version</h2>
      <table class="tbl"><tr><th></th><th>IQB Teil A</th><th>IQB Teil B</th><th>KI-Übung</th></tr>${[["analysis", "Analysis"], ["stochastik", "Stochastik"], ["linalg", "Lin. Algebra / Geometrie"]].map(([id, name]) => `<tr><td>${name}</td><td>${TASKS.filter(t => t.sachgebiet === id && t.origin === "iqb" && t.teil === "A" && !t.zusatz).length}</td><td>${TASKS.filter(t => t.sachgebiet === id && t.origin === "iqb" && t.teil === "B" && !t.zusatz).length}</td><td>${TASKS.filter(t => t.sachgebiet === id && t.origin === "ki" && !t.zusatz).length}</td></tr>`).join("")}<tr><td>Zusatz: Profil-Matrizen, Wahlgebiete</td><td>${TASKS.filter(t => t.zusatz && t.origin === "iqb" && t.teil === "A").length}</td><td>${TASKS.filter(t => t.zusatz && t.origin === "iqb" && t.teil === "B").length}</td><td>${TASKS.filter(t => t.zusatz && t.origin === "ki").length}</td></tr></table>
      <p>${n.iqb} echte IQB-Aufgaben (Teil A und Teil B mit WTR, erhöhtes Niveau, 2022–2025) und ${n.ki} KI-Übungen. Alle Lösungen sind mit sympy nachgerechnet (<code>tools/verify_tasks.py</code>). Abbildungen sind aus den IQB-PDFs übernommen. Wo eine Teilaufgabe eine Zeichnung in der Abbildung verlangt, steht die Lösung nur als Beschreibung da. Teil-B-Aufgaben des IQB sind teils größer als in BW (Analysis 40 statt 30 BE). Bei AG/LA steht „(A1)“ für die IQB-Variante mit Matrizen und „(A2)“ für die Variante Analytische Geometrie.</p>
      <p><span class="badge ki">KI-Übung</span> = selbst erstellt, keine Abituraufgabe. <span class="badge iqb">IQB-Pool</span> = wörtlich aus dem IQB-PDF, Lösung = Erwartungshorizont. Tipps und Raster bei IQB-Aufgaben sind KI-ergänzt.</p>
      <p><span class="badge fit-no">passt NICHT zu BW</span> markiert IQB-Aufgaben mit Inhalten außerhalb des BW-Prüfungsstoffs, z. B. Hypothesentests, partielle Integration oder CAS.</p></section>
    <section class="card"><h2>Notenschlüssel (100 BE)</h2>
      <p class="small">Quelle: <a href="${GRADING_SOURCE.url}" target="_blank" rel="noopener">Lehrerfreund, Notenschlüsselrechner für das Abitur</a>. Prozentgrenzen nach KMK-Standard. In Baden-Württemberg wird der Prozentwert aufgerundet, bevor man die Note abliest (Beispiel: 26,6 % → 27 % → 2 NP).</p>
      <table class="np-table"><tr><th>NP</th>${schluessel(100).map(r => `<td>${r.np}</td>`).join("")}</tr>
      <tr><th>ab BE</th>${schluessel(100).map(r => `<td>${r.minBE}</td>`).join("")}</tr></table></section>`);
}

// ---------------------------------------------------------------- Start
router();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
