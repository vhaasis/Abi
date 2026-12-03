"""Nachrechnung der Teil-B-Aufgaben (WTR). Wird von verify_tasks.py importiert.

Rückgabe wie dort: {(task_id, part_id): (art, referenz[, toleranz/info])}.
"""
import math
import sympy as sp
from mpmath import ncdf, erfinv, sqrt as msqrt

Q = sp.Rational


def bcdf(kk, n, p):
    """P(X <= kk) für X ~ B(n, p), exakt mit ganzzahligen Binomialkoeffizienten."""
    if kk < 0:
        return 0.0
    return float(sum(math.comb(n, i) * p**i * (1 - p) ** (n - i) for i in range(0, min(kk, n) + 1)))


def nppf(q):
    return float(msqrt(2) * erfinv(2 * q - 1))


def compute_teilb_stochastik():
    R = {}
    T = "iqb-2022-eA-B-sto-2"
    # Vierfeldertafel: S 20 %, L 25 %, M 55 %; angerufen 47 %, halbe M; S und nicht angerufen 11 %
    S, L = 20, 25; M = 100 - S - L
    M_an = Q(M, 2); S_nicht = 11; S_an = S - S_nicht; L_an = 47 - S_an - M_an
    tab = [S_an, M_an, L_an, S_nicht, M - M_an, L - L_an]
    assert sum(tab) == 100
    R[(T, "1a")] = ("tuple", tab)
    R[(T, "1b")] = ("num_tol", Q(100 * S_nicht, 100 - 47), 0.6)
    R[(T, "1c")] = ("num_tol", L_an + S_nicht + (M - M_an), 0.01)
    # 1d: Term = P(470 <= Y <= 490) für Y ~ B(600; 0,8) (Kunden mit M oder L)
    R[(T, "1d")] = ("sym", abs(bcdf(490, 600, 0.8) - bcdf(469, 600, 0.8) - sum(math.comb(600, i) * 0.8**i * 0.2 ** (600 - i) for i in range(470, 491))) < 1e-12)
    kk = max(k for k in range(1, 601) if bcdf(k - 1, 600, 0.2) < 0.25)
    R[(T, "1e")] = ("num", kk)
    R[(T, "2")] = ("num", 3 * math.comb(6, 2) * 2)
    # brute force zur Kontrolle der Kombinatorik
    from itertools import product
    cnt = sum(1 for w in product("159", repeat=6) if set(w) == set("159") and max(w.count(c) for c in "159") == 4)
    assert cnt == 90
    pmax = float(ncdf(1 / 1.25) - ncdf(-1 / 1.25))
    R[(T, "3a")] = ("choice", "nein, es gibt kein solches Intervall" if pmax < 0.6 else "ja, es gibt ein solches Intervall")
    mu = 3 + 1.25 * nppf(0.85)
    R[(T, "3b")] = ("num_tol", 100 * (1 - float(ncdf((5 - mu) / 1.25))), 1.0)

    T = "iqb-2023-eA-B-sto-1"
    R[(T, "1")] = ("tuple", [100 * math.comb(20, 7) / 2**20, 100 * (bcdf(12, 20, 0.5) - bcdf(7, 20, 0.5))], 0.6)
    om = [(i, j) for i in range(10) for j in range(10)]
    C = {w for w in om if sum(w) < 4}; D = {w for w in om if w[0] * w[1] in (2, 3)}
    indep = Q(len(C & D), 100) == Q(len(C), 100) * Q(len(D), 100)
    R[(T, "2")] = ("choice", "stochastisch unabhängig" if indep else "stochastisch abhängig")
    R[(T, "3a")] = ("num_tol", 100 * 0.9**4, 0.6)
    E = sum(Q(60 + i, 10) for i in range(1, 10))
    R[(T, "3b")] = ("num", E, f"E = {E} < 60 ⇒ beenden")
    n = sp.symbols("n", positive=True)
    sol = sp.solve(sp.Eq(5 * n * Q(9, 10) ** n, 5 * (n + 1) * Q(9, 10) ** (n + 1)), n)
    R[(T, "3c")] = ("choice", "Die Aussage ist richtig." if sol == [9] else "Die Aussage ist falsch.")
    R[(T, "4a")] = ("sym", Q(12, 80) > Q(1, 10))
    nmin = min(m for m in range(20, 1000, 20) if 0.05 > 1.96 * math.sqrt(0.09 / m))
    R[(T, "4b")] = ("num", nmin)

    T = "iqb-2024-eA-B-sto-1"
    R[(T, "1a")] = ("sym", Q(7, 10) + Q(3, 10) == 1)
    R[(T, "1b")] = ("num_tol", 100 * Q(56, 71), 0.6)
    R[(T, "1c")] = ("num", min(m for m in range(6, 200) if 1 - bcdf(5, m, 0.3) >= 0.99))
    R[(T, "2a")] = ("sym", True)  # Begründungsaufgabe
    lower = min(k for k in range(0, 201) if 1 - bcdf(k - 1, 200, 0.6) <= 0.05)
    assert lower == 132
    R[(T, "2b")] = ("num_tol", 1 - bcdf(130, 200, 0.6), 0.002)
    R[(T, "2c")] = ("num_tol", 100 * bcdf(131, 200, 0.61), 0.6)
    R[(T, "3a")] = ("num_tol", 26**8 / 80**8, 0.000005)
    assert 26**8 / 80**8 < 0.001
    R[(T, "3b")] = ("num", math.comb(8, 2) * 74 * 73)
    return R


