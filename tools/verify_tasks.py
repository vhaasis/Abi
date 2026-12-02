#!/usr/bin/env python3
"""Rechnet alle Aufgaben unabhängig mit sympy nach und vergleicht mit den
Prüfwerten (check.value) in data/tasks/*.js.

Aufruf:  node tools/dump_tasks.mjs > /tmp/tasks.json && python3 tools/verify_tasks.py /tmp/tasks.json
"""
import json, sys
import sympy as sp

x, a, k, p, c, u, b, d, z = sp.symbols("x a k p c u b d z", real=True)
results = []


def ok(tid, part, cond, msg):
    results.append((tid, part, bool(cond), msg))


def to_sym(s, local=None):
    s = s.replace("^", "**")
    loc = {"x": x, "a": a, "e": sp.E, "pi": sp.pi, "ln": sp.log, "sqrt": sp.sqrt}
    from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application
    return parse_expr(s, local_dict=loc, transformations=standard_transformations + (implicit_multiplication_application,))


# ---------------------------------------------------------------- unabhängige Rechnungen
def compute():
    R = {}
    # IQB 2022 A 1.2
    f = x**4 + (2 - k) * x**3 - k * x**2
    f2 = f.subs(k, 2)
    R[("iqb-2022-eA-A-ana-1-2", "a")] = ("sym", sp.simplify(f2.subs(x, -x) - f2) == 0)
    ks = sp.solve(sp.diff(f, x, 2).subs(x, 1), k)
    kk = ks[0]
    third = sp.diff(f, x, 3).subs({x: 1, k: kk})
    R[("iqb-2022-eA-A-ana-1-2", "b")] = ("num", kk, f"k={kk}, f'''(1)={third} (≠0: echte Wendestelle)")
    assert third != 0

    # IQB 2022 A 2
    A_, B_, C_ = sp.symbols("A B C", real=True)
    g = A_ * x**2 + B_ * x + C_
    sol = sp.solve([g.subs(x, 0) - 1, sp.diff(g, x).subs(x, 0) * sp.Rational(1, 4) + 1], [B_, C_], dict=True)[0]
    g1 = g.subs(sol)
    xe = sp.solve(sp.diff(g1, x), x)[0]
    As = sp.solve(sp.Eq(g1.subs(x, xe), xe), A_)
    gg = sp.expand(g1.subs(A_, As[0]))
    R[("iqb-2022-eA-A-ana-2", "a")] = ("expr", gg, f"g(x)={gg}")

    # IQB 2023 A 2.2: Kosinus mit Periode p, HP (p/2|p), WP (p/4|p/2)
    pp = sp.symbols("pp", positive=True)
    A1, D1 = sp.symbols("A1 D1", real=True)
    bb = 2 * sp.pi / pp
    fc = A1 * sp.cos(bb * x) + D1
    s = sp.solve([fc.subs(x, pp / 2) - pp, fc.subs(x, pp / 4) - pp / 2], [A1, D1], dict=True)[0]
    fc = fc.subs(s)
    assert sp.simplify(sp.diff(fc, x).subs(x, pp / 2)) == 0 and sp.simplify(sp.diff(fc, x, 2).subs(x, pp / 2)) < 0
    assert sp.simplify(sp.diff(fc, x, 2).subs(x, pp / 4)) == 0
    R[("iqb-2023-eA-A-ana-2-2", "a")] = ("num", sp.simplify(sp.diff(fc, x).subs(x, pp / 4)), f"f(x)={fc}")

    # IQB 2024 A 1.2
    fa = a * x**3 + a * x**2
    R[("iqb-2024-eA-A-ana-1-2", "a")] = ("num", sp.solve(fa.subs(x, 1) - 6, a)[0], "")
    ap = sp.symbols("ap", positive=True)
    fap = fa.subs(a, ap)
    zs = sorted(sp.solve(fap, x))
    mid = (zs[0] + zs[-1]) / 2
    area = sp.integrate(sp.sign(fap.subs(x, mid)) * fap, (x, zs[0], zs[-1]))
    R[("iqb-2024-eA-A-ana-1-2", "b")] = ("expr_a", sp.simplify(area.subs(ap, a)), f"Nullstellen {zs}")

    # IQB 2024 A 2.3
    F = sp.integrate(2 * sp.exp(2 * x), x)
    F = F + (1 - F.subs(x, 0))
    f100 = sp.diff(F, x, 100)
    cs = sp.solve(sp.Eq(F.subs(x, x - c), f100), c)
    R[("iqb-2024-eA-A-ana-2-3", "a")] = ("num_abs", sp.Abs(cs[0]), f"f={F}, c={sp.nsimplify(cs[0])} ≈ {float(cs[0]):.4f}")

    # IQB 2025 A 1.1
    ap2 = sp.symbols("ap2", positive=True)
    fs = x * sp.exp(-ap2 * x**2)
    R[("iqb-2025-eA-A-ana-1-1", "a")] = ("num", sp.diff(fs, x).subs(x, 0), "unabhängig von a")
    R[("iqb-2025-eA-A-ana-1-1", "b")] = ("sym", sp.simplify(fs.subs(x, -x) + fs) == 0)

    # IQB 2025 A 1.2
    f = x**3 / 4 - 3 * x
    R[("iqb-2025-eA-A-ana-1-2", "a")] = ("sym", sp.diff(f, x).subs(x, 2) == 0 and sp.diff(f, x, 2).subs(x, 2) != 0)
    Fs = sp.integrate(f, x)  # x^4/16 - 3x^2/2
    # Graph II laut Abbildung: Maximum (0|3), Minima bei ±3,46 mit y≈-6 -> F + 3
    F3 = Fs + 3
    crit = sp.solve(f, x)
    vals = {float(cc): float(F3.subs(x, cc)) for cc in crit}
    ok("iqb-2025-eA-A-ana-1-2", "b-figure", abs(vals[0.0] - 3) < 1e-9 and all(abs(v + 6) < 1e-9 for kk_, v in vals.items() if kk_ != 0),
       f"F(x)+3 hat Extrema {vals} – passt zu Graph II (Max (0|3), Min (±3,46|−6))")
    R[("iqb-2025-eA-A-ana-1-2", "b")] = ("choice", "Graph II", "")

    # KI-Übungen
    R[("ki-ana-poly-substitution", "a")] = ("set", sp.solve(x**4 - 5 * x**2 + 4, x))
    R[("ki-ana-exp-substitution", "a")] = ("set", sp.solve(2 * sp.exp(2 * x) - 5 * sp.exp(x) + 2, x))
    cand = sp.solve(x + 5 - (x - 1) ** 2, x)
    R[("ki-ana-wurzelgleichung", "a")] = ("set", [s_ for s_ in cand if sp.sqrt(s_ + 5) == s_ - 1])
    R[("ki-ana-produktregel", "a")] = ("expr", sp.diff((2 * x + 1) * sp.exp(-x), x))
    f = x**3 - 2 * x
    R[("ki-ana-tangente", "a")] = ("expr", sp.expand(sp.diff(f, x).subs(x, 1) * (x - 1) + f.subs(x, 1)))
    f = x**3 - 3 * x**2 + 2
    hp = [s_ for s_ in sp.solve(sp.diff(f, x), x) if sp.diff(f, x, 2).subs(x, s_) < 0]
    R[("ki-ana-kurvendiskussion", "a")] = ("point", (hp[0], f.subs(x, hp[0])))
    wp = [s_ for s_ in sp.solve(sp.diff(f, x, 2), x) if sp.diff(f, x, 3).subs(x, s_) != 0]
    R[("ki-ana-kurvendiskussion", "b")] = ("point", (wp[0], f.subs(x, wp[0])))
    R[("ki-ana-integral", "a")] = ("num", sp.integrate(3 * x**2 - 2 * x + 1, (x, 0, 2)))
    R[("ki-ana-flaeche-zwei-graphen", "a")] = ("num", sp.integrate(sp.sign((2 * x - x**2).subs(x, 1)) * (2 * x - x**2), (x, 0, 2)))
    R[("ki-ana-trig-gleichung", "a")] = ("set", list(sp.solveset(2 * sp.sin(x) - 1, x, sp.Interval(0, 2 * sp.pi))))
    f = 3 * sp.sin(sp.pi / 2 * (x - 1)) + 2
    R[("ki-ana-sinus-eigenschaften", "a")] = ("num", sp.periodicity(f, x))
    rng = sp.calculus.util.function_range(f, x, sp.S.Reals)
    R[("ki-ana-sinus-eigenschaften", "b")] = ("set", [rng.inf, rng.sup])
    A3, C3 = sp.symbols("A3 C3")
    f = A3 * x**3 + C3 * x
    s = sp.solve([f.subs(x, 1) - 2, sp.diff(f, x).subs(x, 1)], [A3, C3], dict=True)[0]
    fs_ = f.subs(s)
    assert sp.diff(fs_, x, 2).subs(x, 1) < 0
    R[("ki-ana-steckbrief", "a")] = ("expr", fs_)
    A4, B4 = sp.symbols("A4 B4", real=True)
    f = A4 * sp.exp(B4 * x) + 4  # d = 4 wegen Asymptote (b<0)
    s = sp.solve([f.subs(x, 0) - 1, f.subs(x, sp.log(2)) - sp.Rational(5, 2)], [A4, B4], dict=True)[0]
    assert s[B4] < 0
    R[("ki-ana-exp-aufstellen", "a")] = ("expr", f.subs(s))
    R[("ki-ana-stammfunktion", "a")] = ("antideriv", 4 * x**3 - sp.exp(2 * x) + 1 / x)
    A_u = u * (9 - u**2)
    us = [s_ for s_ in sp.solve(sp.diff(A_u, u), u) if s_ > 0 and s_ < 3]
    assert sp.diff(A_u, u, 2).subs(u, us[0]) < 0
    R[("ki-ana-optimierung-rechteck", "a")] = ("num", A_u.subs(u, us[0]))
    f = x**2 + 1
    R[("ki-ana-aenderungsrate", "a")] = ("num", (f.subs(x, 3) - f.subs(x, 1)) / 2)
    return R


