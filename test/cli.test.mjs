// End-to-end tests: the real CLI, a real ledger on disk, fixed dates.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../skills/sellfirst/scripts/sellfirst.mjs', import.meta.url));

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'sellfirst-cli-'));
  let clock = '2026-11-01T09:00:00Z';
  const run = (args, { at } = {}) => {
    if (at) clock = at;
    const r = spawnSync(process.execPath, [CLI, ...args, '--dir', dir], {
      encoding: 'utf8',
      env: { ...process.env, SELLFIRST_NOW: clock },
    });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const ok = (args, opts) => {
    const r = run(args, opts);
    assert.equal(r.code, 0, `expected success for "${args.join(' ')}": ${r.err}`);
    return r.out;
  };
  const json = (args, opts) => JSON.parse(ok([...args, '--json'], opts));
  const fail = (args, pattern, opts) => {
    const r = run(args, opts);
    assert.notEqual(r.code, 0, `expected failure for "${args.join(' ')}"`);
    assert.match(r.err, pattern);
    return r;
  };
  return { dir, run, ok, json, fail, done: () => rmSync(dir, { recursive: true, force: true }) };
}

const CLAIM = ['claim', '--customer', 'Independent gym owners', '--problem', 'lose members who want nutrition help',
  '--alternative', 'sending them elsewhere', '--offer', 'branded meal plans', '--price', '$149 a month', '--channel', 'direct email'];
const LOCK = ['lock', '--id', 'smoke-1', '--type', 'page', '--hypothesis', 'Owners will join the list', '--unit', 'a visitor from the ad',
  '--success', 'submitted the form', '--kill', '4%', '--pass', '9%', '--deadline', '2026-11-30', '--rationale', 'from the math'];

test('help and version', () => {
  const s = sandbox();
  try {
    assert.match(s.ok(['help']), /Lock the test before you see the data/);
    assert.match(s.ok(['version']), /^\d+\.\d+\.\d+\n$/);
    s.fail(['frobnicate'], /unknown command/);
  } finally {
    s.done();
  }
});

test('the order of work is enforced', () => {
  const s = sandbox();
  try {
    s.fail(['status'], /Run "sellfirst init" first/);
    s.ok(['init', '--name', 'Platewise']);
    s.fail(['init', '--name', 'Again'], /already exists/);
    s.fail(LOCK, /set the claim first/);
    s.fail(['desk', '--verdict', 'proceed'], /set the claim first/);
    s.fail(['claim', '--customer', 'x'], /--problem is required/);
    s.ok(CLAIM);
    s.fail(CLAIM, /--why is required/, {});
    assert.match(s.ok(['status']), /Highest rung passed: none\. This idea is at E0/);
  } finally {
    s.done();
  }
});

test('a full test: lock, record, verdict, close', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Platewise', '--owner', 'Old Port']);
    s.ok(CLAIM);
    const desk = s.ok(['desk', '--verdict', 'proceed', '--finding', 'Owners already buy add-ons :: https://example.com/a', '--finding', 'No local competitor found']);
    assert.match(desk, /2 findings, 1 without a source/);

    const locked = s.json(LOCK, { at: '2026-11-02T09:00:00Z' });
    assert.equal(locked.test.minSample, 84);
    assert.equal(locked.test.kill, 0.04);
    assert.equal(locked.test.rung, 'E3');
    assert.ok(locked.test.plan.falsePass <= 0.05 && locked.test.plan.falseKill <= 0.05);
    assert.match(locked.hash, /^[0-9a-f]{64}$/);

    s.fail(LOCK, /already locked/);
    s.fail(['record', 'smoke-1', '--n', '10', '--x', '11'], /cannot exceed trials/);
    s.fail(['record', 'smoke-1', '--x', '1'], /--n is required/);
    s.fail(['record', 'nope', '--n', '1', '--x', '0'], /no test called "nope"/);

    let r = s.json(['record', 'smoke-1', '--n', '40', '--x', '3', '--spend', '60'], { at: '2026-11-05T09:00:00Z' });
    assert.equal(r.verdict, 'TOO_EARLY');
    s.fail(['close', 'smoke-1'], /still running/);
    s.fail(['record', 'smoke-1', '--n', '30', '--x', '3'], /lower than the last ones/);

    r = s.json(['record', 'smoke-1', '--add-n', '50', '--add-x', '6', '--spend', '135'], { at: '2026-11-09T09:00:00Z' });
    assert.equal(r.n, 90);
    assert.equal(r.x, 9);
    assert.equal(r.verdict, 'PASS');
    assert.ok(Math.abs(r.costPerSuccess - 15) < 1e-9);

    // the default test is the only open one
    assert.match(s.ok(['verdict']), /smoke-1: PASS/);
    const closed = s.json(['close', 'smoke-1', '--decision', 'Ask for deposits'], { at: '2026-11-09T10:00:00Z' });
    assert.equal(closed.verdict, 'PASS');
    s.fail(['record', 'smoke-1', '--n', '100', '--x', '9'], /is closed/);
    s.fail(['amend', 'smoke-1', '--field', 'pass', '--to', '5%', '--reason', 'x'], /closed and cannot be amended/);
    s.fail(['close', 'smoke-1'], /already closed/);

    const status = s.json(['status']);
    assert.equal(status.ladder.validated, 'E3');
    assert.equal(status.ladder.rungs.E1.status, 'passed');
    assert.equal(status.tests[0].verdict, 'PASS');
    assert.equal(status.integrity.ok, true);
    assert.equal(status.integrity.events, 7);
  } finally {
    s.done();
  }
});

