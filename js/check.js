// Automatische Prüfung von Endergebnissen.
// Kleiner, sicherer Ausdrucksparser (kein eval): + − · / ^, Klammern, implizite Multiplikation,
// Funktionen sin cos tan ln log exp sqrt abs, Konstanten pi e, Dezimalkomma.

const FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs, arcsin: Math.asin, arccos: Math.acos };
const CONSTS = { pi: Math.PI, e: Math.E };
const NAMES = Object.keys(FUNCS).concat(Object.keys(CONSTS)).sort((a, b) => b.length - a.length);

export function normalize(s) {
  return String(s)
    .replace(/[−–]/g, "-").replace(/[·×⋅*]/g, "*").replace(/÷/g, "/").replace(/π/g, "pi")
    .replace(/√\s*\(/g, "sqrt(").replace(/√\s*([0-9a-z.]+)/gi, "sqrt($1)")
    .replace(/²/g, "^2").replace(/³/g, "^3").replace(/⁴/g, "^4")
    .replace(/\\cdot/g, "*").replace(/\\pi/g, "pi").replace(/\\ln/g, "ln").replace(/\\sqrt\{([^}]*)\}/g, "sqrt($1)")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "(($1)/($2))").replace(/[{}]/g, m => (m === "{" ? "(" : ")"))
    .replace(/\s+/g, " ").trim();
}

function tokenize(src, vars) {
  const s = src.toLowerCase();
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === " ") { i++; continue; }
    if (/[0-9.,]/.test(ch)) {
      let j = i; while (j < s.length && /[0-9.,]/.test(s[j])) j++;
      const raw = s.slice(i, j).replace(",", ".");
      if (!/^\d*\.?\d+$|^\d+\.$/.test(raw)) throw new Error("Zahl nicht lesbar: " + s.slice(i, j));
      out.push({ t: "num", v: parseFloat(raw) }); i = j; continue;
    }
    if (/[a-z]/.test(ch)) {
      const name = NAMES.find(n => s.startsWith(n, i));
      if (name && !(vars.includes(name))) {
        out.push(FUNCS[name] ? { t: "fn", v: name } : { t: "num", v: CONSTS[name] }); i += name.length; continue;
      }
      if (vars.includes(ch)) { out.push({ t: "var", v: ch }); i++; continue; }
      throw new Error(`Unbekanntes Zeichen „${ch}“`);
    }
    if ("+-*/^()".includes(ch)) { out.push({ t: "op", v: ch }); i++; continue; }
    throw new Error(`Unbekanntes Zeichen „${ch}“`);
  }
  // implizite Multiplikation einfügen
  const res = [];
  for (let k = 0; k < out.length; k++) {
    const a = out[k - 1], b = out[k];
    const aEnds = a && (a.t === "num" || a.t === "var" || (a.t === "op" && a.v === ")"));
    const bStarts = b.t === "num" || b.t === "var" || b.t === "fn" || (b.t === "op" && b.v === "(");
    if (aEnds && bStarts) res.push({ t: "op", v: "*" });
    res.push(b);
  }
  return res;
}

// Rekursiver Abstieg: expr := term (+|- term)* ; term := unary ((*|/) unary)* ;
// unary := (+|-) unary | power ; power := atom (^ unary)? ; atom := num | var | fn atom | ( expr )
function parse(tokens) {
  let i = 0;
  const peek = () => tokens[i];
  const eat = (v) => { const t = tokens[i]; if (!t || t.v !== v) throw new Error(`„${v}“ erwartet`); i++; };
  function expr() {
    let n = term();
    while (peek() && peek().t === "op" && (peek().v === "+" || peek().v === "-")) { const op = tokens[i++].v; n = { op, a: n, b: term() }; }
    return n;
  }
  function term() {
    let n = unary();
    while (peek() && peek().t === "op" && (peek().v === "*" || peek().v === "/")) { const op = tokens[i++].v; n = { op, a: n, b: unary() }; }
    return n;
  }
  function unary() {
    const t = peek();
    if (t && t.t === "op" && (t.v === "-" || t.v === "+")) { i++; const n = unary(); return t.v === "-" ? { op: "neg", a: n } : n; }
    return power();
  }
  function power() {
    const base = atom();
    if (peek() && peek().v === "^") { i++; return { op: "^", a: base, b: unary() }; }
    return base;
  }
  function atom() {
    const t = tokens[i++];
    if (!t) throw new Error("Ausdruck unvollständig");
    if (t.t === "num") return { num: t.v };
    if (t.t === "var") return { v: t.v };
    if (t.t === "fn") {
      // ln2, sin x, sqrt3 erlaubt; Potenz am Argument wie ln x^2 → ln(x^2)
      if (peek() && peek().v === "(") { i++; const a = expr(); eat(")"); return { fn: t.v, a }; }
      return { fn: t.v, a: power() };
    }
    if (t.v === "(") { const n = expr(); eat(")"); return n; }
    throw new Error(`Unerwartet: „${t.v}“`);
  }
  const tree = expr();
  if (i < tokens.length) throw new Error(`Unerwartet: „${tokens[i].v}“`);
  return tree;
}