def compute_teilb_analysis():
    R = {}
    x = sp.Symbol("x", real=True)
    k = sp.Symbol("k")  # wie in to_sym (ohne Annahmen)
    a, b = sp.symbols("a b", positive=True)

    T = "iqb-2024-eA-B-ana-2"
    fab = a * x**3 - b * x
    R[(T, "1a")] = ("sym", sp.simplify(fab.subs(x, -x) + fab) == 0)
    xt = sp.sqrt(b / (3 * a))
    d1, d2 = sp.diff(fab, x), sp.diff(fab, x, 2)
    R[(T, "1b")] = ("sym", sp.simplify(d1.subs(x, xt)) == 0 and sp.simplify(d2.subs(x, xt)).is_positive and sp.simplify(d2.subs(x, -xt)).is_negative)
    A_, B_ = sp.symbols("A_ B_")
    g = A_ * x**3 - B_ * x
    sol = sp.solve([g.subs(x, 3), sp.integrate(g, (x, 0, 3)) + Q(81, 2)], [A_, B_], dict=True)
    assert len(sol) == 1
    # Flächenstück liegt im 4. Quadranten: g < 0 auf (0, 3)
    assert g.subs(sol[0]).subs(x, 1) < 0
    R[(T, "1c")] = ("tuple", [sol[0][A_], sol[0][B_]])
    f = x**3 - 4 * x
    t = sp.diff(f, x).subs(x, 2) * (x - 2)
    gx = -x - 2
    xs = sp.solve(sp.Eq(t, gx), x)[0]
    ys = gx.subs(x, xs)
    base = 2 - sp.solve(gx, x)[0]
    R[(T, "1d")] = ("num", sp.Rational(1, 2) * base * abs(ys), f"S({xs}|{ys})")
    h = 4 * x**3 - 4 * x
    R[(T, "1e")] = ("sym", sp.simplify(h.subs(x, x / 2) - f / 2) == 0)
    R[(T, "2a")] = ("num_tol", Q(4364 - 1701) / Q(3, 2), 1)
    u = 100 * x**3 - 900 * x**2 + 2300 * x
    v = 20 * x**2 - 520 * x + 2880
    R[(T, "2b")] = ("num", u.subs(x, 2))
    R[(T, "2c")] = ("sym", sp.expand(v - 20 * (x - 18) * (x - 8)) == 0 and v.subs(x, 8.1) < 0 and v.subs(x, 7.9) > 0)
    model = sp.integrate(v, (x, 3, 8)); real = 7572 - 4364
    R[(T, "2d")] = ("num_tol", float(100 * (model - real) / real), 0.1)

    T = "iqb-2024-eA-B-ana-3"
    f = 3 * (x + 10) * sp.exp(-x / 10)
    assert sp.simplify(sp.diff(f, x) - (-Q(3, 10) * x * sp.exp(-x / 10))) == 0
    assert sp.simplify(sp.diff(f, x, 2) - Q(3, 100) * (x - 10) * sp.exp(-x / 10)) == 0
    R[(T, "1a")] = ("num_tol", float(10 * (f.subs(x, 0) - f.subs(x, 44))), 2)
    sec = float((f.subs(x, 44) - f.subs(x, 0)) / 44)
    R[(T, "1b")] = ("choice", "Kriterium I ist erfüllt." if abs(sec) <= 1 else "Kriterium I ist nicht erfüllt.")
    # steilste Stelle auf [0, 44]: Minimum von f' (f'' = 0 bei 10; Ränder prüfen)
    fp = sp.diff(f, x)
    cand = [0, 10, 44]
    steep = max(abs(float(fp.subs(x, c))) for c in cand)
    ang = math.degrees(math.atan(steep))
    assert ang < 60
    R[(T, "1c")] = ("num_tol", ang, 0.6)
    P = (40, f.subs(x, 40)); m = -1 / fp.subs(x, 40)
    x1 = sp.solve(m * (x - 40) + P[1], x)[0]
    length = sp.sqrt(P[1] ** 2 + (40 - x1) ** 2)
    R[(T, "1d")] = ("num_tol", float(10 * length), 1)
    fk = k * (x + 10) * sp.exp(-x / 10)
    R[(T, "2a")] = ("sym", sp.solve(sp.Eq((x + 10), 0), x) == [-10] and sp.limit((x + 10) * sp.exp(-x / 10), x, -sp.oo) == -sp.oo)
    dk = sp.simplify(sp.diff(fk, x))
    assert sp.simplify(dk - (-k * x * sp.exp(-x / 10) / 10)) == 0
    R[(T, "2b")] = ("expr", fk.subs(x, 0))
    R[(T, "2c")] = ("num", sp.simplify(fk.subs(x, 0).subs(k, k + 1) - fk.subs(x, 0)))
    R[(T, "2d")] = ("choice", "Die Aussage ist wahr." if sp.simplify(-fk - fk.subs(k, -k)) == 0 else "Die Aussage ist falsch.")
    Fk = -10 * k * (x + 20) * sp.exp(-x / 10)
    assert sp.simplify(sp.diff(Fk, x) - fk) == 0
    half = sp.simplify((Fk.subs(x, 0) - Fk.subs(x, -10)) / 2)
    bk = sp.solve(sp.Eq(Q(1, 2) * 10 * sp.Symbol("bk"), half), sp.Symbol("bk"))[0]
    R[(T, "2e")] = ("expr", bk / 10 * x + bk)
    uu = sp.Symbol("uu")
    pk = Q(1, 2) * (uu + 10) * fk.subs(x, uu)
    crit = [c for c in sp.solve(sp.diff(pk, uu), uu) if c > -10]  # u > -10
    ok_ = crit == [10] and sp.simplify(sp.diff(pk, uu, 2).subs(uu, 10) / k).is_negative and abs(float(pk.subs(uu, 10) / k) - 73.6) < 0.05
    R[(T, "2f")] = ("sym", ok_)
    return R