test('hit and miss record one trial at a time (interviews)', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    const locked = s.json(['lock', '--id', 'talks-1', '--type', 'interview', '--hypothesis', 'They already pay for a workaround',
      '--unit', 'one owner interviewed', '--success', 'described paying for a workaround in the last six months',
      '--kill', '30%', '--pass', '60%', '--deadline', '2026-11-20', '--rationale', 'judgement: most must already be spending']);
    assert.equal(locked.test.rung, 'E2');
    assert.equal(locked.test.minSample, 11);
    for (const flag of ['--hit', '--hit', '--miss', '--hit', '--hit', '--hit', '--miss', '--hit']) s.ok(['record', 'talks-1', flag]);
    const r = s.json(['verdict', 'talks-1']);
    assert.equal(r.n, 8);
    assert.equal(r.x, 6);
    assert.equal(r.verdict, 'TOO_EARLY');
    s.fail(['record', 'talks-1', '--hit', '--miss'], /cannot be both/);
    s.ok(['record', 'talks-1', '--hit']);
    const early = s.json(['verdict', 'talks-1']);
    assert.equal(early.verdict, 'PASS', '7 of the 7 needed at n = 11 are in');
    assert.equal(early.early, true);
  } finally {
    s.done();
  }
});

test('an underpowered sample is allowed, and put on the record', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    const out = s.ok(['lock', '--id', 'talks-1', '--type', 'interview', '--hypothesis', 'h', '--unit', 'u', '--success', 's',
      '--kill', '30%', '--pass', '60%', '--min-sample', '5', '--deadline', '2026-11-20', '--rationale', 'r']);
    assert.match(out, /smaller than the 11 the lines call for/);
    assert.match(out, /no desk check is recorded/);
  } finally {
    s.done();
  }
});

test('count tests', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    s.fail(['lock', '--id', 'pre-1', '--type', 'preorder', '--count', '--hypothesis', 'h', '--unit', 'u', '--success', 's',
      '--kill', '3', '--pass', '3', '--deadline', '2026-11-20', '--rationale', 'r'], /--kill must be below --pass/);
    const locked = s.json(['lock', '--id', 'pre-1', '--type', 'preorder', '--count', '--hypothesis', 'h', '--unit', 'u', '--success', 's',
      '--kill', '0', '--pass', '3', '--deadline', '2026-11-20', '--rationale', 'r']);
    assert.equal(locked.test.kind, 'count');
    assert.equal(locked.test.rung, 'E4');
    assert.equal(s.json(['record', 'pre-1', '--x', '1']).verdict, 'TOO_EARLY');
    const late = s.json(['verdict', 'pre-1'], { at: '2026-11-21T09:00:00Z' });
    assert.equal(late.verdict, 'INCONCLUSIVE');
    s.fail(['amend', 'pre-1', '--field', 'min-sample', '--to', '5', '--reason', 'x'], /no sample size/);
  } finally {
    s.done();
  }
});

