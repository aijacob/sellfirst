import { test } from 'node:test';
import assert from 'node:assert/strict';
import { thresholds, parseRate, EconError } from '../skills/sellfirst/scripts/lib/econ.mjs';

const near = (got, want, tol = 1e-9) => assert.ok(Math.abs(got - want) <= tol, `got ${got}, want ${want}`);

test('parseRate accepts fractions and percentages', () => {
  assert.equal(parseRate('8%'), 0.08);
  assert.equal(parseRate('0.08'), 0.08);
  assert.equal(parseRate(0.5), 0.5);
  assert.equal(parseRate(undefined), undefined);
  assert.throws(() => parseRate('8'), EconError); // 8 on its own is ambiguous, so it is refused
  assert.throws(() => parseRate('abc'), EconError);
  assert.throws(() => parseRate('120%'), EconError);
});

test('cost route: subscription', () => {
  const r = thresholds({ price: 149, margin: '85%', months: 14, costPerTrial: 2.8, downstreamBase: '8%', downstreamBest: '20%' });
  near(r.ltv, 149 * 0.85 * 14);
  near(r.maxCac, (149 * 0.85 * 14) / 3);
  near(r.endToEnd, 2.8 / r.maxCac);
  near(r.pass, r.endToEnd / 0.08);
  near(r.kill, r.endToEnd / 0.2);
  assert.equal(r.verdict, 'testable');
  assert.equal(r.bindingRoute, 'cost');
  assert.equal(r.blocker, null);
});

test('cost route: churn instead of months, payback instead of ratio', () => {
  const a = thresholds({ price: 50, margin: 0.8, churn: '5%', costPerTrial: 1, downstreamBase: 0.1, downstreamBest: 0.2 });
  near(a.lifetimeMonths, 20);
  near(a.ltv, 50 * 0.8 * 20);
  const b = thresholds({ price: 50, margin: 0.8, months: 20, payback: 6, costPerTrial: 1, downstreamBase: 0.1, downstreamBest: 0.2 });
  near(b.maxCac, 50 * 0.8 * 6);
});

test('cost route: yearly and one-time billing', () => {
  const yearly = thresholds({ price: 600, billing: 'yearly', margin: 0.8, months: 24, costPerTrial: 2, downstreamBase: 0.1, downstreamBest: 0.2 });
  near(yearly.ltv, 50 * 0.8 * 24);
  const once = thresholds({ price: 90, billing: 'once', margin: 0.5, costPerTrial: 0.5, downstreamBase: 0.1, downstreamBest: 0.2 });
  near(once.ltv, 45);
  near(once.maxCac, 15);
});

test('audience route', () => {
  const r = thresholds({ audience: 1800, goal: 40, downstreamBase: '15%', downstreamBest: '30%' });
  near(r.endToEnd, 40 / 1800);
  near(r.pass, 40 / 1800 / 0.15);
  near(r.kill, 40 / 1800 / 0.3);
  assert.equal(r.bindingRoute, 'audience');
  assert.equal(r.ltv, undefined);
});

test('both routes: the stricter one binds', () => {
  const r = thresholds({ price: 149, margin: 0.85, months: 14, costPerTrial: 2.8, audience: 1800, goal: 40, downstreamBase: 0.1, downstreamBest: 0.2 });
  assert.equal(r.routes.length, 2);
  assert.equal(r.bindingRoute, 'audience');
  near(r.endToEnd, 40 / 1800);
});

test('numbers that cannot work are called out before any test', () => {
  const lucky = thresholds({ price: 6, margin: '70%', months: 4, costPerTrial: 0.9, downstreamBase: '15%', downstreamBest: '35%' });
  assert.equal(lucky.verdict, 'best-case-only');
  assert.ok(lucky.rawPass > 1);
  assert.equal(lucky.pass, 1);
  assert.match(lucky.blocker, /base case/);
  const dead = thresholds({ price: 2, margin: 0.5, months: 2, costPerTrial: 1, downstreamBase: 0.2, downstreamBest: 0.5 });
  assert.equal(dead.verdict, 'impossible');
  assert.match(dead.blocker, /Dead on the numbers/);
});

test('reverse funnel for a revenue target', () => {
  const r = thresholds({ price: 100, margin: 0.8, months: 10, costPerTrial: 2, downstreamBase: 0.1, downstreamBest: 0.2, targetMrr: 10000 });
  assert.equal(r.reverse.customers, 100);
  near(r.reverse.replacementsPerMonth, 10);
  near(r.reverse.trialsToReach, 100 / r.endToEnd);
  near(r.reverse.spendToReach, (100 / r.endToEnd) * 2);
});

test('missing or contradictory inputs are refused with a reason', () => {
  assert.throws(() => thresholds({ price: 10, margin: 0.8, months: 5, costPerTrial: 1 }), /downstream-base and downstream-best/);
  assert.throws(() => thresholds({ downstreamBase: 0.1, downstreamBest: 0.2 }), /nothing to derive/);
  assert.throws(() => thresholds({ price: 10, months: 5, costPerTrial: 1, downstreamBase: 0.1, downstreamBest: 0.2 }), /margin is required/);
  assert.throws(() => thresholds({ price: 10, margin: 0.8, costPerTrial: 1, downstreamBase: 0.1, downstreamBest: 0.2 }), /months .* or churn/);
  assert.throws(() => thresholds({ audience: 100, downstreamBase: 0.1, downstreamBest: 0.2 }), /both audience and goal/);
  assert.throws(() => thresholds({ audience: 100, goal: 5, downstreamBase: 0.3, downstreamBest: 0.2 }), /at least downstream-base/);
  assert.throws(() => thresholds({ costPerTrial: 1, downstreamBase: 0.1, downstreamBest: 0.2 }), /needs price and margin/);
});

test('warnings for a best case that is mostly hope', () => {
  const r = thresholds({ audience: 1000, goal: 10, downstreamBase: 0.05, downstreamBest: 0.5 });
  assert.ok(r.warnings.some((w) => /mostly hope/.test(w)));
  const same = thresholds({ audience: 1000, goal: 10, downstreamBase: 0.2, downstreamBest: 0.2 });
  assert.ok(same.warnings.some((w) => /coincide/.test(w)));
});

test('a pass line that needs most of the people reached gets a warning', () => {
  const high = thresholds({ price: 6, margin: 0.8, months: 8, costPerTrial: 0.9, downstreamBase: 0.1, downstreamBest: 0.25 });
  assert.equal(high.verdict, 'testable');
  assert.ok(high.pass >= 0.5);
  assert.ok(high.warnings.some((w) => /very high bar/.test(w)));
  const fine = thresholds({ price: 149, margin: 0.85, months: 14, costPerTrial: 2.8, downstreamBase: 0.08, downstreamBest: 0.2 });
  assert.ok(!fine.warnings.some((w) => /very high bar/.test(w)));
  // when the numbers already fail, the blocker says it and the warning stays out of the way
  const dead = thresholds({ price: 6, margin: 0.7, months: 4, costPerTrial: 0.9, downstreamBase: 0.1, downstreamBest: 0.25 });
  assert.equal(dead.verdict, 'best-case-only');
  assert.ok(!dead.warnings.some((w) => /very high bar/.test(w)));
});