def compute_teilb_linalg():
    R = {}
    V = sp.Matrix
    k, lam = sp.symbols("k lam", real=True)

    T = "iqb-2025-eA-B-la-a2"
    A, B, C, D, S = V([0, 0, 0]), V([2, 2, 0]), V([0, 6, 0]), V([-2, 2, 0]), V([0, 0, 6])
    edges = [B - A, C - B, D - C, A - D, S - A, S - B, S - C, S - D]
    shortest = min(e.norm() for e in edges)
    base = (C - A).norm() * (D - B).norm() / 2  # Drachenviereck: Diagonalen senkrecht
    assert (C - A).dot(D - B) == 0
    R[(T, "a")] = ("tuple", [shortest, base * 6 / 3], 0.01)
    n1, n2 = V([-1, 2, 0]), V([-1, -1, 3])
    R[(T, "b")] = ("sym", (C - B).cross(n1) == V([0, 0, 0]) and (S - B).cross(n2) == V([0, 0, 0]))
    nE = V([2, 1, 1])
    assert all(nE.dot(P) == 6 for P in (B, C, S))
    R[(T, "c")] = ("num_tol", float(sp.deg(sp.acos(abs(nE.dot(V([0, 0, 1]))) / nE.norm()))), 0.1)
    nF = lambda kk: V([0, kk, kk - 2])
    R[(T, "d")] = ("plane", (list(nF(2)), 4))
    sol = sp.solve(list(nF(k) - lam * (C - S)), [k, lam], dict=True)
    assert len(sol) == 1
    # Kontrolle numerisch: Fläche BDQ_k minimal bei diesem k
    s_ = sp.Symbol("s_")
    def area(kk):
        Qk = S + s_ * (C - S)
        ss = sp.solve(nF(kk).dot(Qk) - 2 * kk, s_)[0]
        Qk = Qk.subs(s_, ss)
        return float(((B - Qk).cross(D - Qk)).norm() / 2)
    kmin = sol[0][k]
    assert all(area(kmin) <= area(kk) for kk in (0.5, 0.9, 1.1, 2))
    R[(T, "e")] = ("num", kmin)

    T = "iqb-2024-eA-B-la-a2-1"
    A, B, C, D, S, O = V([-3, -3, 0]), V([3, -3, 0]), V([3, 3, 0]), V([-3, 3, 0]), V([0, 0, 4]), V([0, 0, 0])
    side = ((C - S).cross(D - S)).norm() / 2
    R[(T, "a")] = ("num", 36 + 4 * side)
    # Symmetrieebenen: Spiegelung muss die Eckenmenge auf sich abbilden
    def refl(P, n, d):
        return P - 2 * (n.dot(P) - d) / n.dot(n) * n
    verts = {tuple(P) for P in (A, B, C, D, S)}
    planes = {"(1) x − z = 0": (V([1, 0, -1]), 0), "(2) x + y + z = 4": (V([1, 1, 1]), 4), "(3) x + y = 0": (V([1, 1, 0]), 0)}
    sym = [name for name, (n, d) in planes.items() if {tuple(refl(V(P), n, d)) for P in verts} == verts]
    assert len(sym) == 1
    R[(T, "b")] = ("choice", sym[0])
    nE = (D - C).cross(S - C)
    R[(T, "c")] = ("plane", (list(nE), nE.dot(C)))
    p, t = sp.symbols("p t", positive=True)
    Qp = V([0, 4 * t, p + 3 * t])
    solp = sp.solve([V([0, 4, 3]).dot(Qp) - 12, (Qp - V([0, 0, p])).norm() - p], [p, t], dict=True)
    pv = solp[0][p]
    # Abstand von P zu allen vier Seitenflächen = p
    Pp = V([0, 0, pv])
    faces = [(A, B), (B, C), (C, D), (D, A)]
    dists = [abs(((Y - X).cross(S - X)).dot(Pp - X)) / ((Y - X).cross(S - X)).norm() for X, Y in faces]
    R[(T, "d")] = ("sym", all(sp.simplify(dd - pv) == 0 for dd in dists) and pv == Q(3, 2))
    nk = V([4 * k, 4 * sp.sqrt(1 - k**2), 3])
    R[(T, "e")] = ("sym", sp.simplify(nk.dot(S) - 12) == 0)
    sin_a = sp.simplify(abs(nk.dot(V([0, 0, 1]))) / sp.sqrt(sp.expand(nk.dot(nk)).subs(sp.sqrt(1 - k**2)**2, 1 - k**2)))
    assert sin_a == Q(3, 5)
    R[(T, "f")] = ("num_tol", float(sp.deg(sp.asin(sin_a))), 0.1)
    # R_k: Lotfußpunkt von O auf g_k (z = 0): Abstand 12/|(4k, 4√(1−k²))| = 3
    Rk = lambda kk: V([4 * kk, 4 * sp.sqrt(1 - kk**2), 0]) * 12 / 16
    R[(T, "g")] = ("sym", Rk(-1) == (A + D) / 2 and Rk(1) == (B + C) / 2)
    assert all(sp.simplify(Rk(Q(j, 4)).norm()) == 3 for j in range(-4, 5))  # k ∈ [−1; 1]
    r_ = 3
    R[(T, "h")] = ("num", Q(1, 2) * Q(1, 3) * sp.pi * r_**2 * S.norm())

    T = "iqb-2022-eA-B-la-a1"
    A, B, C, D = V([0, 0, 0]), V([-3, 4, 35]), V([0, 0, 40]), V([3, -4, 35])
    R[(T, "1a")] = ("sym", (B - C).dot(D - C) == 0)
    E = D + (B - C)
    # E liegt auf der längeren Diagonale AC, BCDE ist ein Quadrat
    assert E.cross(C - A) == V([0, 0, 0]) and (B - C).norm() == (D - C).norm() and (E - B).dot(C - B) == 0
    R[(T, "1b")] = ("point", list(E))
    Sk = V([8, 6, k])
    assert sp.simplify((Sk - B).dot(Sk - B) - (Sk - D).dot(Sk - D)) == 0  # BDS_k immer gleichschenklig
    ks = sp.solve((Sk - B).dot(Sk - B) - (Sk - C).dot(Sk - C), k)
    assert len(ks) == 1
    R[(T, "1c")] = ("num", ks[0])
    N = sp.Matrix([[Q(4, 10), Q(2, 10), Q(2, 10)], [Q(3, 10), Q(2, 10), Q(5, 10)], [Q(3, 10), Q(6, 10), Q(3, 10)]])
    R[(T, "2a")] = ("sym", all(sum(N[:, j]) == 1 for j in range(3)))
    r, g = sp.symbols("r g")
    sol = sp.solve(list(N * V([r, g, 1000]) - V([1500, 1500, 1500])), [r, g], dict=True)
    assert len(sol) == 1 and sol[0][r] / sol[0][g] == 6
    R[(T, "2b")] = ("tuple", [sol[0][r], sol[0][g]])
    a = sp.Symbol("a", nonnegative=True)
    F = sp.Matrix([[a, a, 0], [a, a, 0], [1 - 2 * a, 1 - 2 * a, 1]])
    for kk in (1, 2, 3, 5):
        q = (2 * a) ** kk
        assert sp.simplify(F**kk - sp.Matrix([[q / 2, q / 2, 0], [q / 2, q / 2, 0], [1 - q, 1 - q, 1]])) == sp.zeros(3, 3)
    bounded = [av for av in (0, Q(1, 4), Q(1, 2), Q(3, 4), 1) if (2 * av) ** 60 <= 1]  # (2a)^k beschränkt
    R[(T, "2c")] = ("choice", "0 ≤ a ≤ 1/2" if bounded == [0, Q(1, 4), Q(1, 2)] else "?")
    F0, Fh = F.subs(a, 0), F.subs(a, Q(1, 2))
    R[(T, "2d")] = ("sym", F0 * V([1, 2, 3]) == V([0, 0, 6]) and Fh * V([1, 0, 0]) == V([Q(1, 2), Q(1, 2), 0]))
    return R


def compute_teilb():
    R = {}
    R.update(compute_teilb_analysis())
    R.update(compute_teilb_linalg())
    R.update(compute_teilb_stochastik())
    return R
