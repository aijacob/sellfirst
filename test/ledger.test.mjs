import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as L from '../skills/sellfirst/scripts/lib/ledger.mjs';

function fresh() {
  const dir = mkdtempSync(join(tmpdir(), 'sellfirst-ledger-'));
  return { dir, done: () => rmSync(dir, { recursive: true, force: true }) };
}

const claim = { customer: 'Gym owners', problem: 'lose members', alternative: 'doing nothing', offer: 'meal plans', price: '$149', channel: 'email' };
const lockData = (id, extra = {}) => ({ id, type: 'page', rung: 'E3', kind: 'rate', hypothesis: 'h', unit: 'u', success: 's', kill: 0.04, pass: 0.09, minSample: 84, deadline: '2030-01-01', budget: null, rationale: 'r', ...extra });

test('stableStringify sorts keys and drops undefined', () => {
  assert.equal(L.stableStringify({ b: 1, a: [2, { d: 1, c: undefined }] }), '{"a":[2,{"d":1}],"b":1}');
  assert.equal(L.stableStringify({ a: 1, b: 2 }), L.stableStringify({ b: 2, a: 1 }));
});

test('endOfDay is UTC under a fixed clock and local otherwise', () => {
  const before = process.env.SELLFIRST_NOW;
  try {
    process.env.SELLFIRST_NOW = '2026-11-01T00:00:00Z';
    assert.equal(L.endOfDay('2026-11-30'), '2026-11-30T23:59:59.999Z');
    delete process.env.SELLFIRST_NOW;
    const local = new Date(L.endOfDay('2026-11-30'));
    assert.deepEqual(
      [local.getFullYear(), local.getMonth(), local.getDate(), local.getHours(), local.getMinutes()],
      [2026, 10, 30, 23, 59],
    );
  } finally {
    if (before === undefined) delete process.env.SELLFIRST_NOW;
    else process.env.SELLFIRST_NOW = before;
  }
});

test('create, append and verify', () => {
  const { dir, done } = fresh();
  try {
    L.create(dir, { name: 'Idea' });
    assert.throws(() => L.create(dir, { name: 'Again' }), /already exists/);
    L.append(dir, 'claim', claim);
    L.append(dir, 'lock', lockData('t1'));
    const doc = L.load(dir);
    assert.equal(doc.events.length, 3);
    assert.equal(doc.events[0].prev, 'genesis');
    assert.equal(doc.events[2].prev, doc.events[1].hash);
    const check = L.verify(doc);
    assert.ok(check.ok);
    assert.equal(check.head, doc.events[2].hash);
  } finally {
    done();
  }
});

test('editing an earlier entry breaks the chain and blocks new writes', () => {
  const { dir, done } = fresh();
  try {
    L.create(dir, { name: 'Idea' });
    L.append(dir, 'claim', claim);
    L.append(dir, 'lock', lockData('t1'));
    L.append(dir, 'record', { id: 't1', n: 100, x: 2 });
    const file = L.ledgerPath(dir);
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    doc.events[2].data.kill = 0.01; // move the goalposts after the fact
    writeFileSync(file, JSON.stringify(doc, null, 2));
    const check = L.verify(L.load(dir));
    assert.equal(check.ok, false);
    assert.equal(check.brokenAt, 3);
    assert.match(check.reason, /changed after it was written/);
    assert.throws(() => L.append(dir, 'note', { text: 'x' }), /integrity check/);
  } finally {
    done();
  }
});

test('removing or reordering entries is detected', () => {
  const { dir, done } = fresh();
  try {
    L.create(dir, { name: 'Idea' });
    L.append(dir, 'note', { text: 'one' });
    L.append(dir, 'note', { text: 'two' });
    const doc = L.load(dir);
    const dropped = { ...doc, events: [doc.events[0], doc.events[2]] };
    assert.equal(L.verify(dropped).ok, false);
    const swapped = { ...doc, events: [doc.events[0], doc.events[2], doc.events[1]] };
    assert.equal(L.verify(swapped).ok, false);
  } finally {
    done();
  }
});

test('the clock cannot run backwards', () => {
  const { dir, done } = fresh();
  const before = process.env.SELLFIRST_NOW;
  try {
    process.env.SELLFIRST_NOW = '2026-11-10T00:00:00Z';
    L.create(dir, { name: 'Idea' });
    process.env.SELLFIRST_NOW = '2026-11-09T00:00:00Z';
    assert.throws(() => L.append(dir, 'note', { text: 'backdated' }), /clock went backwards/);
    process.env.SELLFIRST_NOW = 'not a date';
    assert.throws(() => L.now(), /not a valid date/);
  } finally {
    if (before === undefined) delete process.env.SELLFIRST_NOW;
    else process.env.SELLFIRST_NOW = before;
    done();
  }
});

