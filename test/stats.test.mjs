// The statistics are checked against values computed independently with scipy
// and statsmodels (see test/fixtures/make_reference.py).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as st from '../skills/sellfirst/scripts/lib/stats.mjs';

const ref = JSON.parse(readFileSync(new URL('./fixtures/reference.json', import.meta.url), 'utf8'));
const close = (got, want, tol, label) =>
  assert.ok(Math.abs(got - want) <= tol, `${label}: got ${got}, want ${want}`);

test('lgamma matches scipy', () => {
  for (const c of ref.lgamma) close(st.lgamma(c.x), c.value, 1e-10, `lgamma(${c.x})`);
});

test('betainc matches scipy', () => {
  for (const c of ref.betainc) close(st.betainc(c.x, c.a, c.b), c.value, 1e-10, `betainc(${c.x},${c.a},${c.b})`);
  assert.equal(st.betainc(0, 2, 3), 0);
  assert.equal(st.betainc(1, 2, 3), 1);
  assert.throws(() => st.betainc(0.5, 0, 1), RangeError);
});

test('binomial tails match scipy', () => {
  for (const c of ref.binom) {
    close(st.binomCdf(c.k, c.n, c.p), c.cdf, 1e-10, `cdf(${c.k},${c.n},${c.p})`);
    close(st.binomSf(c.k, c.n, c.p), c.sf_inclusive, 1e-10, `sf(${c.k},${c.n},${c.p})`);
  }
  assert.equal(st.binomCdf(-1, 10, 0.5), 0);
  assert.equal(st.binomCdf(10, 10, 0.5), 1);
  assert.equal(st.binomSf(0, 10, 0.5), 1);
  assert.equal(st.binomSf(11, 10, 0.5), 0);
  assert.equal(st.binomSf(1, 10, 0), 0);
  assert.equal(st.binomCdf(3, 10, 1), 0);
});

test('tails sum to one', () => {
  for (const [k, n, p] of [[3, 20, 0.2], [0, 7, 0.9], [50, 400, 0.11]]) {
    close(st.binomCdf(k, n, p) + st.binomSf(k + 1, n, p), 1, 1e-12, `sum(${k},${n},${p})`);
  }
});

test('normInv matches scipy', () => {
  for (const c of ref.norm_inv) close(st.normInv(c.p), c.value, 2e-8, `normInv(${c.p})`);
  assert.throws(() => st.normInv(0), RangeError);
  assert.throws(() => st.normInv(1), RangeError);
});

test('wilson interval matches statsmodels', () => {
  for (const c of ref.wilson) {
    const w = st.wilson(c.x, c.n, c.conf);
    close(w.lo, c.lo, 2e-8, `wilson lo ${c.x}/${c.n}`);
    close(w.hi, c.hi, 2e-8, `wilson hi ${c.x}/${c.n}`);
  }
  assert.deepEqual(st.wilson(0, 0), { lo: 0, hi: 1 });
});

test('posterior probabilities match scipy', () => {
  for (const c of ref.posterior) {
    const p = st.posterior(c.x, c.n);
    close(p.probAtLeast(c.t), c.at_least, 1e-10, `P(rate >= ${c.t} | ${c.x}/${c.n})`);
    close(p.probAtMost(c.t), c.at_most, 1e-10, `P(rate <= ${c.t} | ${c.x}/${c.n})`);
  }
});

test('planSample finds the same sample as an independent search', () => {
  for (const c of ref.plan) {
    const r = st.planSample(c.kill, c.pass, c.alpha);
    assert.equal(r.n, c.n, `n for ${c.kill}/${c.pass}`);
    close(r.falsePass, c.false_pass, 1e-10, 'falsePass');
    close(r.falseKill, c.false_kill, 1e-10, 'falseKill');
    assert.ok(r.falsePass <= c.alpha && r.falseKill <= c.alpha);
  }
});

test('planSample rejects lines it cannot plan for', () => {
  assert.throws(() => st.planSample(0.1, 0.1), RangeError);
  assert.throws(() => st.planSample(0.2, 0.1), RangeError);
  assert.throws(() => st.planSample(0.1, 0.2, 0.7), RangeError);
});

test('needForPass and maxForKill survive floating point', () => {
  assert.equal(st.needForPass(0.09, 100), 9); // 0.09 * 100 is 9.000000000000002 in binary
  assert.equal(st.needForPass(0.148, 80), 12);
  assert.equal(st.maxForKill(0.07, 100), 7); // 0.07 * 100 is 7.000000000000001
  assert.equal(st.maxForKill(0.0237, 141), 3);
  assert.equal(st.needForPass(0, 50), 0);
});

test('probBBeatsA matches scipy quadrature', () => {
  for (const c of ref.b_beats_a) {
    close(st.probBBeatsA(c.xa, c.na, c.xb, c.nb), c.value, 1e-4, `B beats A for ${c.xa}/${c.na} against ${c.xb}/${c.nb}`);
  }
});

test('probBBeatsA behaves', () => {
  close(st.probBBeatsA(50, 1000, 50, 1000), 0.5, 1e-6, 'identical arms');
  const p = st.probBBeatsA(12, 200, 21, 205);
  assert.ok(p > 0.93 && p < 0.95, `expected about 0.941, got ${p}`);
  close(st.probBBeatsA(12, 200, 21, 205) + st.probBBeatsA(21, 205, 12, 200), 1, 2e-4, 'symmetry');
  assert.ok(st.probBBeatsA(0, 100, 3, 100) > 0.95);
  assert.ok(st.probBBeatsA(5, 50, 25, 50) > 0.9999);
});

test('betaincInv inverts betainc', () => {
  for (const [u, a, b] of [[0.1, 2.5, 30], [0.5, 0.5, 100.5], [0.99, 40, 3]]) {
    close(st.betainc(st.betaincInv(u, a, b), a, b), u, 1e-9, `inverse at ${u}`);
  }
});

test('the by-hand sample rule in references/without-node.md never undershoots the planner', () => {
  // rule: 2.7 x max(K(1-K), P(1-P)) / (P-K)^2, round up, add a quarter, add 3
  let checked = 0;
  for (let K = 0.005; K <= 0.7; K += K < 0.1 ? 0.01 : 0.04) {
    for (let P = K * 1.2; P <= 0.95; P += Math.max(0.01, K * 0.3)) {
      if (P - K < 0.004) continue;
      const exact = st.planSample(K, P, 0.05);
      if (!exact || !Number.isFinite(exact.n) || exact.n > 4000) continue;
      const rough = Math.ceil((2.7 * Math.max(K * (1 - K), P * (1 - P))) / (P - K) ** 2);
      const hand = Math.ceil(rough * 1.25) + 3;
      assert.ok(hand >= exact.n, `kill ${K.toFixed(3)}, pass ${P.toFixed(3)}: by hand ${hand}, exact ${exact.n}`);
      checked++;
    }
  }
  assert.ok(checked > 300, `only ${checked} pairs checked`);
});
