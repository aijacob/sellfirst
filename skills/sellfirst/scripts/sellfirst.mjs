#!/usr/bin/env node
// sellfirst: lock the test before you see the data.
// Zero dependencies. Node 20 or newer.

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, UsageError } from './lib/args.mjs';
import { planSample, errorRates, probBBeatsA, wilson } from './lib/stats.mjs';
import { thresholds, parseRate, EconError } from './lib/econ.mjs';
import * as L from './lib/ledger.mjs';
import { readTest, deadlinePassed } from './lib/verdict.mjs';
import { renderHtml, renderMarkdown, claimSentence } from './lib/report.mjs';
import { renderPage, starterConfig, validate as validatePage, PageError } from './lib/page.mjs';
import { badgeFor, renderBadge } from './lib/badge.mjs';
import { pct, prob, money, int, oneIn, slugOk, wrap, kv, niceDate, entries } from './lib/format.mjs';

export const VERSION = '1.0.0';

const HELP = `sellfirst ${VERSION}
Lock the test before you see the data. Evidence for an idea, kept in a ledger.

Usage: sellfirst <command> [options]
       Most commands take --json. Use --dir to keep the ledger somewhere else.

Set up
  init      --name "Idea" [--owner "Who"] [--currency "$"]
  claim     --customer .. --problem .. --alternative .. --offer .. --price ..
            --channel .. [--why ..]
  desk      --verdict proceed|kill [--summary ..] [--riskiest ..]
            [--finding "text :: https://source"]...

Work out the lines
  math      --downstream-base 20% --downstream-best 40%
            cost route:      --price 29 --margin 80% --months 10
                             --cost-per-trial 1.50
            audience route:  --audience 1800 --goal 40
            also: --billing monthly|yearly|once  --churn 8%  --ltv-cac 3
                  --payback 6  --target-mrr 10000
  plan      --kill 4% --pass 9% [--alpha 0.05]

Run a test
  lock      --id smoke-1 --hypothesis .. --unit .. --success ..
            --type page|fakedoor|outreach|interview|survey|preorder|loi|
                   pilot|custom
            --kill 4% --pass 9% --deadline 2027-01-31 --rationale ..
            [--min-sample auto|N] [--budget 200] [--alpha 0.05] [--count]
            [--rung E3]
  record    <id> --n 412 --x 31 [--spend 180] [--note ..]   totals so far
            <id> --hit | --miss [--note ..]                 one trial
            <id> --add-n 50 --add-x 4                       one batch
            add --correction ".." to lower a total or fix a mistake
  verdict   [<id>]                    the current read, writes nothing
  close     <id> [--decision ..] [--note ..] [--abandon]
  amend     <id> --field .. --to .. --reason ..
            fields: pass, kill, min-sample, deadline, budget, hypothesis,
                    unit, success

Assets and output
  page      <id> --init               write a starter page.json from the claim
  page      <id> [--config file] [--out file]    build the smoke-test page
  compare   --a 12/200 --b 21/205     is variant B really better?
  status                              claim, ladder, tests
  report                              report.html, EVIDENCE.md and badge.svg
  badge                               badge.svg only
  verify                              check the ledger's hash chain
  note      "text"                    add a dated note

Rates accept 8% or 0.08. The ledger lives in ./sellfirst unless --dir or
SELLFIRST_DIR says otherwise.`;

class CliError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

const write = (s = '') => process.stdout.write(`${s}\n`);

function dirOf(flags) {
  return resolve(flags.dir || process.env.SELLFIRST_DIR || 'sellfirst');
}

function need(flags, key, what) {
  const v = flags[key];
  if (v === undefined || v === null || String(v).trim() === '') {
    const flag = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    throw new CliError(`--${flag} is required${what ? ` (${what})` : ''}`);
  }
  return String(v).trim();
}

function toInt(v, name, { min = 0 } = {}) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min) throw new CliError(`${name} must be a whole number of at least ${min}`);
  return n;
}

function toNum(v, name, { min = 0 } = {}) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min) throw new CliError(`${name} must be a number of at least ${min}`);
  return n;
}