function evalTree(n, env) {
  if ("num" in n) return n.num;
  if ("v" in n) return env[n.v];
  if (n.fn) return FUNCS[n.fn](evalTree(n.a, env));
  const a = evalTree(n.a, env);
  if (n.op === "neg") return -a;
  const b = evalTree(n.b, env);
  switch (n.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": return a / b; case "^": return Math.pow(a, b); }
  throw new Error("op");
}

export function compile(src, vars = []) {
  let s = normalize(src);
  // "f(x) = …", "y = …", "k = 3" → rechte Seite
  if (s.includes("=")) s = s.slice(s.lastIndexOf("=") + 1);
  if (!s.trim()) throw new Error("Leere Eingabe");
  const tree = parse(tokenize(s, vars));
  return (env = {}) => evalTree(tree, env);
}

const close = (a, b, tol) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

function samples(vars, domain = [-2.3, 2.7], n = 7) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const env = {};
    vars.forEach((v, j) => { env[v] = domain[0] + ((k * 0.6180339 + j * 0.31) % 1) * (domain[1] - domain[0]); });
    pts.push(env);
  }
  return pts;
}

function splitList(s) {
  return normalize(s).replace(/\b(oder|und|v)\b|∨/gi, ";").replace(/[{}\[\]]/g, "")
    .replace(/\bx\s*\d?\s*=/gi, "").split(";").map(t => t.trim()).filter(Boolean);
}

