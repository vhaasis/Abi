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
    R.update(compute_stochastik())
    R.update(compute_linalg())
    R.update(compute_zusatz())
    from verify_teilb import compute_teilb
    R.update(compute_teilb())
    return R


# ---------------------------------------------------------------- Stochastik
def compute_stochastik():
    from itertools import product
    from sympy import Rational as Q, binomial
    from sympy.stats import Binomial, Normal, P, E as Ex
    R = {}
    # IQB 2022 S 2.1: Erwartungswert der Auszahlung in Abhängigkeit von b (0..100), Maximum
    Eb = lambda b_: Q(100 - b_, 100) * b_ + Q(b_, 100) * 10
    best = max(range(0, 101), key=Eb)
    R[("iqb-2022-eA-A-sto-2-1", "a")] = ("num", best, f"E(55)={Eb(55)}, E(54)={Eb(54)}, E(56)={Eb(56)}")
    # IQB 2022 S 2.2: Würfel 1,1,2,2,3,3
    die = [1, 1, 2, 2, 3, 3]
    out3 = list(product(die, repeat=3))
    same = sum(1 for o in out3 if len(set(o)) == 1); diff = sum(1 for o in out3 if len(set(o)) == 3)
    R[("iqb-2022-eA-A-sto-2-2", "a")] = ("sym", Q(same, len(out3)) * 2 == Q(diff, len(out3)))
    cnt = sum(1 for o in product([1, 2, 3], repeat=6) if all(o.count(k) == 2 for k in (1, 2, 3)))
    R[("iqb-2022-eA-A-sto-2-2", "b")] = ("num", 1 - Q(cnt, 3**6), f"Gegenereignis {cnt}/729")
    # IQB 2023 S 1.1
    R[("iqb-2023-eA-A-sto-1-1", "a")] = ("sym", 2 * Q(3, 5) * Q(2, 5) == Q(12, 25))
    A_ = sp.symbols("A_", real=True)
    balls = [2, 2, 2, A_, A_]
    EX = sum(b1 * b2 for b1 in balls for b2 in balls) / 25
    sols = [s_ for s_ in sp.solve(sp.Eq(EX, 4), A_) if s_ < 0]
    R[("iqb-2023-eA-A-sto-1-1", "b")] = ("num", sols[0], f"alle Lösungen {sp.solve(sp.Eq(EX, 4), A_)}")
    # IQB 2023 S 1.3: Simulation über alle n>1: B1 oder B2 einfarbig
    def move(n_):  # Liste (Wkt, B1=(rot,blau), B2=(rot,blau)) nach dem Umlegen einer Kugel aus B2
        return [(Q(2, n_ + 2), (6, 0), (1, n_)), (Q(n_, n_ + 2), (5, 1), (2, n_ - 1))]
    einfarbig = lambda bx: (bx[0] == 0) != (bx[1] == 0)
    p_ein = lambda n_: sum(pr for pr, b1, b2 in move(n_) if einfarbig(b1) or einfarbig(b2))
    ns = [n_ for n_ in range(2, 500) if p_ein(n_) == Q(1, 5)]
    assert len(ns) == 1
    R[("iqb-2023-eA-A-sto-1-3", "a")] = ("num", ns[0], "")
    R[("iqb-2023-eA-A-sto-1-3", "b")] = ("num", sum(pr for pr, b1, b2 in move(6) if b1[0] == b2[1]), "")
    # IQB 2023 S 2.1: Tetraeder 5 Würfe
    o5 = list(product([1, 2, 3, 4], repeat=5))
    R[("iqb-2023-eA-A-sto-2-1", "a")] = ("sym", Q(sum(1 for o in o5 if 1 not in o), len(o5)) == Q(3, 4)**5)
    R[("iqb-2023-eA-A-sto-2-1", "b")] = ("num", Q(sum(1 for o in o5 if set(o) == {1, 2, 3, 4}), len(o5)), "")
    # IQB 2023 S 2.2: Farben durch Würfel, dann 2 von 3 ohne Zurücklegen
    tot_a = 0; tot_b = 0
    for cols in product(["g", "s"], repeat=3):
        pc = sp.prod([Q(1, 3) if c_ == "g" else Q(2, 3) for c_ in cols])
        ns_ = cols.count("s")
        if ns_ >= 2: tot_a += pc
        tot_b += pc * Q(ns_ * (ns_ - 1), 6)
    R[("iqb-2023-eA-A-sto-2-2", "a")] = ("sym", tot_a == Q(20, 27))
    R[("iqb-2023-eA-A-sto-2-2", "b")] = ("num", tot_b, f"= {tot_b}")
    # IQB 2024 S 2.1
    w = sp.symbols("w", positive=True)
    PSC = (Q(1, 3) * 3 / (w + 3)) / (Q(1, 3) * 3 / (w + 3) + Q(1, 3) * Q(4, 16) + Q(1, 3) * Q(1, 4))
    R[("iqb-2024-eA-A-sto-2-1", "a")] = ("num", sp.solve(sp.Eq(PSC, Q(1, 5)), w)[0], "")
    # KI
    R[("ki-sto-vierfelder", "a")] = ("num", Q(6, 10) * Q(1, 4) + Q(4, 10) * Q(1, 10))
    R[("ki-sto-vierfelder", "b")] = ("num", (Q(6, 10) * Q(1, 4)) / (Q(6, 10) * Q(1, 4) + Q(4, 10) * Q(1, 10)))
    R[("ki-sto-kombinatorik", "a")] = ("num", binomial(10, 3))
    R[("ki-sto-kombinatorik", "b")] = ("num", sp.ff(10, 3))
    o2 = list(product(range(1, 7), repeat=2))
    G = lambda o: (20 if o.count(6) == 2 else 5 if o.count(6) == 1 else 0) - 2
    R[("ki-sto-erwartungswert", "a")] = ("num", Q(sum(G(o) for o in o2), 36))
    aa = sp.symbols("aa")
    R[("ki-sto-erwartungswert", "b")] = ("num", sp.solve(aa / 36 + 5 * Q(10, 36) - 2, aa)[0])
    X = Binomial("X", 5, Q(4, 5))
    R[("ki-sto-bernoulli", "a")] = ("num", P(sp.Eq(X, 4)))
    R[("ki-sto-bernoulli", "b")] = ("num", 1 - P(sp.Eq(X, 5)))
    nmin = next(n_ for n_ in range(1, 100) if 1 - Q(5, 6)**n_ > Q(9, 10))
    R[("ki-sto-mindestens", "a")] = ("num", nmin)
    Y = Binomial("Y", 50, Q(3, 10))
    R[("ki-sto-binomial-wtr", "a")] = ("tuple", [Ex(Y), sp.sqrt(sp.stats.variance(Y))])
    R[("ki-sto-binomial-wtr", "b")] = ("tuple", [sp.N(P(Y <= 12)), sp.N(1 - P(Y <= 20))], 0.002)
    Z = Normal("Z", 500, 4)
    R[("ki-sto-normal", "a")] = ("num_tol", sp.N(P((Z >= 492) & (Z <= 508))), 0.002)
    R[("ki-sto-normal", "b")] = ("num_tol", sp.N(P(Z < 495)), 0.002)
    mu = 400 * Q(3, 10); sg = sp.sqrt(400 * Q(3, 10) * Q(7, 10))
    R[("ki-sto-prognose", "a")] = ("set", [mu - 2 * sg, mu + 2 * sg])
    return R


