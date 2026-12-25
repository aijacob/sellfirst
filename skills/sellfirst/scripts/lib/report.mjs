// sellfirst report: one self-contained HTML page (no external requests) and a
// Markdown summary, both rebuilt from the ledger. The page is laid out like a
// ledger sheet: a date margin behind a double rule, entries in order.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ladder, verify, RUNG_NAMES, TEST_TYPES } from './ledger.mjs';
import { readTest } from './verdict.mjs';
import { pct, money, int, niceDate, entries, escapeHtml as h } from './format.mjs';

export { niceDate };

const HERE = dirname(fileURLToPath(import.meta.url));
const FONT = join(HERE, '..', '..', 'assets', 'fonts', 'besley-latin-700-normal.woff2');
function niceTime(ts) {
  const d = new Date(ts);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
}

export function claimSentence(c) {
  if (!c) return 'No claim set yet.';
  if (c.sentence) return c.sentence;
  return `${c.customer} who ${c.problem} will pay ${c.price} for ${c.offer} instead of ${c.alternative}.`;
}

/** End a fragment with exactly one full stop. */
function stop(text) {
  const t = String(text ?? '').trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function line(test, v) {
  return test.kind === 'count' ? int(v) : pct(v);
}

const VERDICT_WORD = { PASS: 'Pass', KILL: 'Kill', INCONCLUSIVE: 'Inconclusive', TOO_EARLY: 'Too early' };
const VERDICT_MARK = { PASS: '\u2713', KILL: '\u2715', INCONCLUSIVE: '~', TOO_EARLY: '\u2026' };
function fieldName(f) {
  return { minSample: 'planned sample', kill: 'kill line', pass: 'pass line' }[f] || f;
}

const RUNG_STATUS_WORD = {
  passed: 'passed',
  killed: 'killed',
  inconclusive: 'inconclusive',
  open: 'running',
  untested: 'not tested',
};

/** Describe one ledger event in a sentence. Shared by HTML and Markdown. */
export function describeEvent(e, state) {
  const d = e.data || {};
  const cur = state.currency || '$';
  switch (e.type) {
    case 'init':
      return `Ledger opened for ${d.name || 'an untitled idea'}${d.owner ? `, kept by ${d.owner}` : ''}.`;
    case 'claim': {
      const version = state.claims.find((c) => c.seq === e.seq)?.version;
      return `Claim v${version}: ${claimSentence(d)}${d.channel ? ` Reach: ${stop(d.channel)}` : ''}${d.why ? ` Why it changed: ${stop(d.why)}` : ''}`;
    }
    case 'desk':
      return `Desk check: ${d.verdict === 'kill' ? 'killed at the desk' : 'clear to test'}.${d.summary ? ` ${stop(d.summary)}` : ''}${d.riskiest ? ` Riskiest assumption: ${stop(d.riskiest)}` : ''}`;
    case 'lock': {
      const t = d;
      const lines = t.kind === 'count'
        ? `kill at ${int(t.kill)} or fewer, pass at ${int(t.pass)} or more`
        : `kill at ${pct(t.kill)} or below, pass at ${pct(t.pass)} or above, planned sample ${int(t.minSample)}`;
      return `Locked ${t.id} (${TEST_TYPES[t.type]?.label || t.type}, ${t.rung} ${RUNG_NAMES[t.rung]}): ${lines}, deadline ${niceDate(t.deadline)}${t.budget != null ? `, budget ${money(t.budget, cur)}` : ''}.`;
    }
    case 'record': {
      const t = state.tests[d.id];
      const what = t && t.kind === 'count' ? `${int(d.x)} commitments` : `${int(d.x)} of ${int(d.n)}`;
      return `${d.id}: ${what}${d.spend != null ? `, spend ${money(d.spend, cur)}` : ''}.${d.afterDeadline ? ' Entered after the deadline.' : ''}${d.correction ? ` Correction: ${stop(d.correction)}` : ''}${d.note ? ` ${stop(d.note)}` : ''}`;
    }
    case 'amend': {
      const t = state.tests[d.id];
      const fmt = (v) => (['kill', 'pass'].includes(d.field) && t ? line(t, v) : d.field === 'deadline' ? niceDate(v) : String(v));
      return `Amended ${d.id}: ${fieldName(d.field)} changed from ${fmt(d.from)} to ${fmt(d.to)}${d.afterData ? ', after data had been recorded' : ', before any data'}. Reason: ${stop(d.reason)}`;
    }
    case 'close':
      return `Closed ${d.id}: ${VERDICT_WORD[d.verdict] || d.verdict}${d.early ? ' (called early)' : ''}.${d.decision ? ` Decision: ${stop(d.decision)}` : ''}${d.note ? ` ${stop(d.note)}` : ''}`;
    case 'note':
      return stop(d.text || '');
    default:
      return e.type;
  }
}

function testRead(test, state, nowDate) {
  if (test.closed) {
    // A closed test keeps the read it was closed with.
    const live = readTest(test, new Date(test.closed.ts), state.currency);
    return { ...live, verdict: test.closed.verdict, early: test.closed.early, final: true };
  }
  return { ...readTest(test, nowDate, state.currency), final: false };
}

function meterSvg(test, r, W = 640, narrow = false) {
  const padL = 2;
  const padR = 2;
  const trackY = 46;
  const isCount = test.kind === 'count';
  const value = isCount ? test.x : r.rate ?? 0;
  const hi = isCount ? value : r.ciHi ?? value;
  let max = Math.max(test.pass * 1.55, hi * 1.12, value * 1.2, test.pass + (test.pass - test.kill));
  if (!isCount) max = Math.min(1, max);
  if (isCount) max = Math.max(1, Math.ceil(max));
  const sx = (v) => padL + (Math.max(0, Math.min(v, max)) / max) * (W - padL - padR);
  const fmt = (v) => (isCount ? int(v) : pct(v));
  const cls = r.verdict === 'PASS' ? 'good' : r.verdict === 'KILL' ? 'bad' : 'plain';
  const label = (x, y, text, extra = '') => {
    const end = x > W - (narrow ? 104 : 150);
    return `<text x="${(end ? x - 6 : x + 6).toFixed(1)}" y="${y}" text-anchor="${end ? 'end' : 'start'}"${extra}>${h(text)}</text>`;
  };
  const xk = sx(test.kill);
  const xp = sx(test.pass);
  const xv = sx(value);
  const parts = [];
  parts.push(`<rect class="m-track" x="${padL}" y="${trackY}" width="${W - padL - padR}" height="8" rx="4"/>`);
  if (test.n > 0 || isCount) {
    const w = Math.max(xv - padL, value > 0 ? 8 : 0);
    if (w > 0) {
      parts.push(`<rect class="m-bar m-${cls}" x="${padL}" y="${trackY}" width="${w.toFixed(1)}" height="8" rx="4"><title>Observed ${fmt(value)}</title></rect>`);
    }
    if (!isCount && r.ciLo !== undefined) {
      const a = sx(r.ciLo);
      const b = sx(r.ciHi);
      parts.push(`<g class="m-ci"><title>90% interval ${pct(r.ciLo)} to ${pct(r.ciHi)}</title><line x1="${a.toFixed(1)}" y1="${trackY + 15}" x2="${b.toFixed(1)}" y2="${trackY + 15}"/><line x1="${a.toFixed(1)}" y1="${trackY + 11}" x2="${a.toFixed(1)}" y2="${trackY + 19}"/><line x1="${b.toFixed(1)}" y1="${trackY + 11}" x2="${b.toFixed(1)}" y2="${trackY + 19}"/></g>`);
    }
  }
  parts.push(`<line class="m-ref" x1="${xp.toFixed(1)}" y1="6" x2="${xp.toFixed(1)}" y2="${trackY + 8}"/>`);
  const tail = (count, rate) => (narrow ? '' : isCount ? count : rate);
  parts.push(label(xp, 14, `pass line ${fmt(test.pass)}${tail(' or more', ' or above')}`, ' class="m-lab"'));
  parts.push(`<line class="m-ref" x1="${xk.toFixed(1)}" y1="22" x2="${xk.toFixed(1)}" y2="${trackY + 8}"/>`);
  parts.push(label(xk, 30, `kill line ${fmt(test.kill)}${tail(' or fewer', ' or below')}`, ' class="m-lab"'));
  if (test.n > 0 || isCount) {
    parts.push(label(Math.max(xv - 6, 0), trackY + 34, `observed ${fmt(value)}`, ' class="m-obs"'));
  }
  const alt = `Observed ${fmt(value)} against a kill line of ${fmt(test.kill)} and a pass line of ${fmt(test.pass)}.`;
  return `<svg class="meter ${narrow ? 'meter-narrow' : 'meter-wide'}" viewBox="0 0 ${W} 88" role="img" aria-label="${h(alt)}" preserveAspectRatio="xMinYMid meet">${parts.join('')}</svg>`;
}

function testHtml(test, state, nowDate) {
  const r = testRead(test, state, nowDate);
  const cur = state.currency || '$';
  const type = TEST_TYPES[test.type]?.label || test.type;
  const vclass = r.verdict === 'PASS' ? 'good' : r.verdict === 'KILL' ? 'bad' : 'wait';
  const defs = [
    ['One trial is', test.unit],
    ['A success is', test.success],
    ['Where the lines came from', test.rationale],
  ].filter(([, v]) => v);
  if (test.kind !== 'count' && test.plan) {
    defs.push([
      'Error rates at the planned sample',
      `A dead idea (true rate on the kill line) shows a pass ${pct(test.plan.falsePass)} of the time. A viable idea (true rate on the pass line) shows a kill ${pct(test.plan.falseKill)} of the time.`,
    ]);
  }
  const amendments = test.amendments
    .map((a) => {
      const fmt = (v) => (['kill', 'pass'].includes(a.field) ? line(test, v) : a.field === 'deadline' ? niceDate(v) : String(v));
      return `<li class="${a.afterData ? 'after' : ''}">${niceDate(a.ts)}: ${h(fieldName(a.field))} changed from ${h(fmt(a.from))} to ${h(fmt(a.to))}${a.afterData ? ', <strong>after data had been recorded</strong>' : ', before any data'}. ${h(stop(a.reason))}</li>`;
    })
    .join('');
  const status = r.final
    ? `Closed ${niceDate(test.closed.ts)}.${test.closed.decision ? ` Decision: ${h(stop(test.closed.decision))}` : ''}`
    : 'Still open. This is the current read, not a verdict.';
  return `
<article class="row test" id="t-${h(test.id)}">
  <div class="date">${niceDate(test.lockedAt, false)}<br><span>locked</span></div>
  <div class="body">
    <h3>${h(test.id)}</h3>
    <p class="kind">${h(type)}, rung ${h(test.rung)} (${h(RUNG_NAMES[test.rung])})</p>
    <p class="hyp">${h(test.hypothesis)}</p>
    <dl>${defs.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>
    <figure>
      ${meterSvg(test, r, 640, false)}${meterSvg(test, r, 330, true)}
      <figcaption>
        <p class="verdict v-${vclass}"><span class="mark" aria-hidden="true">${VERDICT_MARK[r.verdict]}</span> ${VERDICT_WORD[r.verdict]}${r.early ? ', called early' : ''}. <span class="headline">${h(r.headline)}</span></p>
        <ul class="facts">${r.lines.map((l) => `<li>${h(l)}</li>`).join('')}</ul>
        <p class="status">${status}</p>
      </figcaption>
    </figure>
    ${amendments ? `<div class="amend"><p>Amendments to this test</p><ul>${amendments}</ul></div>` : ''}
    <p class="lock">Locked ${niceDate(test.lockedAt)} at ${niceTime(test.lockedAt)}, entry ${test.lockSeq}, hash <code>${h(test.lockHash.slice(0, 16))}</code>${test.budget != null ? `, budget ${h(money(test.budget, cur))}` : ''}, deadline ${niceDate(test.deadline)}.</p>
  </div>
</article>`;
}

function ladderHtml(state, lad, nowDate) {
  const rows = ['E4', 'E3', 'E2', 'E1'].map((code) => {
    const rung = lad.rungs[code];
    let status = RUNG_STATUS_WORD[rung.status];
    let detail = '';
    if (code === 'E1') {
      const desk = [...state.desk].reverse().find((d) => d.claimVersion === lad.version);
      status = rung.status === 'passed' ? 'clear to test' : rung.status === 'killed' ? 'killed at the desk' : 'not done';
      if (desk) {
        const n = (desk.findings || []).length;
        detail = `${n} finding${n === 1 ? '' : 's'}${desk.riskiest ? `. Riskiest assumption: ${desk.riskiest}` : ''}`;
      } else {
        detail = 'No desk check recorded for this claim.';
      }
    } else if (rung.tests.length) {
      detail = rung.tests
        .map((id) => {
          const t = state.tests[id];
          const r = testRead(t, state, nowDate);
          const obs = t.kind === 'count' ? `${int(t.x)}` : t.n ? pct(t.x / t.n) : 'no data';
          return `<a href="#t-${h(id)}">${h(id)}</a>: ${h(obs)} against a pass line of ${h(line(t, t.pass))}, ${VERDICT_WORD[r.verdict].toLowerCase()}${r.final ? '' : ' so far'}`;
        })
        .join('; ');
    } else {
      detail = code === 'E2' ? 'No interviews or surveys have been run.' : code === 'E3' ? 'Nobody has been asked to act yet.' : 'Nobody has been asked to pay yet.';
    }
    return `<li class="rung r-${rung.status}${code === 'E1' ? ' desk' : ''}"><span class="bar" aria-hidden="true"></span><div><p class="name">${code} ${h(RUNG_NAMES[code])} <span class="st">${h(status)}</span></p><p class="detail">${code === 'E1' ? h(detail) : detail}</p></div></li>`;
  });
  return `<ol class="ladder" reversed>${rows.join('')}</ol><div class="ground"><p class="name">E0 opinion</p><p class="detail">The ground every idea starts on. Belief, compliments and an assistant's enthusiasm all live here.</p></div>`;
}

function stampHtml(lad) {
  const code = lad.validated;
  if (code) {
    return `<div class="stamp s-good" role="img" aria-label="Highest rung passed: ${code} ${RUNG_NAMES[code]}"><span>passed</span><strong>${code}</strong><span>${h(RUNG_NAMES[code])}</span></div>`;
  }
  if (lad.rungs.E1.status === 'killed') {
    return `<div class="stamp s-bad" role="img" aria-label="Killed at the desk"><span>killed</span><strong>E1</strong><span>desk</span></div>`;
  }
  return `<div class="stamp s-none" role="img" aria-label="No rung passed yet"><span>so far</span><strong>E0</strong><span>opinion</span></div>`;
}

function fontFace() {
  if (!existsSync(FONT)) return '';
  const data = readFileSync(FONT).toString('base64');
  return `@font-face{font-family:"Besley";src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:700;font-style:normal;font-display:swap}`;
}

const CSS = `
:root{color-scheme:light dark;--paper:#f3f6f1;--ink:#17211b;--pencil:#56625b;--rule:#b9c9d4;--margin:#c4472f;--good:#0aac23;--good-ink:#006c10;--bad:#dc3c3d;--bad-ink:#a82425;--wait-ink:#6f4b00;--track:#dbe4dc}
@media (prefers-color-scheme:dark){:root{--paper:#111714;--ink:#e7ede8;--pencil:#9ba8a0;--rule:#2b3840;--margin:#e0705b;--good:#0aac23;--good-ink:#56d26c;--bad:#eb6263;--bad-ink:#f39292;--wait-ink:#f0c060;--track:#232d27}}
*{box-sizing:border-box}
html{background:var(--paper)}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums lining-nums;-webkit-text-size-adjust:100%}
.sheet{max-width:900px;margin:0 auto;padding:56px 24px 96px}
h1,h2,h3,.stamp strong{font-family:"Besley","Rockwell","Roboto Slab",Georgia,serif;font-weight:700;letter-spacing:-.01em}
h1{font-size:clamp(2.4rem,7vw,4rem);line-height:1.02;margin:0 0 18px}
h2{font-size:1.5rem;line-height:1.2;margin:0}
h3{font-size:1.25rem;line-height:1.2;margin:0}
p{margin:0}
a{color:inherit;text-underline-offset:3px}
a:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
code{font:.86em ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.top{display:grid;grid-template-columns:1fr auto;gap:24px 40px;align-items:start;padding-bottom:40px}
.claim{font-size:1.2rem;line-height:1.45;max-width:38em}
.reach{margin-top:8px;color:var(--pencil);max-width:44em}
.meta{margin-top:16px;color:var(--pencil);font-size:.94rem;max-width:44em}
.stamp{display:grid;justify-items:center;gap:2px;padding:12px 20px 10px;border:3px double currentColor;border-radius:6px;transform:rotate(-6deg);margin:10px 6px 0 0;text-transform:uppercase;letter-spacing:.14em;font-size:.75rem;font-weight:600}
.stamp strong{font-size:2.6rem;line-height:1;letter-spacing:0}
.s-good{color:var(--good-ink)}.s-bad{color:var(--bad-ink)}.s-none{color:var(--pencil)}
.row{display:grid;grid-template-columns:104px 1fr}
.row>.date{padding:18px 14px 18px 0;text-align:right;color:var(--pencil);font-size:.9rem;line-height:1.35;border-right:4px double var(--margin)}
.row>.date span{font-size:.8rem}
.row>.body{padding:18px 0 22px 22px;border-top:1px solid var(--rule);min-width:0}
.row.head>.body{border-top:2px solid var(--ink);padding-top:14px;padding-bottom:14px}
.row.head>.date{padding-top:14px;padding-bottom:14px}
.ladder{list-style:none;margin:4px 0 0;padding:6px 0 0;position:relative}
.ladder::before,.ladder::after{content:"";position:absolute;top:0;bottom:0;width:5px;background:var(--ink);border-radius:2px 2px 0 0}
.ladder::before{left:0}.ladder::after{left:119px}
.rung{display:grid;grid-template-columns:124px 1fr;gap:20px;min-height:74px;align-items:center}
.rung .bar{height:8px;margin:0 5px;border-radius:0;background:var(--ink)}
.rung .name{font-weight:650}
.rung .st{font-weight:400;color:var(--pencil);margin-left:6px}
.rung .detail{color:var(--pencil);font-size:.94rem}
.rung .detail a{white-space:nowrap}
.r-passed .bar{background:var(--good)}
.r-passed .st{color:var(--good-ink)}
.r-killed .bar{background:repeating-linear-gradient(90deg,var(--bad) 0 10px,transparent 10px 16px)}
.r-killed .st{color:var(--bad-ink)}
.r-untested .bar{background:transparent;border:1.5px solid var(--pencil);height:8px}
.r-open .bar,.r-inconclusive .bar{background:repeating-linear-gradient(135deg,var(--pencil) 0 3px,transparent 3px 7px)}
.desk.r-passed .bar{background:var(--ink)}
.desk.r-passed .st{color:var(--pencil)}
.ground{border-top:3px solid var(--ink);margin-left:-10px;padding:10px 0 0 154px}
.ground .name{font-weight:650;color:var(--pencil)}
.ground .detail{color:var(--pencil);font-size:.94rem;max-width:40em}
.test h3{display:inline}
.kind{color:var(--pencil);font-size:.94rem;margin-top:2px}
.hyp{margin-top:12px;font-size:1.06rem;max-width:42em}
dl{margin:14px 0 0;display:grid;gap:8px}
dl div{display:grid;grid-template-columns:190px 1fr;gap:4px 18px}
dt{color:var(--pencil);font-size:.94rem}
dd{margin:0;max-width:40em}
figure{margin:20px 0 0}
.meter{display:block;width:100%;max-width:640px;height:auto;overflow:visible}
.meter-narrow{display:none;max-width:330px}
.m-track{fill:var(--track)}
.m-plain{fill:var(--pencil)}.m-good{fill:var(--good)}.m-bad{fill:var(--bad)}
.m-ci line{stroke:var(--pencil);stroke-width:1.5}
.m-ref{stroke:var(--pencil);stroke-width:1.5;stroke-dasharray:6 4}
.m-lab,.m-obs{font:13px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;fill:var(--pencil)}
.m-obs{fill:var(--ink);font-weight:600}
figcaption{margin-top:8px}
.verdict{font-weight:650}
.verdict .headline{font-weight:400}
.verdict .mark{display:inline-grid;place-items:center;width:1.45em;height:1.45em;border:1.5px solid currentColor;border-radius:50%;font-size:.86em;margin-right:4px}
.v-good{color:var(--good-ink)}.v-bad{color:var(--bad-ink)}.v-wait{color:var(--wait-ink)}
.verdict .headline{color:var(--ink)}
.facts{margin:8px 0 0;padding:0;list-style:none;color:var(--pencil);font-size:.94rem;display:grid;gap:2px;max-width:46em}
.status{margin-top:8px;font-size:.94rem}
.amend{margin-top:14px;padding:10px 14px;border-left:3px solid var(--margin)}
.amend p{font-weight:650}
.amend ul{margin:4px 0 0;padding-left:18px;font-size:.94rem}
.amend .after{color:var(--bad-ink)}
.lock{margin-top:14px;color:var(--pencil);font-size:.86rem}
.older{color:var(--pencil)}
.log .row>.date{padding-top:9px;padding-bottom:9px}
.log .row>.body{padding-top:8px;padding-bottom:9px;font-size:.94rem}
.log .row.head>.body{padding-top:14px;padding-bottom:14px;font-size:1rem}
.log .body p{max-width:48em}
.log .n{color:var(--pencil);margin-right:8px}
.foot{margin-top:40px;color:var(--pencil);font-size:.94rem;max-width:46em;display:grid;gap:10px}
.foot strong{color:var(--ink)}
.integrity-bad{color:var(--bad-ink);font-weight:650}
@media (max-width:640px){
  .sheet{padding:32px 16px 64px}
  .top{grid-template-columns:1fr}
  .stamp{justify-self:start;margin:0 0 0 4px}
  .row{grid-template-columns:1fr}
  .row>.date{text-align:left;border-right:0;padding:14px 0 0;border-top:1px solid var(--rule)}
  .row>.date br{display:none}
  .row>.date span{margin-left:6px}
  .row>.body{border-top:0;padding:8px 0 20px 16px;border-left:4px double var(--margin)}
  .log .row>.date{padding:10px 0 0}
  .log .row>.body{padding:4px 0 12px 16px}
  .ground{margin-left:0;padding-left:98px}
  .row.head>.date{border-top:2px solid var(--ink)}
  .row.head>.body{border-top:0}
  dl div{grid-template-columns:1fr}
  .rung{grid-template-columns:84px 1fr;gap:14px;padding:8px 0}
  .meter-wide{display:none}
  .meter-narrow{display:block}
  .ladder::after{left:79px}
}
@media print{
  :root{--paper:#fff;--ink:#000;--pencil:#444;--rule:#bbb;--track:#ddd}
  .sheet{padding:0}
  .test{break-inside:avoid}
}
`;

export function renderHtml(doc, state, nowDate = new Date()) {
  const lad = ladder(state);
  const check = verify(doc);
  const current = state.claim;
  const versions = [...state.claims].reverse();
  const sections = [];

  sections.push(`<section><div class="row head"><div class="date"></div><div class="body"><h2>The ladder</h2></div></div>
<div class="row"><div class="date">${lad.version ? `claim v${lad.version}` : 'no claim yet'}</div><div class="body">${ladderHtml(state, lad, nowDate)}</div></div></section>`);

  for (const c of versions) {
    const ids = state.order.filter((id) => state.tests[id].claimVersion === c.version);
    const isCurrent = current && c.version === current.version;
    const title = isCurrent ? 'Tests' : `Tests under claim v${c.version}`;
    const intro = isCurrent
      ? ''
      : `<p class="older">${h(claimSentence(c))} Replaced ${niceDate(state.claims[c.version] ? state.claims[c.version].ts : c.ts)}${state.claims[c.version]?.why ? `: ${h(state.claims[c.version].why)}` : '.'}</p>`;
    if (!ids.length && isCurrent) {
      sections.push(`<section><div class="row head"><div class="date"></div><div class="body"><h2>${title}</h2></div></div><div class="row"><div class="date"></div><div class="body"><p>No test is locked for this claim yet. Until one passes, the claim sits at E0.</p></div></div></section>`);
      continue;
    }
    if (!ids.length && !intro) continue;
    sections.push(`<section><div class="row head"><div class="date"></div><div class="body"><h2>${title}</h2>${intro}</div></div>${ids.map((id) => testHtml(state.tests[id], state, nowDate)).join('')}${!ids.length ? '<div class="row"><div class="date"></div><div class="body"><p class="older">No tests were locked under this claim.</p></div></div>' : ''}</section>`);
  }

  const log = doc.events
    .map((e) => `<div class="row"><div class="date">${niceDate(e.ts, false)}</div><div class="body"><p><span class="n">${e.seq}</span>${h(describeEvent(e, state))}</p></div></div>`)
    .join('');
  sections.push(`<section class="log"><div class="row head"><div class="date"></div><div class="body"><h2>Every entry</h2></div></div>${log}</section>`);

  const integrity = check.ok
    ? `The chain of ${entries(check.events)} is intact. Each entry carries the hash of the one before it, so an edit to an earlier entry breaks every later one. Head: <code>${h(check.head.slice(0, 16))}</code>.`
    : `<span class="integrity-bad">The chain is broken at entry ${check.brokenAt}: ${h(check.reason)}.</span> Treat everything from that entry on as unverified.`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="generator" content="sellfirst">
<title>${h(state.name)}: evidence ledger</title>
<style>${fontFace()}${CSS}</style>
</head>
<body>
<main class="sheet">
  <header class="top">
    <div>
      <h1>${h(state.name)}</h1>
      <p class="claim">${h(claimSentence(current))}</p>
      ${current?.channel ? `<p class="reach">Reach: ${h(current.channel)}</p>` : ''}
      <p class="meta">Evidence ledger${state.owner ? ` kept by ${h(state.owner)}` : ''}, opened ${niceDate(state.createdAt)}. ${entries(state.events)}, ${check.ok ? 'chain intact' : 'chain broken'}. This page was built ${niceDate(nowDate)}.</p>
    </div>
    ${stampHtml(lad)}
  </header>
  ${sections.join('\n')}
  <footer class="foot">
    <p><strong>What this page shows.</strong> Every pass line, kill line and sample size here was written down before the results came in. Any change made afterwards is listed as an amendment on the test it touched.</p>
    <p><strong>What it does not show.</strong> A passed rung means one test met the line it was locked with. It is evidence of demand from the people who were asked, through the channel that was used. It is not a forecast and it is not a guarantee of a business.</p>
    <p>${integrity} The ledger file is tamper-evident, not tamper-proof. A git commit made right after each lock is what dates it from the outside.</p>
    <p>Built with <a href="https://github.com/aijacob/sellfirst">sellfirst</a>.</p>
  </footer>
</main>
</body>
</html>
`;
}

export function renderMarkdown(doc, state, nowDate = new Date()) {
  const lad = ladder(state);
  const check = verify(doc);
  const cur = state.currency || '$';
  const out = [];
  out.push(`# ${state.name}: evidence`);
  out.push('');
  out.push(`> ${claimSentence(state.claim)}`);
  if (state.claim?.channel) out.push(`>\n> Reach: ${state.claim.channel}`);
  out.push('');
  const top = lad.validated ? `**${lad.validated} (${RUNG_NAMES[lad.validated]})**` : '**none yet (E0, opinion)**';
  out.push(lad.version ? `Highest rung passed for claim v${lad.version}: ${top}.` : `Highest rung passed: ${top}.`);
  out.push('');
  out.push('| Rung | Status | Tests |');
  out.push('| --- | --- | --- |');
  for (const code of ['E4', 'E3', 'E2', 'E1']) {
    const rung = lad.rungs[code];
    const status = code === 'E1'
      ? rung.status === 'passed' ? 'clear to test' : rung.status === 'killed' ? 'killed at the desk' : 'not done'
      : RUNG_STATUS_WORD[rung.status];
    out.push(`| ${code} ${RUNG_NAMES[code]} | ${status} | ${rung.tests.join(', ') || ''} |`);
  }
  out.push('');
  out.push('## Tests');
  out.push('');
  if (!state.order.length) out.push('No tests locked yet.', '');
  for (const id of state.order) {
    const t = state.tests[id];
    const r = testRead(t, state, nowDate);
    out.push(`### ${id} (claim v${t.claimVersion}, ${TEST_TYPES[t.type]?.label || t.type}, ${t.rung} ${RUNG_NAMES[t.rung]})`);
    out.push('');
    out.push(t.hypothesis);
    out.push('');
    out.push(`- One trial is: ${t.unit}`);
    out.push(`- A success is: ${t.success}`);
    if (t.kind === 'count') {
      out.push(`- Lines: kill at ${int(t.kill)} or fewer, pass at ${int(t.pass)} or more, by ${niceDate(t.deadline)}`);
    } else {
      out.push(`- Lines: kill at ${pct(t.kill)} or below, pass at ${pct(t.pass)} or above, planned sample ${int(t.minSample)}, deadline ${niceDate(t.deadline)}`);
    }
    if (t.rationale) out.push(`- Where the lines came from: ${t.rationale}`);
    out.push(`- Locked ${niceDate(t.lockedAt)}, entry ${t.lockSeq}, hash \`${t.lockHash.slice(0, 16)}\``);
    out.push(`- Result: **${VERDICT_WORD[r.verdict]}${r.early ? ' (called early)' : ''}**${r.final ? '' : ' so far, test still open'}. ${r.headline}`);
    for (const l of r.lines) out.push(`  - ${l}`);
    if (t.spend != null && !r.lines.some((l) => l.startsWith('Spend'))) out.push(`  - Spend ${money(t.spend, cur)}`);
    for (const a of t.amendments) {
      out.push(`- Amendment ${niceDate(a.ts)}: ${a.field} changed${a.afterData ? ' **after data had been recorded**' : ' before any data'}. ${a.reason}`);
    }
    if (t.closed?.decision) out.push(`- Decision: ${t.closed.decision}`);
    out.push('');
  }
  out.push('## Every entry');
  out.push('');
  for (const e of doc.events) out.push(`${e.seq}. ${niceDate(e.ts)}: ${describeEvent(e, state)}`);
  out.push('');
  out.push(
    check.ok
      ? `Ledger chain intact (${entries(check.events)}, head \`${check.head.slice(0, 16)}\`).`
      : `**Ledger chain broken at entry ${check.brokenAt}: ${check.reason}.**`,
  );
  out.push('');
  out.push('Every line and sample size above was fixed before results came in. A passed rung is evidence from the people asked, through the channel used. It is not a forecast.');
  out.push('');
  return out.join('\n');
}