// Ergebnis: { status: "richtig" | "falsch" | "unlesbar" | "nicht_pruefbar", msg }
export function checkAnswer(check, input) {
  if (!check || check.type === "none") return { status: "nicht_pruefbar", msg: "Für diese Teilaufgabe gibt es keine automatische Prüfung – bewerte anhand des Rasters." };
  if (input == null || String(input).trim() === "") return { status: "unlesbar", msg: "Kein Endergebnis eingegeben." };
  try {
    switch (check.type) {
      case "number": {
        let v = compile(input)(); const ref = compile(check.value)();
        if (check.absolute) v = Math.abs(v);
        const tol = check.tol ?? 1e-6;
        return close(v, ref, tol) ? { status: "richtig", msg: "Endergebnis stimmt." } : { status: "falsch", msg: `Dein Wert ≈ ${fmt(v)} stimmt nicht.` };
      }
      case "expr": case "antideriv": {
        const vars = check.vars || ["x"];
        const f = compile(input, vars), ref = compile(check.value, vars);
        const pts = samples(vars, check.domain);
        if (check.type === "expr") {
          const good = pts.every(env => close(f(env), ref(env), 1e-6));
          return good ? { status: "richtig", msg: "Term stimmt (numerisch an mehreren Stellen geprüft)." } : { status: "falsch", msg: "Der Term stimmt nicht mit der Lösung überein." };
        }
        const h = 1e-5;
        const good = pts.every(env => {
          const x = vars[0];
          const d = (f({ ...env, [x]: env[x] + h }) - f({ ...env, [x]: env[x] - h })) / (2 * h);
          return close(d, ref(env), 1e-4);
        });
        return good ? { status: "richtig", msg: "Ableitung deiner Stammfunktion ergibt f(x) – richtig." } : { status: "falsch", msg: "Leitet man deinen Term ab, erhält man nicht f(x)." };
      }
      case "set": {
        const mine = splitList(input).map(t => compile(t)()).sort((a, b) => a - b);
        const ref = check.value.map(t => compile(t)()).sort((a, b) => a - b);
        if (mine.length !== ref.length) return { status: "falsch", msg: `Du hast ${mine.length} Wert(e) angegeben, erwartet sind ${ref.length}.` };
        return mine.every((v, k) => close(v, ref[k], check.tol ?? 1e-6)) ? { status: "richtig", msg: "Alle Werte stimmen." } : { status: "falsch", msg: "Mindestens ein Wert stimmt nicht." };
      }
      case "point": {
        const refs = check.alts || [check.value];
        const n = refs[0].length;
        const parts = normalize(input).replace(/^[a-z]\s*/i, "").replace(/[()]/g, "").split(/[|;]/).map(t => t.trim()).filter(Boolean);
        if (parts.length !== n) return { status: "unlesbar", msg: n === 2 ? "Punkt bitte als (x|y) eingeben, z. B. (1|0)." : "Punkt bitte als (x|y|z) eingeben, z. B. (1|0|2)." };
        const P = parts.map(t => compile(t)());
        const hit = refs.some(r => r.every((t, k) => close(P[k], compile(t)(), 1e-6)));
        return hit ? { status: "richtig", msg: "Punkt stimmt." } : { status: "falsch", msg: "Der Punkt stimmt nicht." };
      }
      case "points": { // mehrere Punkte in fester Reihenfolge, z. B. C und D; alts = mögliche Lösungen
        const pts = tuples(input);
        const refs = check.alts || [check.value];
        if (pts.length !== refs[0].length) return { status: "unlesbar", msg: `Bitte ${refs[0].length} Punkte angeben, z. B. C(1|2|3), D(4|5|6).` };
        const hit = refs.some(r => r.every((pt, k) => pt.length === pts[k].length && pt.every((t, j) => close(pts[k][j], compile(t)(), 1e-6))));
        return hit ? { status: "richtig", msg: "Alle Punkte stimmen." } : { status: "falsch", msg: "Mindestens ein Punkt stimmt nicht." };
      }
      case "line": { // Gerade: Stützpunkt + Richtungsvektor, Vergleich als Punktmenge
        const tp = tuples(input);
        if (tp.length !== 2 || tp.some(v => v.length !== 3)) return { status: "unlesbar", msg: "Gerade bitte als (x|y|z) + t(a|b|c) eingeben." };
        const [P, u] = tp, Q = check.point.map(t => compile(t)()), v = check.dir.map(t => compile(t)());
        const ok = norm(u) > 1e-9 && parallel(u, v) && (norm(sub(P, Q)) < 1e-9 || parallel(sub(P, Q), v));
        return ok ? { status: "richtig", msg: "Die Gerade stimmt (gleiche Punktmenge)." } : { status: "falsch", msg: "Das ist nicht die gesuchte Gerade." };
      }
      case "collinear": { // Vektor bis auf Vielfaches (≠ 0)
        const tp = tuples(input);
        const v = check.value.map(t => compile(t)());
        if (tp.length !== 1 || tp[0].length !== v.length) return { status: "unlesbar", msg: "Vektor bitte als (a|b) bzw. (a|b|c) eingeben." };
        return norm(tp[0]) > 1e-9 && parallel(tp[0], v) ? { status: "richtig", msg: "Richtung stimmt (jedes Vielfache ≠ 0 ist richtig)." } : { status: "falsch", msg: "Die Richtung stimmt nicht." };
      }
      case "plane": { // Koordinatenform; gleich, wenn Koeffizienten proportional
        const mine = planeCoeffs(input), ref = planeCoeffs(check.value);
        if (!mine) return { status: "unlesbar", msg: "Ebene bitte als Koordinatengleichung eingeben, z. B. 3x1 + 4x3 = 40." };
        return parallel(mine, ref) ? { status: "richtig", msg: "Die Ebenengleichung stimmt." } : { status: "falsch", msg: "Die Ebenengleichung stimmt nicht." };
      }
      case "tuple": { // mehrere benannte Werte, z. B. a=2; b=1
        const names = check.names;
        const items = normalize(input).split(/;|\n/).map(t => t.trim()).filter(Boolean);
        if (items.length !== names.length) return { status: "unlesbar", msg: `Bitte ${names.length} Werte mit Semikolon trennen: ${names.join("; ")}.` };
        const named = items.every(t => /^[a-z]\w*\s*=/i.test(t));
        const val = {};
        items.forEach((t, k) => { if (named) { const [nm, rhs] = t.split("="); val[nm.trim().toLowerCase()] = compile(rhs)(); } else val[names[k].toLowerCase()] = compile(t)(); });
        const good = names.every((nm, k) => close(val[nm.toLowerCase()], compile(check.value[k])(), check.tol ?? 1e-6));
        return good ? { status: "richtig", msg: "Alle Werte stimmen." } : { status: "falsch", msg: "Mindestens ein Wert stimmt nicht." };
      }
      case "choice":
        return input === check.value ? { status: "richtig", msg: "Richtige Auswahl." } : { status: "falsch", msg: "Falsche Auswahl." };
    }
  } catch (e) {
    return { status: "unlesbar", msg: "Eingabe nicht lesbar: " + e.message };
  }
  return { status: "nicht_pruefbar", msg: "" };
}