# ---------------------------------------------------------------- Lineare Algebra
def compute_linalg():
    M_ = sp.Matrix
    R = {}
    t_, s_, l_ = sp.symbols("t s l", real=True)
    # IQB 2022 A2 1.1
    n = M_([3, 0, -1]); P0 = M_([7, 3, 3]); dg = M_([3, 0, -1]); dh = M_([1, 2, 3])
    R[("iqb-2022-eA-A-la-a2-1-1", "a")] = ("sym", dg.cross(n) == M_([0, 0, 0]))
    assert n.dot(dh) == 0 and n.dot(P0) != -2  # h parallel zu E, nicht in E
    rr = sp.solve(n.dot(P0 + t_ * dg) + 2, t_)[0]
    F = P0 + rr * dg
    R[("iqb-2022-eA-A-la-a2-1-1", "b")] = ("line", (list(F), list(dh)), f"Lotfußpunkt {list(F)}")
    # IQB 2022 A2 1.2
    Pp = M_([1, 2, 3]); Qp = M_([7, 2, 11]); Mm = (Pp + Qp) / 2; nn = Qp - Pp
    R[("iqb-2022-eA-A-la-a2-1-2", "a")] = ("plane", (list(nn), nn.dot(Mm)))
    Rr = Mm - nn  # |RS| = 2|PQ|, R auf der Seite von P
    assert (Rr - Mm).dot(Pp - Mm) > 0 and (2 * (Rr - Mm)).norm() == 2 * nn.norm()
    R[("iqb-2022-eA-A-la-a2-1-2", "b")] = ("point", list(Rr))
    # IQB 2022 A2 1.3
    A = M_([-5, 5, -3]); B = M_([-1, 1, -1]); Mab = (A + B) / 2
    a1, b1 = sp.symbols("a1 b1")
    sol = sp.solve((B - A).dot(M_([a1, 0, b1])), b1)[0]
    d = M_([1, 0, sol.subs(a1, 1)])
    R[("iqb-2022-eA-A-la-a2-1-3", "a")] = ("line", (list(Mab), list(d)), f"M={list(Mab)}")
    # IQB 2023 A2 1.2
    A = M_([3, 5, 5]); B = M_([1, 1, 1]); dg = M_([1, 2, 2]); dh = M_([1, 0, 0])
    R[("iqb-2023-eA-A-la-a2-1-2", "a")] = ("sym", (A - B).cross(dg) == M_([0, 0, 0]))
    sols = []
    for sgn in (1, -1):
        C = B + sgn * (A - B).norm() * dh / dh.norm(); D = A + (C - B)
        assert (C - B).norm() == (A - B).norm() == (D - C).norm() == (D - A).norm()
        sols.append([list(C), list(D)])
    R[("iqb-2023-eA-A-la-a2-1-2", "b")] = ("points", sols)
    # IQB 2023 A2 2.1
    A = M_([0, 0, 0]); B = M_([3, 5, -4])
    a1, c1 = sp.symbols("a1 c1", real=True)
    cand = sp.solve([(B - A).dot(M_([a1, 0, c1])), a1**2 + c1**2 - (B - A).norm()**2], [a1, c1], dict=True)
    Cs = [[s__[a1], 0, s__[c1]] for s__ in cand]
    R[("iqb-2023-eA-A-la-a2-2-1", "a")] = ("point_alts", Cs)
    # IQB 2024 A2 1.2
    a_ = sp.symbols("a_")
    nE = M_([2 * a_, -4, a_ - 2])
    R[("iqb-2024-eA-A-la-a2-1-2", "a")] = ("num", sp.solve(nE.dot(M_([-1, 0, 1])), a_)[0])
    k_ = sp.symbols("k_")
    belongs = sp.solve([2 * a_ - k_ * 6, -4 - k_ * (-8), a_ - 2 - k_ * 1, 12 - k_ * 24], [a_, k_], dict=True)
    R[("iqb-2024-eA-A-la-a2-1-2", "b")] = ("choice", "gehört nicht zur Schar" if not belongs else "gehört zur Schar")
    # IQB 2025 A2 1.1
    R[("iqb-2025-eA-A-la-a2-1-1", "a")] = ("choice", "Zahl; nicht definiert")
    r_ = sp.symbols("r_", real=True)
    ineq = sp.solve(M_([2, 3, 0]).dot(M_([r_, 4, 2])) <= 0, r_)
    R[("iqb-2025-eA-A-la-a2-1-1", "b")] = ("num", -6 if ineq == (r_ <= -6) else sp.nan, f"Lösung {ineq}")
    # IQB 2025 A2 2.4
    xx, yy, zz, aa = sp.symbols("xx yy zz aa")
    eqs = lambda av: [xx + 2 * yy - av, -yy + 4 * zz - 2, (4 - av**2) * zz - (2 + av)]
    s0 = sp.solve(eqs(0), [xx, yy, zz], dict=True)[0]
    R[("iqb-2025-eA-A-la-a2-2-4", "a")] = ("point", [s0[xx], s0[yy], s0[zz]])
    none_ = [av for av in (2, -2) if sp.solve(eqs(av), [xx, yy, zz], dict=True) == []]
    inf_ = [av for av in (2, -2) if len(sp.linsolve(eqs(av), [xx, yy, zz]).free_symbols) > 0]
    R[("iqb-2025-eA-A-la-a2-2-4", "b")] = ("tuple", [none_[0], inf_[0]])
    # IQB 2023 A1 1.1
    bb = sp.symbols("bb")
    Mx = M_([[2, 0, 1], [0, -1, 2], [0, 2, bb]])
    bsing = sp.solve(Mx.det(), bb)[0]
    assert sp.linsolve((Mx.subs(bb, bsing), M_([0, 0, 1])), [xx, yy, zz]) == sp.EmptySet
    sol = Mx.LUsolve(M_([0, 0, 1])).applyfunc(sp.simplify)
    assert sp.simplify(sol[0] + sp.Rational(1, 2) / (4 + bb)) == 0 and sp.simplify(sol[1] - 2 / (4 + bb)) == 0
    R[("iqb-2023-eA-A-la-a1-1-1", "a")] = ("num", bsing, f"Lösung b≠−4: {list(sol)}")
    # IQB 2022 A1 1.2
    M2 = M_([[1, 3], [1, -1]])
    assert M2 * M2 == 4 * sp.eye(2)
    R[("iqb-2022-eA-A-la-a1-1-2", "a")] = ("num", 4)
    ns_ = (M2 - 2 * sp.eye(2)).nullspace()
    R[("iqb-2022-eA-A-la-a1-1-2", "b")] = ("collinear", list(ns_[0]))
    # IQB 2024 A1 2.1
    a, b_, c_, d_ = sp.symbols("a b_ c_ d_")
    M3 = M_([[1, 0, 0], [0, 0, 1], [0, 1, 0]])
    A3 = M_([[0, a, 2], [b_, 2 * c_, d_], [1, 2 * d_ - b_, c_ - a]])
    s3 = sp.solve(list(M3 * A3 * M3 - A3), [a, b_, c_, d_], dict=True)[0]
    R[("iqb-2024-eA-A-la-a1-2-1", "a")] = ("tuple", [s3[a], s3[b_], s3[c_], s3[d_]])
    # KI
    A = M_([1, 0, 2]); B = M_([3, 2, 3]); C = M_([0, 2, 0])
    R[("ki-la-vektoren", "a")] = ("num", (B - A).norm())
    R[("ki-la-vektoren", "b")] = ("num", sp.acos((B - A).dot(C - A) / ((B - A).norm() * (C - A).norm())) * 180 / sp.pi)
    R[("ki-la-vektoren", "c")] = ("num", (B - A).cross(C - A).norm() / 2)
    P0 = M_([1, 2, -1]); dg = M_([2, -1, 3]); Qp = M_([3, 1, 1])
    R[("ki-la-gerade", "a")] = ("choice", "Q liegt auf g" if sp.solve(list(P0 + t_ * dg - Qp), t_) else "Q liegt nicht auf g")
    ts = sp.solve((P0 + t_ * dg)[2], t_)[0]
    R[("ki-la-gerade", "b")] = ("point", list(P0 + ts * dg))
    g0, gd, h0, hd = M_([1, 0, 2]), M_([1, 1, 0]), M_([3, 4, 0]), M_([0, 1, -1])
    ss = sp.solve(list(g0 + s_ * gd - h0 - t_ * hd), [s_, t_], dict=True)
    lage = "identisch" if False else ("schneiden sich" if ss and gd.cross(hd) != M_([0, 0, 0]) else "parallel" if gd.cross(hd) == M_([0, 0, 0]) else "windschief")
    R[("ki-la-lage-geraden", "a")] = ("choice", lage)
    R[("ki-la-lage-geraden", "b")] = ("point", list(g0 + ss[0][s_] * gd))
    A = M_([1, 0, 0]); B = M_([0, 2, 0]); C = M_([0, 0, 3]); nn = (B - A).cross(C - A)
    R[("ki-la-ebene", "a")] = ("plane", (list(nn), nn.dot(A)))
    g0, gd = M_([1, 1, 1]), M_([1, 2, -1])
    tt = sp.solve(sum(g0 + t_ * gd) - 6, t_)[0]
    R[("ki-la-durchstoss", "a")] = ("point", list(g0 + tt * gd))
    Pp = M_([3, 4, 5]); nn = M_([2, -1, 2])
    R[("ki-la-abstand", "a")] = ("num", sp.Abs(nn.dot(Pp) - 3) / nn.norm())
    tt = sp.solve(nn.dot(Pp + t_ * nn) - 3, t_)[0]
    R[("ki-la-abstand", "b")] = ("point", list(Pp + tt * nn))
    s1 = sp.solve([xx + yy + zz - 6, 2 * xx - yy + zz - 3, xx + 2 * yy - zz - 2], [xx, yy, zz], dict=True)[0]
    R[("ki-la-lgs-gauss", "a")] = ("point", [s1[xx], s1[yy], s1[zz]])
    ls = list(sp.linsolve([xx + 2 * yy - zz - 1, 2 * xx + 4 * yy - 2 * zz - 2, xx + yy + zz - 3], [xx, yy, zz]))[0]
    base = [e.subs(zz, 0) for e in ls]; dirv = [sp.diff(e, zz) for e in ls]
    R[("ki-la-lgs-unendlich", "a")] = ("line", (base, dirv))
    A2 = M_([[1, 2], [0, -1]]); B2 = M_([[3, 1], [2, 4]])
    R[("ki-la-matrix-mult", "a")] = ("tuple", list(A2 * B2))
    R[("ki-la-matrix-mult", "b")] = ("sym", A2 * B2 != B2 * A2)
    R[("ki-la-matrix-invers", "a")] = ("tuple", list(M_([[2, 1], [5, 3]]).inv()))
    return R


