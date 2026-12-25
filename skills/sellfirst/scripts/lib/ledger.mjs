// sellfirst ledger: an append-only, hash-chained event log kept in the project.
// The point is social, not cryptographic. Once a test is locked, moving the
// goalposts leaves a visible mark. Commit the file after `lock` and git gives
// you the outside timestamp.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

export const LEDGER_FILE = 'ledger.json';
export const FORMAT = 'sellfirst-ledger';
export const VERSION = 1;
export const RUNGS = ['E1', 'E2', 'E3', 'E4'];
export const RUNG_NAMES = { E0: 'opinion', E1: 'desk', E2: 'said', E3: 'did', E4: 'paid' };
export const TEST_TYPES = {
  interview: { rung: 'E2', label: 'customer interviews' },
  survey: { rung: 'E2', label: 'survey of the target segment' },
  page: { rung: 'E3', label: 'landing page smoke test' },
  fakedoor: { rung: 'E3', label: 'fake door' },
  outreach: { rung: 'E3', label: 'cold outreach' },
  preorder: { rung: 'E4', label: 'pre-order or deposit' },
  loi: { rung: 'E4', label: 'signed letter of intent' },
  pilot: { rung: 'E4', label: 'paid pilot or concierge' },
  custom: { rung: null, label: 'custom test' },
};

export class LedgerError extends Error {}

export function now() {
  const fixed = process.env.SELLFIRST_NOW;
  if (fixed) {
    const d = new Date(fixed);
    if (Number.isNaN(d.getTime())) throw new LedgerError('SELLFIRST_NOW is not a valid date');
    return d;
  }
  return new Date();
}

/**
 * The instant a deadline date ends: the end of that day on the machine that
 * locked the test. With a fixed clock (tests, examples) days are UTC, so the
 * result does not depend on where the code runs.
 */
export function endOfDay(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const end = process.env.SELLFIRST_NOW
    ? new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999))
    : new Date(y, m - 1, d, 23, 59, 59, 999);
  return end.toISOString();
}

export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

export function hashEvent(prev, seq, ts, type, data) {
  return createHash('sha256')
    .update(`${prev}\n${seq}\n${ts}\n${type}\n${stableStringify(data)}`)
    .digest('hex');
}

export function ledgerPath(dir) {
  return join(dir, LEDGER_FILE);
}

export function exists(dir) {
  return existsSync(ledgerPath(dir));
}

export function load(dir) {
  const file = ledgerPath(dir);
  if (!existsSync(file)) {
    throw new LedgerError(`no ledger at ${file}. Run "sellfirst init" first.`);
  }
  let doc;
  try {
    doc = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new LedgerError(`ledger at ${file} is not valid JSON: ${e.message}`);
  }
  if (doc.format !== FORMAT || !Array.isArray(doc.events)) {
    throw new LedgerError(`${file} is not a sellfirst ledger`);
  }
  return doc;
}

function save(dir, doc) {
  mkdirSync(dir, { recursive: true });
  const file = ledgerPath(dir);
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`);
  renameSync(tmp, file);
}

export function create(dir, data) {
  if (exists(dir)) throw new LedgerError(`a ledger already exists at ${ledgerPath(dir)}`);
  const doc = { format: FORMAT, version: VERSION, events: [] };
  pushEvent(doc, 'init', data);
  save(dir, doc);
  return doc;
}

function pushEvent(doc, type, data) {
  const prevEvent = doc.events[doc.events.length - 1];
  const prev = prevEvent ? prevEvent.hash : 'genesis';
  const seq = doc.events.length + 1;
  const ts = now().toISOString();
  if (prevEvent && ts < prevEvent.ts) {
    throw new LedgerError('clock went backwards: the new event would be dated before the last one');
  }
  const clean = JSON.parse(JSON.stringify(data ?? {}));
  const event = { seq, ts, type, data: clean, prev, hash: hashEvent(prev, seq, ts, type, clean) };
  doc.events.push(event);
  return event;
}

export function append(dir, type, data) {
  const doc = load(dir);
  const check = verify(doc);
  if (!check.ok) {
    throw new LedgerError(
      `ledger failed its integrity check at event #${check.brokenAt} (${check.reason}). ` +
        'Refusing to write on top of an edited history. Restore the file from git.',
    );
  }
  const event = pushEvent(doc, type, data);
  save(dir, doc);
  return event;
}