function toDate(v, name) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw new CliError(`${name} must look like 2027-01-31`);
  const d = new Date(`${v}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw new CliError(`${name} is not a real date`);
  return v;
}

function loadState(flags) {
  const dir = dirOf(flags);
  const doc = L.load(dir);
  return { dir, doc, state: L.derive(doc) };
}

function getTest(state, id) {
  if (!id) {
    const open = state.order.filter((t) => !state.tests[t].closed);
    if (open.length === 1) return state.tests[open[0]];
    throw new CliError(open.length ? `which test? Open tests: ${open.join(', ')}` : 'no open test. Lock one first.');
  }
  const t = state.tests[id];
  if (!t) throw new CliError(`no test called "${id}". Known tests: ${state.order.join(', ') || 'none'}`);
  return t;
}

function linesText(t) {
  return t.kind === 'count'
    ? `kill ${int(t.kill)} or fewer, pass ${int(t.pass)} or more`
    : `kill ${pct(t.kill)} or below, pass ${pct(t.pass)} or above`;
}

function printRead(t, r) {
  const word = { PASS: 'PASS', KILL: 'KILL', INCONCLUSIVE: 'INCONCLUSIVE', TOO_EARLY: 'TOO EARLY' }[r.verdict];
  write(`${t.id}: ${word}${r.early ? ' (called early)' : ''}${t.closed ? ' [closed]' : ''}`);
  write(wrap(r.headline, 78, '  '));
  for (const l of r.lines) write(wrap(l, 78, '  '));
  write(wrap(`Next: ${r.next}`, 78, '  '));
}

// ---------------------------------------------------------------- commands

/** Under this many trials, one miscounted trial can decide the result. */
const SMALL_SAMPLE = 10;
const SMALL_SAMPLE_NOTE = 'a sample this small leaves no room for a miscount, because one trial can decide the result. Be strict about what counts as a trial and as a success.';

const commands = {
  init(argv) {
    const { flags } = parseArgs(argv, { known: ['name', 'owner', 'currency'] });
    const dir = dirOf(flags);
    const name = need(flags, 'name', 'what the idea is called');
    mkdirSync(dir, { recursive: true });
    L.create(dir, { name, owner: flags.owner || null, currency: flags.currency || '$' });
    if (flags.json) return write(JSON.stringify({ ok: true, ledger: L.ledgerPath(dir) }));
    write(`Ledger opened at ${L.ledgerPath(dir)}`);
    write('Evidence so far: E0 (opinion). Next: sellfirst claim ...');
  },

  claim(argv) {
    const { flags } = parseArgs(argv, { known: ['customer', 'problem', 'alternative', 'offer', 'price', 'channel', 'why'] });
    const { dir, state } = loadState(flags);
    const data = {
      customer: need(flags, 'customer', 'who exactly: a group you could list by name'),
      problem: need(flags, 'problem', 'finishes the phrase "who ..."'),
      alternative: need(flags, 'alternative', 'what they do today, finishes "instead of ..."'),
      offer: need(flags, 'offer', 'what they get, finishes "will pay <price> for ..."'),
      price: need(flags, 'price', 'what it costs them'),
      channel: need(flags, 'channel', 'where you can reach a hundred of them this month'),
    };
    if (state.claim) data.why = need(flags, 'why', 'this replaces an earlier claim: say what changed and why');
    const e = L.append(dir, 'claim', data);
    const version = state.claims.length + 1;
    if (flags.json) return write(JSON.stringify({ ok: true, version, sentence: claimSentence(data), entry: e.seq }));
    write(`Claim v${version}`);
    write(wrap(claimSentence(data), 78, '  '));
    write(wrap(`Reach: ${data.channel}`, 78, '  '));
    if (version > 1) write('  Tests locked under the earlier claim stay in the ledger but no longer count on the ladder.');
  },

  desk(argv) {
    const { flags } = parseArgs(argv, { known: ['verdict', 'summary', 'riskiest'], multi: ['finding'] });
    const { dir, state } = loadState(flags);
    if (!state.claim) throw new CliError('set the claim first: sellfirst claim ...');
    const verdict = need(flags, 'verdict', 'proceed or kill');
    if (!['proceed', 'kill'].includes(verdict)) throw new CliError('--verdict must be proceed or kill');
    const findings = (flags.finding || []).map((f) => {
      const i = f.lastIndexOf('::');
      if (i < 0) return { text: f.trim(), source: null };
      return { text: f.slice(0, i).trim(), source: f.slice(i + 2).trim() || null };
    });
    const data = { verdict, summary: flags.summary || null, riskiest: flags.riskiest || null, findings };
    const e = L.append(dir, 'desk', data);
    const unsourced = findings.filter((f) => !f.source).length;
    if (flags.json) return write(JSON.stringify({ ok: true, entry: e.seq, findings: findings.length, unsourced }));
    write(`Desk check recorded: ${verdict === 'kill' ? 'killed at the desk' : 'clear to test'} (${findings.length} findings, ${unsourced} without a source)`);
    if (verdict === 'proceed') write('  E1 clears the way. It does not validate anything: the idea is still unproven.');
    if (findings.length === 0 || unsourced === findings.length) write('  Warning: no sourced findings. Without sources this is opinion, not a desk check.');
  },

  math(argv) {
    const { flags } = parseArgs(argv, {
      known: ['price', 'billing', 'margin', 'months', 'churn', 'ltv-cac', 'payback', 'cost-per-trial', 'audience', 'goal', 'downstream-base', 'downstream-best', 'target-mrr', 'alpha', 'currency'],
    });
    const cur = flags.currency || '$';
    const r = thresholds({
      price: flags.price,
      billing: flags.billing,
      margin: flags.margin,
      months: flags.months,
      churn: flags.churn,
      ltvCac: flags.ltvCac,
      payback: flags.payback,
      costPerTrial: flags.costPerTrial,
      audience: flags.audience,
      goal: flags.goal,
      downstreamBase: flags.downstreamBase,
      downstreamBest: flags.downstreamBest,
      targetMrr: flags.targetMrr,
    });
    const alpha = flags.alpha !== undefined ? toNum(flags.alpha, '--alpha') : 0.05;
    let plan = null;
    if (r.verdict === 'testable' && r.kill < r.pass) {
      plan = planSample(r.kill, r.pass, alpha);
      const cost = r.routes.find((x) => x.route === 'cost');
      if (cost) plan.testCost = plan.n * cost.detail.costPerTrial;
    }
    if (flags.json) return write(JSON.stringify({ ...r, plan }));
    if (r.ltv !== undefined) {
      write(`Lifetime value per customer   ${money(r.ltv, cur)}${r.lifetimeMonths ? `  (${r.lifetimeMonths.toFixed(1)} months)` : ''}`);
      write(`Most you can pay for one      ${money(r.maxCac, cur)}`);
    }
    for (const route of r.routes) {
      if (route.route === 'cost') {
        write(`Cost route      ${money(route.detail.costPerTrial, cur)} per trial / ${money(route.detail.maxCac, cur)} = ${pct(route.endToEnd)} must end up paying (${oneIn(1 / route.endToEnd)})`);
      } else {
        write(`Audience route  ${int(route.detail.goal)} customers from ${int(route.detail.audience)} reachable = ${pct(route.endToEnd)} must end up paying (${oneIn(1 / route.endToEnd)})`);
      }
    }
    if (r.routes.length > 1) write(`Binding constraint: the ${r.bindingRoute} route.`);
    write('');
    write(`Pass line  ${pct(r.rawPass).padEnd(7)} of trials, if ${pct(r.downstreamBase)} of successes become customers (base case)`);
    write(`Kill line  ${pct(r.rawKill).padEnd(7)} of trials, even if ${pct(r.downstreamBest)} of them become customers (best case)`);
    if (r.blocker) write(kv('Result', r.blocker, { indent: 0, pad: 11 }));
    if (plan) {
      write(`Sample     ${int(plan.n)} trials${plan.testCost !== undefined ? `, about ${money(plan.testCost, cur)} at this cost per trial` : ''}`);
      write(`           a dead idea passes ${pct(plan.falsePass)} of the time, a viable one is killed ${pct(plan.falseKill)}`);
      if (plan.n < SMALL_SAMPLE) write(wrap(`Note: ${SMALL_SAMPLE_NOTE}`, 78));
    }
    for (const a of r.assumptions) write(`Assumption: ${a}`);
    for (const w of r.warnings) write(wrap(`Warning: ${w}`, 78));
    if (r.reverse) {
      const v = r.reverse;
      write('');
      write(wrap(`To reach ${money(v.targetMrr, cur)} a month: ${int(v.customers)} customers, ${int(v.trialsToReach)} trials at the minimum workable rate${v.spendToReach !== undefined ? `, ${money(v.spendToReach, cur)} of spend` : ''}.`, 78));
      if (v.replacementsPerMonth !== undefined) {
        write(wrap(`To stay there: replace ${v.replacementsPerMonth.toFixed(1)} customers a month, ${int(v.trialsPerMonthToHold)} trials a month${v.spendPerMonthToHold !== undefined ? `, ${money(v.spendPerMonthToHold, cur)} a month` : ''}.`, 78));
      }
    }
    write('');
    write(wrap('These lines come from your own numbers. The downstream rates are assumptions, and the next test up the ladder is how you check them.', 78));
  },

  plan(argv) {
    const { flags } = parseArgs(argv, { known: ['kill', 'pass', 'alpha'] });
    const kill = parseRate(need(flags, 'kill'), '--kill');
    const pass = parseRate(need(flags, 'pass'), '--pass');
    if (!(kill < pass)) throw new CliError('--kill must be below --pass');
    const alpha = flags.alpha !== undefined ? toNum(flags.alpha, '--alpha') : 0.05;
    const p = planSample(kill, pass, alpha);
    if (flags.json) return write(JSON.stringify({ kill, pass, alpha, ...p }));
    write(`Kill line ${pct(kill)}, pass line ${pct(pass)}: plan for at least ${int(p.n)} trials.`);
    write(`  At that sample a dead idea (true rate ${pct(kill)}) shows a pass ${pct(p.falsePass)} of the time,`);
    write(`  and a viable idea (true rate ${pct(pass)}) shows a kill ${pct(p.falseKill)} of the time.`);
    write(`  Results between the lines are inconclusive by design.`);
    if (p.n < SMALL_SAMPLE) write(wrap(`Note: ${SMALL_SAMPLE_NOTE}`, 78, '  '));
  },

  lock(argv) {
    const { flags } = parseArgs(argv, {
      known: ['id', 'type', 'rung', 'hypothesis', 'unit', 'success', 'kill', 'pass', 'min-sample', 'alpha', 'deadline', 'budget', 'rationale'],
      bool: ['count'],
    });
    const { dir, state } = loadState(flags);
    if (!state.claim) throw new CliError('set the claim first: sellfirst claim ...');
    const id = need(flags, 'id', 'a short name like smoke-1');
    if (!slugOk(id)) throw new CliError('--id must be lowercase letters, digits and hyphens');
    if (state.tests[id]) throw new CliError(`a test called "${id}" is already locked. Tests are never overwritten: pick a new id.`);
    const type = need(flags, 'type', Object.keys(L.TEST_TYPES).join(', '));
    if (!L.TEST_TYPES[type]) throw new CliError(`--type must be one of ${Object.keys(L.TEST_TYPES).join(', ')}`);
    const rung = flags.rung || L.TEST_TYPES[type].rung;
    if (!['E2', 'E3', 'E4'].includes(rung)) throw new CliError('--rung must be E2, E3 or E4 (custom tests need it spelled out)');
    const hypothesis = need(flags, 'hypothesis', 'what you expect to happen, in one sentence');
    const unit = need(flags, 'unit', 'what counts as one trial, for example "unique visitors from the Reddit ad"');
    const success = need(flags, 'success', 'what counts as a success, for example "submitted the waitlist form"');
    const rationale = need(flags, 'rationale', 'where the lines came from: the math output, or your reasoning');
    const deadline = toDate(need(flags, 'deadline', 'the last day of the test'), '--deadline');
    const deadlineAt = L.endOfDay(deadline);
    if (new Date(deadlineAt) < L.now()) throw new CliError('--deadline is in the past');
    const budget = flags.budget !== undefined ? toNum(flags.budget, '--budget') : null;
    const data = { id, type, rung, hypothesis, unit, success, deadline, deadlineAt, budget, rationale };

    if (flags.count) {
      data.kind = 'count';
      data.kill = toInt(need(flags, 'kill'), '--kill');
      data.pass = toInt(need(flags, 'pass'), '--pass', { min: 1 });
      if (!(data.kill < data.pass)) throw new CliError('--kill must be below --pass');
    } else {
      data.kind = 'rate';
      data.kill = parseRate(need(flags, 'kill'), '--kill');
      data.pass = parseRate(need(flags, 'pass'), '--pass');
      if (!(data.kill < data.pass)) throw new CliError('--kill must be below --pass');
      data.alpha = flags.alpha !== undefined ? toNum(flags.alpha, '--alpha') : 0.05;
      const planned = planSample(data.kill, data.pass, data.alpha);
      const chosen = !flags.minSample || flags.minSample === 'auto' ? planned.n : toInt(flags.minSample, '--min-sample', { min: 1 });
      data.minSample = chosen;
      data.plan = { planned: planned.n, alpha: data.alpha, ...errorRates(data.kill, data.pass, chosen), underpowered: chosen < planned.n };
    }
    const e = L.append(dir, 'lock', data);
    const hasDesk = state.desk.some((d) => d.claimVersion === state.claim.version);
    if (flags.json) return write(JSON.stringify({ ok: true, entry: e.seq, hash: e.hash, test: data }));
    write(`Locked ${id}  (${L.TEST_TYPES[type].label}, ${rung} ${L.RUNG_NAMES[rung]})`);
    write(kv('Hypothesis', hypothesis));
    write(kv('One trial', unit));
    write(kv('Success', success));
    write(kv('Lines', linesText(data)));
    if (data.kind === 'rate') {
      write(kv('Sample', `at least ${int(data.minSample)} trials, deadline ${deadline}${budget != null ? `, budget ${money(budget, state.currency)}` : ''}`));
      write(kv('Error rates', `a dead idea passes ${pct(data.plan.falsePass)} of the time, a viable idea is killed ${pct(data.plan.falseKill)}`));
      if (data.plan.underpowered) {
        write(kv('Warning', `this sample is smaller than the ${int(data.plan.planned)} the lines call for, so the error rates above are worse than the usual 5%. That is allowed, and it is now on the record.`));
      }
      if (data.minSample < SMALL_SAMPLE) write(kv('Note', SMALL_SAMPLE_NOTE));
    } else {
      write(kv('Deadline', `${deadline}${budget != null ? `, budget ${money(budget, state.currency)}` : ''}`));
    }
    write(kv('Ledger', `entry ${e.seq}, hash ${e.hash.slice(0, 16)}`));
    if (!hasDesk) write(kv('Note', 'no desk check is recorded for this claim, so E1 was skipped.'));
    write(wrap('Commit the ledger now. The git commit is what proves the lines came before the data.', 78, '  '));
  },

  record(argv) {
    const { flags, positional } = parseArgs(argv, { known: ['n', 'x', 'spend', 'note', 'add-n', 'add-x', 'correction'], bool: ['hit', 'miss'] });
    const { dir, state } = loadState(flags);
    const t = getTest(state, positional[0]);
    if (t.closed) throw new CliError(`${t.id} is closed. Results after the close need a new test.`);
    let n = t.n;
    let x = t.x;
    if (flags.hit || flags.miss) {
      if (flags.hit && flags.miss) throw new CliError('one trial cannot be both --hit and --miss');
      n += 1;
      if (flags.hit) x += 1;
    } else if (flags.addN !== undefined || flags.addX !== undefined) {
      n += toInt(flags.addN ?? 0, '--add-n');
      x += toInt(flags.addX ?? 0, '--add-x');
    } else {
      if (flags.x === undefined) throw new CliError('give the totals so far: --n and --x (or --hit, --miss, --add-n, --add-x)');
      x = toInt(flags.x, '--x');
      if (flags.n !== undefined) n = toInt(flags.n, '--n');
      else if (t.kind === 'rate') throw new CliError('--n is required for a rate test (trials so far)');
    }
    if (t.kind === 'rate' && x > n) throw new CliError(`successes (${x}) cannot exceed trials (${n})`);
    const spend = flags.spend !== undefined ? toNum(flags.spend, '--spend') : undefined;
    const shrinks = n < t.n || x < t.x || (spend !== undefined && t.spend != null && spend < t.spend);
    if (shrinks && !flags.correction) {
      throw new CliError('these totals are lower than the last ones recorded. If you are fixing a mistake, add --correction "what was wrong".');
    }
    // The planned sample is the finish line. More trials after it are an
    // extension, and an extension has to be sized before anyone looks again.
    if (t.kind === 'rate' && t.n >= t.minSample && n > t.n && !flags.correction) {
      throw new CliError(
        `${t.id} already has its planned sample (${int(t.n)} trials, ${int(t.minSample)} planned), so the result is in. ` +
          `Close it: sellfirst close ${t.id}. To keep collecting, fix the size of one extension first: ` +
          `sellfirst amend ${t.id} --field min-sample --to <new total> --reason "..."`,
      );
    }
    const data = { id: t.id, n, x };
    if (spend !== undefined) data.spend = spend;
    if (flags.note) data.note = flags.note;
    if (flags.correction) data.correction = flags.correction;
    const afterDeadline = (n > t.n || x > t.x) && deadlinePassed(t.deadline, L.now(), t.deadlineAt);
    if (afterDeadline) data.afterDeadline = true;
    L.append(dir, 'record', data);
    const fresh = L.derive(L.load(dir));
    const r = readTest(fresh.tests[t.id], L.now(), fresh.currency);
    if (flags.json) return write(JSON.stringify({ ok: true, afterDeadline, ...strip(r) }));
    printRead(fresh.tests[t.id], r);
    if (afterDeadline) {
      write(wrap(`Entered after the deadline (${niceDate(t.deadline)}), and marked that way. Count only what arrived by then. If the test is still running, amend the deadline instead.`, 78, '  '));
    }
  },

  amend(argv) {
    const { flags, positional } = parseArgs(argv, { known: ['field', 'to', 'reason'] });
    const { dir, state } = loadState(flags);
    const t = getTest(state, positional[0]);
    if (t.closed) throw new CliError(`${t.id} is closed and cannot be amended.`);
    const raw = need(flags, 'field', 'pass, kill, min-sample, deadline, budget, hypothesis, unit or success');
    const field = raw === 'min-sample' ? 'minSample' : raw;
    if (!L.AMENDABLE.includes(field)) throw new CliError(`--field must be one of pass, kill, min-sample, deadline, budget, hypothesis, unit, success`);
    const reason = need(flags, 'reason', 'amendments are public: say why');
    const toRaw = need(flags, 'to', 'the new value');
    let to;
    if (field === 'kill' || field === 'pass') to = t.kind === 'count' ? toInt(toRaw, '--to') : parseRate(toRaw, '--to');
    else if (field === 'minSample') {
      if (t.kind === 'count') throw new CliError('count tests have no sample size');
      to = toInt(toRaw, '--to', { min: 1 });
    } else if (field === 'budget') to = toNum(toRaw, '--to');
    else if (field === 'deadline') to = toDate(toRaw, '--to');
    else to = toRaw;
    const next = { ...t, [field]: to };
    if (!(next.kill < next.pass)) throw new CliError('the kill line must stay below the pass line');
    const data = { id: t.id, field, from: t[field] ?? null, to, reason, afterData: t.n > 0 || t.x > 0 };
    if (field === 'deadline') {
      data.deadlineAt = L.endOfDay(to);
      if (new Date(data.deadlineAt) < L.now()) throw new CliError('the new deadline is in the past');
    }
    const earlierExtensions = t.amendments.filter((a) => a.field === 'minSample' && a.afterData).length;
    if (t.kind === 'rate' && ['kill', 'pass', 'minSample'].includes(field)) {
      const planned = planSample(next.kill, next.pass, t.alpha ?? 0.05);
      data.plan = { planned: planned.n, alpha: t.alpha ?? 0.05, ...errorRates(next.kill, next.pass, next.minSample), underpowered: next.minSample < planned.n };
    }
    const e = L.append(dir, 'amend', data);
    if (flags.json) return write(JSON.stringify({ ok: true, entry: e.seq, ...data }));
    write(`Amended ${t.id}: ${raw} is now ${['kill', 'pass'].includes(field) && t.kind === 'rate' ? pct(to) : to}.`);
    write(wrap(data.afterData
      ? 'This change was made after data had been recorded. It is marked that way in the report.'
      : 'No data had been recorded yet, so this reads as a correction to the plan.', 78, '  '));
    if (field === 'minSample' && data.afterData && earlierExtensions >= 1) {
      write(wrap(`This is change number ${earlierExtensions + 1} to the sample after data came in. One extension is a fair second look. More than one is fishing, and the report lists each of them.`, 78, '  '));
    }
  },

  verdict(argv) {
    const { flags, positional } = parseArgs(argv, {});
    const { state } = loadState(flags);
    const t = getTest(state, positional[0]);
    const at = t.closed ? new Date(t.closed.ts) : L.now();
    const r = readTest(t, at, state.currency);
    if (t.closed) {
      r.verdict = t.closed.verdict;
      r.early = t.closed.early;
    }
    if (flags.json) return write(JSON.stringify({ closed: Boolean(t.closed), ...strip(r) }));
    printRead(t, r);
  },

  close(argv) {
    const { flags, positional } = parseArgs(argv, { known: ['decision', 'note'], bool: ['abandon'] });
    const { dir, state } = loadState(flags);
    const t = getTest(state, positional[0]);
    if (t.closed) throw new CliError(`${t.id} is already closed.`);
    const r = readTest(t, L.now(), state.currency);
    let verdict = r.verdict;
    let reason = r.reason;
    if (verdict === 'TOO_EARLY') {
      if (!flags.abandon) {
        throw new CliError(`${t.id} is still running. ${r.headline} Record more results, or close it unfinished with --abandon.`);
      }
      verdict = 'INCONCLUSIVE';
      reason = 'abandoned';
    }
    const data = {
      id: t.id,
      verdict,
      early: Boolean(r.early),
      reason,
      n: t.n,
      x: t.x,
      spend: t.spend,
      rate: r.rate ?? null,
      ciLo: r.ciLo ?? null,
      ciHi: r.ciHi ?? null,
      decision: flags.decision || null,
      note: flags.note || null,
    };
    const e = L.append(dir, 'close', data);
    if (flags.json) return write(JSON.stringify({ ok: true, entry: e.seq, ...data }));
    const word = verdict === 'INCONCLUSIVE' && reason === 'abandoned' ? 'INCONCLUSIVE (abandoned before the planned sample)' : verdict;
    write(`Closed ${t.id}: ${word}${r.early ? ' (called early)' : ''}`);
    write(wrap(r.headline, 78, '  '));
    write(wrap(`Next: ${reason === 'abandoned' ? 'An abandoned test proves nothing either way. If the idea still matters, lock a test you can finish.' : r.next}`, 78, '  '));
    write('  Run "sellfirst report" to refresh the evidence page.');
  },

  status(argv) {
    const { flags } = parseArgs(argv, {});
    const { doc, state } = loadState(flags);
    const lad = L.ladder(state);
    const check = L.verify(doc);
    const reads = {};
    for (const id of state.order) {
      const t = state.tests[id];
      const r = readTest(t, t.closed ? new Date(t.closed.ts) : L.now(), state.currency);
      if (t.closed) {
        r.verdict = t.closed.verdict;
        r.early = t.closed.early;
      }
      reads[id] = r;
    }
    if (flags.json) {
      return write(JSON.stringify({
        name: state.name,
        claim: state.claim ? { version: state.claim.version, sentence: claimSentence(state.claim), channel: state.claim.channel } : null,
        ladder: lad,
        tests: state.order.map((id) => ({ id, claimVersion: state.tests[id].claimVersion, closed: Boolean(state.tests[id].closed), ...strip(reads[id]) })),
        integrity: check,
      }));
    }
    write(`${state.name}${state.owner ? `  (kept by ${state.owner})` : ''}`);
    if (state.claim) {
      write(wrap(`Claim v${state.claim.version}: ${claimSentence(state.claim)}`, 78));
      write(wrap(`Reach: ${state.claim.channel}`, 78));
    } else {
      write('No claim yet. Start with: sellfirst claim ...');
    }
    write('');
    for (const code of ['E4', 'E3', 'E2', 'E1']) {
      const rung = lad.rungs[code];
      const status = code === 'E1'
        ? rung.status === 'passed' ? 'clear to test' : rung.status === 'killed' ? 'killed at the desk' : 'not done'
        : { passed: 'passed', killed: 'killed', inconclusive: 'inconclusive', open: 'running', untested: 'not tested' }[rung.status];
      write(`  ${code} ${L.RUNG_NAMES[code].padEnd(5)} ${status.padEnd(18)} ${rung.tests.join(', ')}`.trimEnd());
    }
    write(`  Highest rung passed: ${lad.validated ? `${lad.validated} (${L.RUNG_NAMES[lad.validated]}).` : 'none. This idea is at E0 (opinion).'}`);
    if (state.order.length) {
      write('');
      for (const id of state.order) {
        const t = state.tests[id];
        const r = reads[id];
        const obs = t.kind === 'count' ? `${int(t.x)} commitments` : t.n ? `${int(t.x)} of ${int(t.n)} = ${pct(t.x / t.n)}` : 'no data';
        const old = t.claimVersion !== lad.version ? `  [claim v${t.claimVersion}]` : '';
        write(`  ${id.padEnd(14)} ${(t.closed ? 'closed' : 'open').padEnd(7)} ${r.verdict.replace('_', ' ').padEnd(13)} ${obs}  (${linesText(t)})${old}`);
      }
    }
    write('');
    write(check.ok ? `Ledger: ${entries(check.events)}, chain intact, head ${check.head.slice(0, 16)}` : `Ledger: CHAIN BROKEN at entry ${check.brokenAt} (${check.reason})`);
  },

  compare(argv) {
    const { flags } = parseArgs(argv, { known: ['a', 'b'] });
    const parse = (v, name) => {
      const m = /^(\d+)\s*\/\s*(\d+)$/.exec(String(v || ''));
      if (!m) throw new CliError(`${name} must look like 12/200 (successes/trials)`);
      const x = Number(m[1]);
      const n = Number(m[2]);
      if (n < 1 || x > n) throw new CliError(`${name}: successes cannot exceed trials`);
      return { x, n };
    };
    const a = parse(flags.a, '--a');
    const b = parse(flags.b, '--b');
    const p = probBBeatsA(a.x, a.n, b.x, b.n);
    const ca = wilson(a.x, a.n, 0.9);
    const cb = wilson(b.x, b.n, 0.9);
    const call = p >= 0.95 ? 'B is better' : p <= 0.05 ? 'A is better' : 'no reliable difference';
    if (flags.json) return write(JSON.stringify({ a: { ...a, rate: a.x / a.n, ...ca }, b: { ...b, rate: b.x / b.n, ...cb }, probBBeatsA: p, call }));
    write(`A  ${int(a.x)} of ${int(a.n)} = ${pct(a.x / a.n)}   (90% interval ${pct(ca.lo)} to ${pct(ca.hi)})`);
    write(`B  ${int(b.x)} of ${int(b.n)} = ${pct(b.x / b.n)}   (90% interval ${pct(cb.lo)} to ${pct(cb.hi)})`);
    write(`Chance B's true rate is higher than A's: ${prob(p)}. Call: ${call}.`);
    if (call === 'no reliable difference') write('  With samples this size the gap is inside the noise. Do not pick a winner from it.');
  },

  page(argv) {
    const { flags, positional } = parseArgs(argv, { known: ['config', 'out'], bool: ['init', 'force'] });
    const dir = dirOf(flags);
    const id = positional[0];
    if (!id || !slugOk(id)) throw new CliError('give the test id the page belongs to, for example: sellfirst page smoke-1 --init');
    const configPath = resolve(flags.config || join(dir, 'pages', id, 'page.json'));
    if (flags.init) {
      if (existsSync(configPath) && !flags.force) throw new CliError(`${configPath} already exists. Use --force to overwrite it.`);
      let state = { name: null, claim: null, tests: {} };
      if (L.exists(dir)) state = L.derive(L.load(dir));
      const cfg = starterConfig(state, state.tests[id] || { id, type: 'page' });
      mkdirSync(dirname(configPath), { recursive: true });
      writeFileSync(configPath, `${JSON.stringify(cfg, null, 2)}\n`);
      if (flags.json) return write(JSON.stringify({ ok: true, config: configPath }));
      write(`Starter config written to ${configPath}`);
      write(wrap('Rewrite the copy in the customer\'s words, set contactEmail and form.endpoint, then run:', 78, '  '));
      write(`  sellfirst page ${id}`);
      return;
    }
    if (!existsSync(configPath)) throw new CliError(`no page config at ${configPath}. Create one with: sellfirst page ${id} --init`);
    let cfg;
    try {
      cfg = JSON.parse(readFileSync(configPath, 'utf8'));
    } catch (e) {
      throw new CliError(`${configPath} is not valid JSON: ${e.message}`);
    }
    const { errors, warnings } = validatePage(cfg);
    if (errors.length) throw new CliError(`page config has problems:\n  - ${errors.join('\n  - ')}`);
    const outPath = resolve(flags.out || join(dirname(configPath), 'index.html'));
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, renderPage(cfg));
    if (flags.json) return write(JSON.stringify({ ok: true, page: outPath, warnings }));
    write(`Page built: ${outPath}`);
    for (const w of warnings) write(wrap(`Warning: ${w}`, 78, '  '));
    write(wrap('Open it in a browser before it goes anywhere. Publishing it and sending traffic are the founder\'s call.', 78, '  '));
  },

  report(argv) {
    const { flags } = parseArgs(argv, { known: ['out'] });
    const { dir, doc, state } = loadState(flags);
    const outDir = resolve(flags.out || dir);
    mkdirSync(outDir, { recursive: true });
    const at = L.now();
    const files = {
      html: join(outDir, 'report.html'),
      markdown: join(outDir, 'EVIDENCE.md'),
      badge: join(outDir, 'badge.svg'),
    };
    writeFileSync(files.html, renderHtml(doc, state, at));
    writeFileSync(files.markdown, renderMarkdown(doc, state, at));
    writeFileSync(files.badge, renderBadge(badgeFor(L.ladder(state))));
    if (flags.json) return write(JSON.stringify({ ok: true, ...files }));
    write(`Report written:\n  ${files.html}\n  ${files.markdown}\n  ${files.badge}`);
  },

  badge(argv) {
    const { flags } = parseArgs(argv, { known: ['out'] });
    const { dir, state } = loadState(flags);
    const file = resolve(flags.out || join(dir, 'badge.svg'));
    const b = badgeFor(L.ladder(state));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderBadge(b));
    if (flags.json) return write(JSON.stringify({ ok: true, badge: file, ...b }));
    write(`Badge written: ${file}  (${b.label}: ${b.value})`);
  },

  verify(argv) {
    const { flags } = parseArgs(argv, {});
    const { doc } = loadState(flags);
    const check = L.verify(doc);
    if (flags.json) write(JSON.stringify(check));
    else if (check.ok) write(`Chain intact: ${entries(check.events)}, head ${check.head.slice(0, 16)}.`);
    else write(`CHAIN BROKEN at entry ${check.brokenAt}: ${check.reason}. Restore the ledger from git.`);
    if (!check.ok) process.exitCode = 2;
  },

  note(argv) {
    const { flags, positional } = parseArgs(argv, { known: ['text'] });
    const { dir } = loadState(flags);
    const text = (flags.text || positional.join(' ')).trim();
    if (!text) throw new CliError('give the note text');
    const e = L.append(dir, 'note', { text });
    if (flags.json) return write(JSON.stringify({ ok: true, entry: e.seq }));
    write(`Note added as entry ${e.seq}.`);
  },
};

function strip(r) {
  const { lines, ...rest } = r;
  return { ...rest, detail: lines };
}

export function main(argv) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') return write(HELP);
  if (cmd === 'version' || cmd === '--version' || cmd === '-v') return write(VERSION);
  const fn = commands[cmd];
  if (!fn) throw new CliError(`unknown command "${cmd}". Run "sellfirst help".`);
  if (rest.includes('--help') || rest.includes('-h')) return write(HELP);
  return fn(rest);
}

function isMain() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  // A reader that stops early (sellfirst status | head) is not an error.
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE' || e.code === 'EOF') process.exit(0);
    throw e;
  });
  try {
    main(process.argv.slice(2));
  } catch (e) {
    if (e instanceof CliError || e instanceof UsageError || e instanceof EconError || e instanceof L.LedgerError || e instanceof PageError || e instanceof RangeError) {
      process.stderr.write(`sellfirst: ${e.message}\n`);
      process.exitCode = e.code || 1;
    } else {
      throw e;
    }
  }
}