// (1|2|3) bzw. (1;2;3) → [[1,2,3]] – alle Klammergruppen der Eingabe
function tuples(input) {
  const s = normalize(input);
  return [...s.matchAll(/\(([^()]*[|;][^()]*)\)/g)].map(m => m[1].split(/[|;]/).map(t => compile(t.trim())()));
}
const sub = (a, b) => a.map((x, i) => x - b[i]);
const norm = (a) => Math.hypot(...a);
function parallel(a, b) { // a = λ·b mit λ ≠ 0
  const na = norm(a), nb = norm(b);
  if (na < 1e-12 || nb < 1e-12) return false;
  const dot = a.reduce((s, x, i) => s + x * b[i], 0);
  return Math.abs(Math.abs(dot) - na * nb) <= 1e-7 * na * nb;
}
// Koordinatengleichung → [a, b, c, d] mit a·x1 + b·x2 + c·x3 − d = 0 (x, y, z ebenfalls erlaubt)
function planeCoeffs(src) {
  let s = normalize(src).toLowerCase().replace(/^[a-z]\s*:/, "").replace(/x\s*_?\s*1/g, "x").replace(/x\s*_?\s*2/g, "y").replace(/x\s*_?\s*3/g, "z");
  if (!s.includes("=")) return null;
  const [l, r] = s.split("=");
  try {
    const f = compile(l, ["x", "y", "z"]), g = compile(r, ["x", "y", "z"]);
    const h = (x, y, z) => f({ x, y, z }) - g({ x, y, z });
    const d0 = h(0, 0, 0), a = h(1, 0, 0) - d0, b = h(0, 1, 0) - d0, c = h(0, 0, 1) - d0;
    if (Math.abs(h(1.7, -2.3, 0.9) - (a * 1.7 - b * 2.3 + c * 0.9 + d0)) > 1e-7) return null; // nicht linear
    if (Math.hypot(a, b, c) < 1e-12) return null;
    return [a, b, c, -d0];
  } catch { return null; }
}

const fmt = (v) => (Number.isFinite(v) ? (Math.round(v * 1e4) / 1e4).toString().replace(".", ",") : "?");

export function inputHint(check) {
  switch (check?.type) {
    case "number": return "Zahl oder Term, z. B. 4/3, 6sqrt(3), 50ln(2), pi";
    case "expr": return `Term in ${(check.vars || ["x"]).join(", ")}, z. B. 6x^2-4x+1`;
    case "antideriv": return "Stammfunktion F(x), z. B. x^4-0,5e^(2x)+ln(x)";
    case "set": return "Werte mit Semikolon trennen, z. B. -1; 2";
    case "point": return (check.alts?.[0] || check.value).length === 3 ? "Punkt als (x|y|z), z. B. (1|0|2)" : "Punkt als (x|y), z. B. (1|0)";
    case "points": return "Punkte als C(x|y|z), D(x|y|z)";
    case "line": return "Gerade als (x|y|z) + t(a|b|c)";
    case "collinear": return check.value.length === 3 ? "Vektor als (a|b|c)" : "Vektor als (a|b)";
    case "plane": return "Koordinatenform, z. B. 3x1 + 4x3 = 40";
    case "tuple": return check.names.map(n => n + " = …").join("; ");
    default: return "";
  }
}