export function verify(doc) {
  let prev = 'genesis';
  let lastTs = '';
  for (let i = 0; i < doc.events.length; i++) {
    const e = doc.events[i];
    if (e.seq !== i + 1) return { ok: false, brokenAt: i + 1, reason: 'sequence number out of order' };
    if (e.prev !== prev) return { ok: false, brokenAt: e.seq, reason: 'link to the previous event does not match' };
    if (hashEvent(e.prev, e.seq, e.ts, e.type, e.data) !== e.hash) {
      return { ok: false, brokenAt: e.seq, reason: 'content was changed after it was written' };
    }
    if (e.ts < lastTs) return { ok: false, brokenAt: e.seq, reason: 'timestamp is earlier than the event before it' };
    prev = e.hash;
    lastTs = e.ts;
  }
  return { ok: true, events: doc.events.length, head: prev };
}

const AMENDABLE = ['hypothesis', 'unit', 'success', 'kill', 'pass', 'minSample', 'deadline', 'budget'];
export { AMENDABLE };

/** Replay the event log into the current state. */
export function derive(doc) {
  const state = {
    name: null,
    owner: null,
    createdAt: null,
    claims: [],
    claim: null,
    desk: [],
    tests: {},
    order: [],
    notes: [],
    head: null,
    events: doc.events.length,
  };
  for (const e of doc.events) {
    const d = e.data || {};
    state.head = e.hash;
    switch (e.type) {
      case 'init':
        state.name = d.name || 'Untitled idea';
        state.owner = d.owner || null;
        state.currency = d.currency || '$';
        state.createdAt = e.ts;
        break;
      case 'claim': {
        const claim = { ...d, version: state.claims.length + 1, ts: e.ts, seq: e.seq };
        state.claims.push(claim);
        state.claim = claim;
        break;
      }
      case 'desk':
        state.desk.push({ ...d, claimVersion: state.claim ? state.claim.version : 0, ts: e.ts, seq: e.seq });
        break;
      case 'lock': {
        state.tests[d.id] = {
          ...d,
          claimVersion: state.claim ? state.claim.version : 0,
          lockedAt: e.ts,
          lockSeq: e.seq,
          lockHash: e.hash,
          original: { ...d },
          records: [],
          amendments: [],
          n: 0,
          x: 0,
          spend: null,
          closed: null,
        };
        state.order.push(d.id);
        break;
      }
      case 'record': {
        const t = state.tests[d.id];
        if (!t) break;
        t.n = d.n;
        t.x = d.x;
        if (d.spend !== undefined && d.spend !== null) t.spend = d.spend;
        t.records.push({ ...d, ts: e.ts, seq: e.seq });
        break;
      }
      case 'amend': {
        const t = state.tests[d.id];
        if (!t) break;
        t[d.field] = d.to;
        if (d.plan) t.plan = d.plan;
        if (d.deadlineAt) t.deadlineAt = d.deadlineAt;
        t.amendments.push({ ...d, ts: e.ts, seq: e.seq });
        break;
      }
      case 'close': {
        const t = state.tests[d.id];
        if (!t) break;
        t.closed = { ...d, ts: e.ts, seq: e.seq, hash: e.hash };
        break;
      }
      case 'note':
        state.notes.push({ ...d, ts: e.ts, seq: e.seq });
        break;
      default:
        break;
    }
  }
  return state;
}

/** Ladder status for the current claim version. */
export function ladder(state) {
  const version = state.claim ? state.claim.version : 0;
  const rungs = {};
  const desk = [...state.desk].reverse().find((d) => d.claimVersion === version);
  rungs.E1 = { status: desk ? (desk.verdict === 'kill' ? 'killed' : 'passed') : 'untested', tests: [] };
  for (const r of ['E2', 'E3', 'E4']) rungs[r] = { status: 'untested', tests: [] };
  for (const id of state.order) {
    const t = state.tests[id];
    if (t.claimVersion !== version || !rungs[t.rung] || t.rung === 'E1') continue;
    const rung = rungs[t.rung];
    rung.tests.push(id);
    const v = t.closed ? t.closed.verdict : 'open';
    const rank = { passed: 4, open: 3, inconclusive: 2, killed: 1, untested: 0 };
    const mapped = v === 'PASS' ? 'passed' : v === 'KILL' ? 'killed' : v === 'INCONCLUSIVE' ? 'inconclusive' : 'open';
    if (rank[mapped] > rank[rung.status]) rung.status = mapped;
  }
  let highest = 'E0';
  for (const r of RUNGS) if (rungs[r].status === 'passed') highest = r;
  // E1 alone never counts as validation: it can only clear the way.
  const validated = ['E2', 'E3', 'E4'].filter((r) => rungs[r].status === 'passed').pop() || null;
  return { version, rungs, highest, validated };
}