# ---------------------------------------------------------------- Zusatzthemen (BPE 19–22)
def compute_zusatz():
    M_ = sp.Matrix
    from sympy import Rational as Q
    from sympy.stats import Binomial, P
    R = {}
    # IQB 2024 A1 1.1
    RE = M_([[5, 4], [12, 10]]); ZE = M_([[2, 1], [1, 1], [2, 2]])
    R[("iqb-2024-eA-A-la-a1-1-1", "a")] = ("tuple", list(RE * M_([2, 2])))
    a, b = sp.symbols("a b")
    Mx = M_([[a, a, a], [2, 2, b]])
    s_ = sp.solve(list(Mx * ZE - RE), [a, b], dict=True)
    assert len(s_) == 1
    R[("iqb-2024-eA-A-la-a1-1-1", "b")] = ("tuple", [s_[0][a], s_[0][b]])
    # IQB 2022 A1 1.1
    M = M_([[Q(1, 2), 0, Q(3, 10)], [30, 0, 0], [0, Q(1, 5), 0]])
    R[("iqb-2022-eA-A-la-a1-1-1", "a")] = ("sym", M[2, 1] == Q(1, 5))
    L = sp.symbols("L")
    R[("iqb-2022-eA-A-la-a1-1-1", "b")] = ("num", sp.solve((M * M_([30, 10, L]))[0] - 30, L)[0])
    Pm = M_([[0, 1, 0], [0, 0, 1], [1, 0, 0]])  # (A,E,L) -> (E,L,A)
    N = Pm * M * Pm.T
    assert N * (Pm * M_([1, 2, 3])) == Pm * (M * M_([1, 2, 3]))
    R[("iqb-2022-eA-A-la-a1-1-1", "c")] = ("tuple", list(N))
    # IQB 2022 A1 2
    M = M_([[Q(2, 5), Q(3, 10)], [Q(3, 5), Q(7, 10)]])
    R[("iqb-2022-eA-A-la-a1-2", "a")] = ("collinear", list((M - sp.eye(2)).nullspace()[0]))
    a_, b_, c_, d_, ux, uy = sp.symbols("a_ b_ c_ d_ ux uy")
    N = M_([[a_, b_], [1 - a_, 1 - b_]])
    R[("iqb-2022-eA-A-la-a1-2", "b")] = ("sym", sp.simplify(sum(N * M_([ux, 5 - ux])) - 5) == 0)
    # IQB 2023 A1 2
    aa, bb, cc = sp.symbols("aa bb cc", positive=True)
    Mi = M_([[0, 1 / bb, 0], [0, 0, 1 / cc], [1 / aa, 0, 0]])
    target = M_([[0, 0, 3 / cc], [1 / (60 * cc), 0, 0], [0, Q(1, 20), 0]])
    sol = sp.solve(list(Mi**2 - target), [aa, bb], dict=True)[0]
    R[("iqb-2023-eA-A-la-a1-2", "a")] = ("num", sol[aa], f"b = {sol[bb]}")
    M3 = (Mi.subs(sol) ** 3).applyfunc(sp.simplify)
    assert M3 == sp.eye(3) / (20 * cc)
    R[("iqb-2023-eA-A-la-a1-2", "b")] = ("num", sp.solve(20 * cc - 1, cc)[0], "M^3 = 20c·E")
    # KI 19
    A_RZ = M_([[2, 1, 0], [1, 3, 2]]); B_ZE = M_([[1, 2], [3, 0], [1, 1]]); C = A_RZ * B_ZE
    R[("ki-z19-verflechtung", "a")] = ("tuple", list(C))
    R[("ki-z19-verflechtung", "b")] = ("tuple", list(C * M_([10, 20])))
    A = M_([[2, 1], [3, 4]])
    R[("ki-z19-matrixgleichung", "a")] = ("tuple", list(A.inv() * M_([40, 85])))
    kv = M_([[2, 3]]) * C + M_([[1, 2, 1]]) * B_ZE + M_([[5, 4]])
    R[("ki-z19-kosten", "a")] = ("tuple", list(kv))
    e = M_([10, 20])
    R[("ki-z19-kosten", "b")] = ("num", (M_([[80, 40]]) * e)[0] - (kv * e)[0] - 300)
    # KI 20
    A = M_([[2, 0], [0, -1]]); c = M_([0, 3])
    R[("ki-z20-abbildung", "a")] = ("point", list(A * M_([1, 2]) + c))
    D = M_([[0, -1], [1, 0]]); c = M_([1, 0]); x = sp.symbols("x", real=True)
    P1 = D * M_([0, 1]) + c; P2 = D * M_([1, 3]) + c
    m = (P2[1] - P1[1]) / (P2[0] - P1[0])
    R[("ki-z20-abbildung", "b")] = ("expr", m * (x - P1[0]) + P1[1])
    z = M_([1, 1]); cz = z - D * z
    R[("ki-z20-verkettung", "a")] = ("tuple", list(D) + list(cz))
    R[("ki-z20-verkettung", "b")] = ("point", list(D * M_([2, 1]) + cz))
    # KI 21
    M = M_([[Q(4, 5), Q(3, 10)], [Q(1, 5), Q(7, 10)]])
    R[("ki-z21-uebergang", "a")] = ("tuple", list(M**2 * M_([100, 100])))
    fv = (M - sp.eye(2)).nullspace()[0]; fv = fv / sum(fv)
    R[("ki-z21-uebergang", "b")] = ("tuple", list(200 * fv))
    G = (M**200).applyfunc(lambda t: sp.nsimplify(sp.N(t, 30), tolerance=1e-12))
    R[("ki-z21-uebergang", "c")] = ("tuple", list(G))
    al = sp.symbols("al", positive=True)
    Lm = M_([[0, 0, al], [Q(1, 2), 0, 0], [0, Q(1, 5), 0]])
    R[("ki-z21-population", "a")] = ("num", sp.solve(list(Lm**3 - sp.eye(3)), al, dict=True)[0][al])
    # KI 22
    x = sp.symbols("x", real=True)
    R[("ki-z22-quotientenregel", "a")] = ("expr", sp.diff((2 * x + 1) / (x**2 + 1), x))
    R[("ki-z22-partielle-integration", "a")] = ("num", sp.integrate(x * sp.exp(x), (x, 0, 1)))
    R[("ki-z22-uneigentlich", "a")] = ("num", sp.integrate(sp.exp(-2 * x), (x, 0, sp.oo)))
    R[("ki-z22-mittelwert-stetig", "a")] = ("num", sp.integrate(x**2, (x, 0, 3)) / 3)
    a, b = sp.symbols("a b")
    sb = sp.solve([1 - (a + b), 2 - a], [a, b])
    R[("ki-z22-mittelwert-stetig", "b")] = ("tuple", [sb[a], sb[b]])
    n = sp.symbols("n", positive=True)
    R[("ki-z22-folgen-reihen", "a")] = ("num", sp.limit((2 * n + 1) / (n + 3), n, sp.oo))
    k = sp.symbols("k", integer=True)
    R[("ki-z22-folgen-reihen", "b")] = ("num", sp.summation(k, (k, 1, 100)))
    R[("ki-z22-folgen-reihen", "c")] = ("num", sp.summation(3 * Q(1, 2)**k, (k, 0, sp.oo)))
    w = sp.expand((2 + 3 * sp.I) * (1 - sp.I))
    R[("ki-z22-komplex", "a")] = ("tuple", [sp.re(w), sp.im(w)])
    yc = sp.Symbol("yc")  # komplex
    rt = [r_ for r_ in sp.solve(yc**2 + yc + 1, yc) if sp.im(r_) > 0][0]
    R[("ki-z22-komplex", "b")] = ("tuple", [sp.re(rt), sp.im(rt)])
    X = Binomial("X", 20, Q(1, 2))
    kk = next(kk for kk in range(0, 21) if P(X >= kk) <= Q(5, 100))
    R[("ki-z22-hypothesentest", "a")] = ("num", kk, f"P(X>={kk})={float(P(X >= kk)):.4f}, P(X>={kk-1})={float(P(X >= kk - 1)):.4f}")
    R[("ki-z22-hypothesentest", "b")] = ("num_tol", sp.N(P(X >= kk)), 0.002)
    Y = Binomial("Y", 20, Q(7, 10))
    R[("ki-z22-hypothesentest", "c")] = ("num_tol", sp.N(P(Y <= kk - 1)), 0.002)
    A = M_([[Q(1, 5), Q(3, 10)], [Q(2, 5), Q(1, 10)]])
    R[("ki-z22-leontief", "a")] = ("tuple", list((sp.eye(2) - A).inv() * M_([60, 30])))
    a, b, c, d = sp.symbols("a b c d")
    s1 = x**3; s2 = a * x**3 + b * x**2 + c * x + d
    sol = sp.solve([(s1 - s2).subs(x, 0), sp.diff(s1 - s2, x).subs(x, 0), sp.diff(s1 - s2, x, 2).subs(x, 0), s2.subs(x, 1) - 2], [a, b, c, d])
    R[("ki-z22-spline", "a")] = ("tuple", [sol[a], sol[b], sol[c], sol[d]])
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
                ok(*key, ct == "point" and len(v) == len(ref) and all(sp.simplify(i - j) == 0 for i, j in zip(v, ref)), f"App {v} vs sympy {tuple(ref)}")
            elif kind == "antideriv":
                v = to_sym(chk["value"])
                ok(*key, ct == "antideriv" and sp.simplify(v - ref) == 0, f"f in App {v} vs {ref}")
            elif kind == "choice":
                ok(*key, ct == "choice" and chk["value"] == ref and ref in chk["options"], f"App {chk['value']} vs {ref}")
            elif kind == "num_tol":
                v = float(to_sym(chk["value"]))
                ok(*key, ct == "number" and abs(v - float(ref)) <= R[key][2], f"App {v} vs sympy {float(ref):.5f}")
            elif kind == "tuple":
                tol = R[key][2] if len(R[key]) > 2 else 1e-12
                v = [float(to_sym(s_)) for s_ in chk["value"]]
                rv = [float(s_) for s_ in ref]
                ok(*key, ct == "tuple" and len(v) == len(rv) == len(chk["names"]) and all(abs(i - j) <= tol for i, j in zip(v, rv)), f"App {v} vs sympy {[round(z, 5) for z in rv]}")
            elif kind in ("point_alts",):
                alts = [[to_sym(s_) for s_ in pt] for pt in chk.get("alts", [chk.get("value")])]
                good = ct == "point" and len(alts) == len(ref) and all(any(all(sp.simplify(i - j) == 0 for i, j in zip(al, rp)) for al in alts) for rp in ref)
                ok(*key, good, f"App {alts} vs sympy {ref}")
            elif kind == "points":
                alts = [[[to_sym(s_) for s_ in pt] for pt in al] for al in chk["alts"]]
                good = ct == "points" and len(alts) == len(ref) and all(any(all(all(sp.simplify(i - j) == 0 for i, j in zip(p1, p2)) for p1, p2 in zip(al, rp)) for al in alts) for rp in ref)
                ok(*key, good, f"App {alts} vs sympy {ref}")
            elif kind == "line":
                P0 = sp.Matrix([to_sym(s_) for s_ in chk["point"]]); d0 = sp.Matrix([to_sym(s_) for s_ in chk["dir"]])
                P1, d1 = sp.Matrix(ref[0]), sp.Matrix(ref[1])
                good = ct == "line" and d0.cross(d1) == sp.zeros(3, 1) and (P0 - P1).cross(d1) == sp.zeros(3, 1)
                ok(*key, good, f"App {list(P0)}+t{list(d0)} vs sympy {ref[0]}+t{ref[1]} {info}")
            elif kind == "plane":
                lhs, rhs = chk["value"].split("=")
                X1, X2, X3 = sp.symbols("X1 X2 X3")
                loc = {"X1": X1, "X2": X2, "X3": X3}
                from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application
                tr = standard_transformations + (implicit_multiplication_application,)
                ex = parse_expr(lhs.replace("x1", " X1").replace("x2", " X2").replace("x3", " X3"), local_dict=loc, transformations=tr) - parse_expr(rhs, transformations=tr)
                vec = sp.Matrix([ex.coeff(X1), ex.coeff(X2), ex.coeff(X3), -ex.subs({X1: 0, X2: 0, X3: 0})])
                rv = sp.Matrix(list(ref[0]) + [ref[1]])
                good = ct == "plane" and vec.T * rv != 0 and sp.Matrix.hstack(vec, rv).rank() == 1
                ok(*key, good, f"App {list(vec)} vs sympy {list(rv)}")
            elif kind == "collinear":
                v = sp.Matrix([to_sym(s_) for s_ in chk["value"]]); rv = sp.Matrix(ref)
                ok(*key, ct == "collinear" and sp.Matrix.hstack(v, rv).rank() == 1, f"App {list(v)} vs sympy {list(rv)}")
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