def main(path):
    tasks = json.load(open(path))
    R = compute()
    seen = set()
    for t in tasks:
        for part in t["parts"]:
            key = (t["id"], part["id"])
            chk = part.get("check", {"type": "none"})
            if key not in R:
                ok(*key, False, "KEINE Nachrechnung vorhanden")
                continue
            seen.add(key)
            kind = R[key][0]
            if kind == "sym":
                ok(*key, R[key][1], "symbolischer Nachweis")
                continue
            ref = R[key][1]
            info = R[key][2] if len(R[key]) > 2 else ""
            ct = chk["type"]
            if kind in ("num", "num_abs"):
                v = to_sym(chk["value"])
                ok(*key, ct == "number" and sp.simplify(v - ref) == 0, f"App {v} vs sympy {ref} {info}")
            elif kind in ("expr", "expr_a"):
                v = to_sym(chk["value"])
                ok(*key, ct == "expr" and sp.simplify(v - ref) == 0, f"App {v} vs sympy {ref} {info}")
            elif kind == "set":
                v = sorted(float(to_sym(s_)) for s_ in chk["value"])
                rv = sorted(float(s_) for s_ in ref)
                ok(*key, ct == "set" and len(v) == len(rv) and all(abs(i - j) < 1e-12 for i, j in zip(v, rv)), f"App {v} vs sympy {rv}")
            elif kind == "point":
                v = tuple(to_sym(s_) for s_ in chk["value"])
                ok(*key, ct == "point" and all(sp.simplify(i - j) == 0 for i, j in zip(v, ref)), f"App {v} vs sympy {ref}")
            elif kind == "antideriv":
                v = to_sym(chk["value"])
                ok(*key, ct == "antideriv" and sp.simplify(v - ref) == 0, f"f in App {v} vs {ref}")
            elif kind == "choice":
                ok(*key, ct == "choice" and chk["value"] == ref, f"App {chk['value']} vs {ref}")
        # BE-Summen der Raster prüfen
        for part in t["parts"]:
            s_ = sum(r_["be"] for r_ in part.get("rubric", []))
            ok(t["id"], part["id"] + "-rubric", s_ == part["be"], f"Raster {s_} BE = Teilaufgabe {part['be']} BE")
    for key in R:
        if key not in seen:
            ok(*key, False, "Rechnung ohne Aufgabe")
    bad = [r_ for r_ in results if not r_[2]]
    for tid, part, good, msg in results:
        print(("OK  " if good else "FAIL"), f"{tid}/{part}: {msg}")
    print(f"\n{len(results) - len(bad)}/{len(results)} Prüfungen bestanden")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main(sys.argv[1])
