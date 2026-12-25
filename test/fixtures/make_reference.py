#!/usr/bin/env python3
"""Regenerates reference.json, the independent values the statistics tests check against.

Needs scipy and statsmodels:  python3 test/fixtures/make_reference.py
"""
import json
import math
from pathlib import Path

from scipy import integrate, special, stats
from statsmodels.stats.proportion import proportion_confint

ref = {"betainc": [], "binom": [], "norm_inv": [], "wilson": [], "posterior": [], "plan": [], "lgamma": [],
       "b_beats_a": []}

for x, a, b in [(0.3, 2, 5), (0.04, 5.5, 120.5), (0.5, 0.5, 0.5), (0.999, 300, 2), (0.0001, 0.5, 412.5),
                (0.08, 27.5, 133.5), (0.02, 9.5, 403.5), (0.5, 5000, 5000), (0.1, 1, 1)]:
    ref["betainc"].append({"x": x, "a": a, "b": b, "value": float(special.betainc(a, b, x))})

for k, n, p in [(5, 125, 0.08), (0, 10, 0.3), (10, 125, 0.04), (3, 8, 0.6), (200, 10000, 0.02),
                (999, 1000, 0.999), (0, 50, 0.001), (8, 84, 0.04), (3, 84, 0.09)]:
    ref["binom"].append({"k": k, "n": n, "p": p,
                         "cdf": float(stats.binom.cdf(k, n, p)),
                         "sf_inclusive": float(stats.binom.sf(k - 1, n, p))})

for p in [0.001, 0.025, 0.05, 0.5, 0.9, 0.95, 0.975, 0.9999]:
    ref["norm_inv"].append({"p": p, "value": float(stats.norm.ppf(p))})

for x, n, conf in [(9, 412, 0.9), (0, 50, 0.9), (27, 160, 0.9), (50, 50, 0.95), (1, 3, 0.9), (3, 141, 0.9)]:
    lo, hi = proportion_confint(x, n, alpha=1 - conf, method="wilson")
    ref["wilson"].append({"x": x, "n": n, "conf": conf, "lo": float(lo), "hi": float(hi)})

for x, n, t in [(9, 412, 0.09), (27, 160, 0.148), (0, 40, 0.05), (8, 380, 0.024), (14, 80, 0.148)]:
    d = stats.beta(x + 0.5, n - x + 0.5)
    ref["posterior"].append({"x": x, "n": n, "t": t, "at_least": float(d.sf(t)), "at_most": float(d.cdf(t))})


def errors(kill, pas, n):
    need = math.ceil(pas * n - 1e-9)
    most = math.floor(kill * n + 1e-9)
    return float(stats.binom.sf(need - 1, n, kill)), float(stats.binom.cdf(most, n, pas))


for kill, pas, alpha in [(0.04, 0.09, 0.05), (0.02, 0.05, 0.05), (0.074, 0.148, 0.05), (0.3, 0.6, 0.05),
                         (0.0237, 0.0592, 0.05), (0.05, 0.10, 0.10), (0.004, 0.006, 0.05)]:
    def good(m):
        fp, fk = errors(kill, pas, m)
        return fp <= alpha and fk <= alpha
    n = 2
    while not all(good(n + j) for j in range(26)):
        n += 1
    fp, fk = errors(kill, pas, n)
    ref["plan"].append({"kill": kill, "pass": pas, "alpha": alpha, "n": n, "false_pass": fp, "false_kill": fk})

for v in [0.5, 1, 4.5, 123.4]:
    ref["lgamma"].append({"x": v, "value": float(special.gammaln(v))})

# Chance that variant B's true rate is above variant A's, by adaptive quadrature over B's quantiles.
for xa, na, xb, nb in [(12, 200, 21, 205), (50, 1000, 50, 1000), (0, 100, 3, 100), (5, 50, 25, 50),
                       (3, 141, 14, 80), (2, 60, 3, 141), (0, 40, 0, 40), (1, 20, 0, 20), (30, 200, 5, 200)]:
    a = stats.beta(xa + 0.5, na - xa + 0.5)
    b = stats.beta(xb + 0.5, nb - xb + 0.5)
    value, err = integrate.quad(lambda u: a.cdf(b.ppf(u)), 0, 1, epsabs=1e-12, epsrel=1e-12, limit=400)
    ref["b_beats_a"].append({"xa": xa, "na": na, "xb": xb, "nb": nb, "value": float(value)})

out = Path(__file__).with_name("reference.json")
out.write_text(json.dumps(ref, indent=1) + "\n")
print("wrote", out)