test('amendments are recorded, and marked when they follow data', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    s.ok(LOCK);
    const before = s.json(['amend', 'smoke-1', '--field', 'deadline', '--to', '2026-12-05', '--reason', 'list not ready']);
    assert.equal(before.afterData, false);
    s.ok(['record', 'smoke-1', '--n', '84', '--x', '6']);
    assert.equal(s.json(['verdict', 'smoke-1']).verdict, 'INCONCLUSIVE');
    s.fail(['amend', 'smoke-1', '--field', 'pass', '--to', '3%', '--reason', 'x'], /kill line must stay below/);
    s.fail(['amend', 'smoke-1', '--field', 'pass', '--to', '7%'], /--reason is required/);
    s.fail(['amend', 'smoke-1', '--field', 'colour', '--to', 'red', '--reason', 'x'], /--field must be one of/);
    const after = s.json(['amend', 'smoke-1', '--field', 'pass', '--to', '7%', '--reason', 'I want it to pass']);
    assert.equal(after.afterData, true);
    assert.equal(after.from, 0.09);
    assert.ok(after.plan.falsePass > 0);
    const r = s.json(['verdict', 'smoke-1']);
    assert.equal(r.verdict, 'PASS');
    assert.equal(r.amendedAfterData, true);
    s.ok(['report']);
    const html = readFileSync(join(s.dir, 'report.html'), 'utf8');
    assert.match(html, /after data had been recorded/);
    assert.match(html, /I want it to pass/);
  } finally {
    s.done();
  }
});

test('the planned sample is the finish line', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    const locked = s.json(LOCK);
    assert.equal(locked.test.deadlineAt, '2026-11-30T23:59:59.999Z');
    assert.equal(s.json(['record', 'smoke-1', '--n', '84', '--x', '6']).verdict, 'INCONCLUSIVE');
    s.fail(['record', 'smoke-1', '--n', '120', '--x', '11'], /already has its planned sample/);
    // spend can still be added, and mistakes corrected
    s.ok(['record', 'smoke-1', '--n', '84', '--x', '6', '--spend', '120']);
    s.ok(['record', 'smoke-1', '--n', '85', '--x', '6', '--correction', 'one visitor was missing from the export']);
    // one extension, sized before anyone looks again
    const first = s.ok(['amend', 'smoke-1', '--field', 'min-sample', '--to', '170', '--reason', 'One extension after an inconclusive read']);
    assert.doesNotMatch(first, /fishing/);
    assert.equal(s.json(['record', 'smoke-1', '--n', '120', '--x', '11']).verdict, 'TOO_EARLY');
    assert.equal(s.json(['record', 'smoke-1', '--n', '170', '--x', '16']).verdict, 'PASS');
    s.fail(['record', 'smoke-1', '--n', '171', '--x', '16'], /already has its planned sample/);
    const second = s.ok(['amend', 'smoke-1', '--field', 'min-sample', '--to', '300', '--reason', 'more']);
    assert.match(second, /change number 2/);
    assert.match(second, /fishing/);
  } finally {
    s.done();
  }
});

test('results entered after the deadline are marked', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    s.ok(LOCK); // deadline 2026-11-30
    const onTime = s.json(['record', 'smoke-1', '--n', '30', '--x', '2'], { at: '2026-11-30T20:00:00Z' });
    assert.equal(onTime.afterDeadline, false);
    const late = s.run(['record', 'smoke-1', '--n', '60', '--x', '4'], { at: '2026-12-02T09:00:00Z' });
    assert.equal(late.code, 0);
    assert.match(late.out, /INCONCLUSIVE/);
    assert.match(late.out, /Entered after the deadline \(30 Nov 2026\)/);
    s.ok(['report']);
    assert.match(readFileSync(join(s.dir, 'EVIDENCE.md'), 'utf8'), /Entered after the deadline\./);
    assert.match(readFileSync(join(s.dir, 'report.html'), 'utf8'), /some results were entered after the deadline/);
    // moving a deadline is an amendment like any other
    s.fail(['amend', 'smoke-1', '--field', 'deadline', '--to', '2026-11-15', '--reason', 'x'], /new deadline is in the past/);
    const moved = s.json(['amend', 'smoke-1', '--field', 'deadline', '--to', '2026-12-10', '--reason', 'ads were paused for a week']);
    assert.equal(moved.deadlineAt, '2026-12-10T23:59:59.999Z');
    assert.equal(moved.afterData, true);
    assert.equal(s.json(['verdict', 'smoke-1']).verdict, 'TOO_EARLY');
  } finally {
    s.done();
  }
});

