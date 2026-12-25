import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTest, deadlinePassed } from '../skills/sellfirst/scripts/lib/verdict.mjs';

const NOW = new Date('2026-11-10T12:00:00Z');
const rate = (over = {}) => ({
  id: 't', kind: 'rate', rung: 'E3', type: 'page', kill: 0.04, pass: 0.09, minSample: 84,
  deadline: '2026-11-30', budget: null, spend: null, n: 0, x: 0, amendments: [], ...over,
});
const count = (over = {}) => ({
  id: 'c', kind: 'count', rung: 'E4', type: 'preorder', kill: 0, pass: 3,
  deadline: '2026-11-30', budget: null, spend: null, n: 0, x: 0, amendments: [], ...over,
});

test('deadlines end at the end of their day, UTC', () => {
  assert.equal(deadlinePassed('2026-11-10', new Date('2026-11-10T23:59:00Z')), false);
  assert.equal(deadlinePassed('2026-11-10', new Date('2026-11-11T00:00:00Z')), true);
  assert.equal(deadlinePassed(null, NOW), false);
});

test('a stored deadline instant wins over the plain date', () => {
  // a test locked in Dubai: that day ends at 19:59:59.999 UTC
  const at = '2026-11-10T19:59:59.999Z';
  assert.equal(deadlinePassed('2026-11-10', new Date('2026-11-10T19:00:00Z'), at), false);
  assert.equal(deadlinePassed('2026-11-10', new Date('2026-11-10T20:00:00Z'), at), true);
  const late = readTest(rate({ n: 40, x: 3, deadline: '2026-11-10', deadlineAt: at }), new Date('2026-11-10T20:00:00Z'));
  assert.equal(late.reason, 'sample_shortfall');
});

test('late entries are noted in the read', () => {
  const r = readTest(rate({ n: 84, x: 8, records: [{ n: 84, x: 8, afterDeadline: true }] }), NOW);
  assert.ok(r.lines.some((l) => /entered after the deadline/.test(l)));
});

test('no data is too early', () => {
  const r = readTest(rate(), NOW);
  assert.equal(r.verdict, 'TOO_EARLY');
  assert.equal(r.reason, 'no_data');
});

test('full sample: pass, kill and the gray zone', () => {
  assert.equal(readTest(rate({ n: 84, x: 8 }), NOW).verdict, 'PASS'); // 8/84 = 9.5%
  assert.equal(readTest(rate({ n: 84, x: 3 }), NOW).verdict, 'KILL'); // 3/84 = 3.6%
  const gray = readTest(rate({ n: 84, x: 5 }), NOW); // 6.0%
  assert.equal(gray.verdict, 'INCONCLUSIVE');
  assert.equal(gray.reason, 'between_lines');
  assert.equal(readTest(rate({ n: 100, x: 9 }), NOW).verdict, 'PASS', 'exactly on the pass line passes');
  assert.equal(readTest(rate({ n: 100, x: 4 }), NOW).verdict, 'KILL', 'exactly on the kill line is a kill');
});

test('before the planned sample: too early, with what is still needed', () => {
  const r = readTest(rate({ n: 40, x: 3 }), NOW);
  assert.equal(r.verdict, 'TOO_EARLY');
  assert.equal(r.needed, 8);
  assert.equal(r.more, 5);
  assert.equal(r.remaining, 44);
  assert.ok(r.chanceAtPassLine > 0.05);
  assert.match(r.headline, /Needs 5 more successes from the remaining 44 trials/);
});

test('early pass only when the pass is already locked in', () => {
  const r = readTest(rate({ n: 30, x: 8 }), NOW);
  assert.equal(r.verdict, 'PASS');
  assert.equal(r.early, true);
  assert.equal(r.reason, 'pass_guaranteed');
  const notYet = readTest(rate({ n: 30, x: 7 }), NOW);
  assert.equal(notYet.verdict, 'TOO_EARLY', 'a hot start is not a pass');
});

test('futility stops a test that can no longer pass', () => {
  const dead = readTest(rate({ n: 70, x: 1 }), NOW);
  assert.equal(dead.verdict, 'KILL');
  assert.equal(dead.early, true);
  assert.equal(dead.reason, 'futility');
  assert.ok(dead.chanceAtPassLine < 0.05);
  const gray = readTest(rate({ n: 80, x: 4 }), NOW); // 5%: above the kill line, cannot reach 8 in 4 trials
  assert.equal(gray.verdict, 'INCONCLUSIVE');
  assert.equal(gray.reason, 'futility_gray');
  assert.equal(gray.early, true);
});

test('running out of time or money before the sample is inconclusive, not a kill', () => {
  const late = readTest(rate({ n: 40, x: 3 }), new Date('2026-12-05T00:00:00Z'));
  assert.equal(late.verdict, 'INCONCLUSIVE');
  assert.equal(late.reason, 'sample_shortfall');
  assert.match(late.next, /Reach failed/);
  const broke = readTest(rate({ n: 40, x: 3, budget: 100, spend: 100 }), NOW);
  assert.equal(broke.verdict, 'INCONCLUSIVE');
  assert.equal(broke.reason, 'budget_spent');
});

test('rate stats are attached', () => {
  const r = readTest(rate({ n: 141, x: 3, minSample: 129, kill: 0.0237, pass: 0.0592, spend: 394.8, budget: 450 }), NOW);
  assert.equal(r.verdict, 'KILL');
  assert.ok(Math.abs(r.rate - 3 / 141) < 1e-12);
  assert.ok(r.ciLo < r.rate && r.rate < r.ciHi);
  assert.ok(r.probPass < 0.05);
  assert.ok(Math.abs(r.costPerSuccess - 131.6) < 1e-9);
  assert.ok(Math.abs(r.costPerTrial - 2.8) < 1e-9);
  assert.ok(r.lines.some((l) => l.startsWith('Spend')));
});

test('count tests: pass any time, kill only at the deadline', () => {
  assert.equal(readTest(count({ x: 2 }), NOW).verdict, 'TOO_EARLY');
  const early = readTest(count({ x: 3 }), NOW);
  assert.equal(early.verdict, 'PASS');
  assert.equal(early.early, true);
  const after = new Date('2026-12-01T00:00:00Z');
  assert.equal(readTest(count({ x: 0 }), after).verdict, 'KILL');
  assert.equal(readTest(count({ x: 2 }), after).verdict, 'INCONCLUSIVE');
  assert.equal(readTest(count({ x: 5 }), after).early, false);
  assert.match(readTest(count({ x: 1 }), NOW).next, /until the deadline/);
});

test('amendments made after data are called out in the read', () => {
  const r = readTest(rate({ n: 84, x: 8, amendments: [{ field: 'pass', afterData: true }] }), NOW);
  assert.equal(r.amendedAfterData, true);
  assert.ok(r.lines.some((l) => /amended after data/.test(l)));
  const clean = readTest(rate({ n: 84, x: 8, amendments: [{ field: 'deadline', afterData: false }] }), NOW);
  assert.equal(clean.amendedAfterData, false);
});

test('next steps name the rung that was earned', () => {
  assert.match(readTest(rate({ n: 84, x: 8, rung: 'E2' }), NOW).next, /Earned E2 \(said\)/);
  assert.match(readTest(rate({ n: 84, x: 8, rung: 'E3' }), NOW).next, /ask for money/);
  assert.match(readTest(count({ x: 3 }), NOW).next, /Earned E4 \(paid\)/);
  assert.match(readTest(rate({ n: 84, x: 3 }), NOW).next, /Change exactly one variable/);
});