test('derive replays tests, records, amendments and closes', () => {
  const { dir, done } = fresh();
  try {
    L.create(dir, { name: 'Idea', owner: 'Old Port', currency: 'AED' });
    L.append(dir, 'claim', claim);
    L.append(dir, 'desk', { verdict: 'proceed', findings: [{ text: 'f', source: 'https://example.com' }] });
    L.append(dir, 'lock', lockData('t1'));
    L.append(dir, 'record', { id: 't1', n: 50, x: 3, spend: 40 });
    L.append(dir, 'amend', { id: 't1', field: 'pass', from: 0.09, to: 0.08, reason: 'x', afterData: true });
    L.append(dir, 'record', { id: 't1', n: 90, x: 9 });
    L.append(dir, 'close', { id: 't1', verdict: 'PASS', early: false });
    const state = L.derive(L.load(dir));
    assert.equal(state.name, 'Idea');
    assert.equal(state.currency, 'AED');
    const t = state.tests.t1;
    assert.equal(t.n, 90);
    assert.equal(t.x, 9);
    assert.equal(t.spend, 40);
    assert.equal(t.pass, 0.08);
    assert.equal(t.original.pass, 0.09);
    assert.equal(t.amendments.length, 1);
    assert.equal(t.closed.verdict, 'PASS');
    assert.equal(t.claimVersion, 1);
  } finally {
    done();
  }
});

test('the ladder only counts tests under the current claim, and E1 never validates', () => {
  const { dir, done } = fresh();
  try {
    L.create(dir, { name: 'Idea' });
    L.append(dir, 'claim', claim);
    L.append(dir, 'desk', { verdict: 'proceed', findings: [] });
    let lad = L.ladder(L.derive(L.load(dir)));
    assert.equal(lad.rungs.E1.status, 'passed');
    assert.equal(lad.validated, null, 'a clear desk check is not validation');

    L.append(dir, 'lock', lockData('old'));
    L.append(dir, 'close', { id: 'old', verdict: 'PASS', early: false });
    lad = L.ladder(L.derive(L.load(dir)));
    assert.equal(lad.validated, 'E3');

    L.append(dir, 'claim', { ...claim, customer: 'Yoga studios', why: 'pivot' });
    lad = L.ladder(L.derive(L.load(dir)));
    assert.equal(lad.version, 2);
    assert.equal(lad.validated, null, 'evidence for the old claim does not carry over');
    assert.equal(lad.rungs.E1.status, 'untested');

    L.append(dir, 'lock', lockData('a', { rung: 'E3' }));
    L.append(dir, 'close', { id: 'a', verdict: 'KILL', early: false });
    L.append(dir, 'lock', lockData('b', { rung: 'E3' }));
    lad = L.ladder(L.derive(L.load(dir)));
    assert.equal(lad.rungs.E3.status, 'open', 'an open test outranks a killed one');
    L.append(dir, 'close', { id: 'b', verdict: 'PASS', early: false });
    L.append(dir, 'lock', lockData('c', { rung: 'E4', kind: 'count', kill: 0, pass: 3 }));
    L.append(dir, 'close', { id: 'c', verdict: 'INCONCLUSIVE', early: false });
    lad = L.ladder(L.derive(L.load(dir)));
    assert.equal(lad.rungs.E3.status, 'passed');
    assert.equal(lad.rungs.E4.status, 'inconclusive');
    assert.equal(lad.validated, 'E3');
  } finally {
    done();
  }
});

test('a desk kill shows on the ladder', () => {
  const { dir, done } = fresh();
  try {
    L.create(dir, { name: 'Idea' });
    L.append(dir, 'claim', claim);
    L.append(dir, 'desk', { verdict: 'kill', findings: [] });
    const lad = L.ladder(L.derive(L.load(dir)));
    assert.equal(lad.rungs.E1.status, 'killed');
  } finally {
    done();
  }
});

test('load explains what is wrong', () => {
  const { dir, done } = fresh();
  try {
    assert.throws(() => L.load(dir), /Run "sellfirst init" first/);
    writeFileSync(L.ledgerPath(dir), '{ nope');
    assert.throws(() => L.load(dir), /not valid JSON/);
    writeFileSync(L.ledgerPath(dir), '{"format":"other","events":[]}');
    assert.throws(() => L.load(dir), /not a sellfirst ledger/);
  } finally {
    done();
  }
});