test('a correction is the only way to lower a total', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    s.ok(LOCK);
    s.ok(['record', 'smoke-1', '--n', '50', '--x', '5']);
    const r = s.json(['record', 'smoke-1', '--n', '48', '--x', '4', '--correction', 'two test submissions were mine']);
    assert.equal(r.n, 48);
    const md = (s.ok(['report']), readFileSync(join(s.dir, 'EVIDENCE.md'), 'utf8'));
    assert.match(md, /Correction: two test submissions were mine/);
  } finally {
    s.done();
  }
});

test('abandoning a test closes it as inconclusive', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    s.ok(LOCK);
    s.ok(['record', 'smoke-1', '--n', '20', '--x', '1']);
    const c = s.json(['close', 'smoke-1', '--abandon', '--note', 'ran out of patience']);
    assert.equal(c.verdict, 'INCONCLUSIVE');
    assert.equal(c.reason, 'abandoned');
    assert.equal(s.json(['status']).ladder.validated, null);
  } finally {
    s.done();
  }
});

test('input validation', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Idea']);
    s.ok(CLAIM);
    const base = (over) => {
      const a = [...LOCK];
      for (const [k, v] of Object.entries(over)) a[a.indexOf(k) + 1] = v;
      return a;
    };
    s.fail(base({ '--kill': '9%', '--pass': '4%' }), /--kill must be below --pass/);
    s.fail(base({ '--kill': '4' }), /between 0 and 1/);
    s.fail(base({ '--pass': '1' }), /could mean 1% or 100%/);
    s.fail(base({ '--deadline': '30/11/2026' }), /must look like 2027-01-31/);
    s.fail(base({ '--deadline': '2026-02-31' }), /not a real date/);
    s.fail(base({ '--deadline': '2026-10-01' }), /in the past/);
    s.fail(base({ '--id': 'Smoke Test' }), /lowercase letters, digits and hyphens/);
    s.fail(base({ '--type': 'vibes' }), /--type must be one of/);
    s.fail([...LOCK, '--colour', 'red'], /unknown option --colour/);
    s.fail(['lock', '--id'], /needs a value/);
    s.fail(['lock', '--id', 'c-1', '--type', 'custom', '--hypothesis', 'h', '--unit', 'u', '--success', 's', '--kill', '4%', '--pass', '9%',
      '--deadline', '2026-11-30', '--rationale', 'r'], /--rung must be E2, E3 or E4/);
    s.fail(['desk', '--verdict', 'maybe'], /proceed or kill/);
  } finally {
    s.done();
  }
});

test('math, plan and compare', () => {
  const s = sandbox();
  try {
    const m = s.json(['math', '--price', '149', '--margin', '85%', '--months', '14', '--cost-per-trial', '2.80', '--downstream-base', '8%', '--downstream-best', '20%']);
    assert.equal(m.verdict, 'testable');
    assert.equal(m.plan.n, 129);
    assert.ok(Math.abs(m.plan.testCost - 361.2) < 1e-9);
    const dead = s.ok(['math', '--price', '6', '--margin', '70%', '--months', '4', '--cost-per-trial', '0.90', '--downstream-base', '15%', '--downstream-best', '35%']);
    assert.match(dead, /Not worth a demand test yet/);
    assert.doesNotMatch(dead, /Sample/);
    s.fail(['math', '--price', '10'], /downstream-base and downstream-best/);
    const p = s.json(['plan', '--kill', '4%', '--pass', '9%']);
    assert.equal(p.n, 84);
    s.fail(['plan', '--kill', '9%', '--pass', '4%'], /--kill must be below --pass/);
    assert.doesNotMatch(s.ok(['plan', '--kill', '4%', '--pass', '9%']), /leaves no room for a miscount/);
    assert.match(s.ok(['plan', '--kill', '28%', '--pass', '70%']), /leaves no room for a miscount/);
    const high = s.ok(['math', '--price', '6', '--margin', '80%', '--months', '8', '--cost-per-trial', '0.90', '--downstream-base', '10%', '--downstream-best', '25%']);
    assert.match(high, /very high bar/);
    assert.match(high, /leaves no room for a miscount/);
    for (const line of high.split('\n')) assert.ok(line.length <= 100, `line too long for a terminal: ${line}`);
    const c = s.json(['compare', '--a', '12/200', '--b', '21/205']);
    assert.equal(c.call, 'no reliable difference');
    assert.equal(s.json(['compare', '--a', '5/200', '--b', '30/200']).call, 'B is better');
    s.fail(['compare', '--a', '12', '--b', '3/4'], /must look like 12\/200/);
  } finally {
    s.done();
  }
});

test('report, badge and verify', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Tea & <Scones>', '--owner', 'Old Port']);
    s.ok(CLAIM);
    assert.match(s.ok(['badge']), /evidence: E0 opinion/);
    s.ok(LOCK);
    s.ok(['record', 'smoke-1', '--n', '90', '--x', '9']);
    s.ok(['close', 'smoke-1']);
    s.ok(['note', 'A plain note with <b>markup</b> in it']);
    const files = s.json(['report']);
    for (const f of [files.html, files.markdown, files.badge]) assert.ok(existsSync(f), f);
    const html = readFileSync(files.html, 'utf8');
    assert.match(html, /Tea &amp; &lt;Scones&gt;/);
    assert.doesNotMatch(html, /<b>markup<\/b>/, 'ledger text is escaped');
    assert.match(html, /chain intact/);
    assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)[^"'\s]*\.(js|css|woff2?)/, 'no external assets');
    assert.match(readFileSync(files.badge, 'utf8'), /E3 did/);
    assert.match(readFileSync(files.markdown, 'utf8'), /Highest rung passed for claim v1: \*\*E3 \(did\)\*\*/);
    assert.match(s.ok(['verify']), /Chain intact: 6 entries/);

    const file = join(s.dir, 'ledger.json');
    writeFileSync(file, readFileSync(file, 'utf8').replace('"pass": 0.09', '"pass": 0.02'));
    const v = s.run(['verify']);
    assert.equal(v.code, 2);
    assert.match(v.out, /CHAIN BROKEN at entry 3/);
    s.fail(['note', 'more'], /integrity check/);
    s.ok(['report']);
    assert.match(readFileSync(files.html, 'utf8'), /The chain is broken at entry 3/);
  } finally {
    s.done();
  }
});

test('page: init from the claim, then build', () => {
  const s = sandbox();
  try {
    s.ok(['init', '--name', 'Platewise']);
    s.ok(CLAIM);
    s.ok(LOCK);
    s.fail(['page', 'smoke-1'], /no page config/);
    s.ok(['page', 'smoke-1', '--init']);
    s.fail(['page', 'smoke-1', '--init'], /already exists/);
    const cfgPath = join(s.dir, 'pages', 'smoke-1', 'page.json');
    const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
    assert.equal(cfg.brand, 'Platewise');
    assert.equal(cfg.testId, 'smoke-1');
    assert.equal(cfg.mode, 'waitlist');
    assert.equal(cfg.audience, 'For Independent gym owners');
    s.fail(['page', 'smoke-1'], /contactEmail is required/);
    cfg.contactEmail = 'hello@example.com';
    writeFileSync(cfgPath, JSON.stringify(cfg));
    const built = s.json(['page', 'smoke-1']);
    assert.ok(built.warnings.some((w) => /preview/.test(w)));
    const html = readFileSync(built.page, 'utf8');
    assert.match(html, /data-sf="form"/);
    assert.match(html, /Preview only/);
  } finally {
    s.done();
  }
});

test('a reader that stops early is not an error', { skip: process.platform === 'win32' }, async () => {
  // the same thing as `sellfirst math ... | head -1`: the pipe closes before the output is finished
  const child = spawn(
    process.execPath,
    [CLI, 'math', '--price', '149', '--margin', '85%', '--months', '14', '--cost-per-trial', '2.80', '--downstream-base', '8%', '--downstream-best', '20%'],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  child.stdout.destroy();
  let err = '';
  child.stderr.on('data', (d) => { err += d; });
  const code = await new Promise((done) => child.on('close', done));
  assert.equal(code, 0, err);
  assert.equal(err, '');
});
