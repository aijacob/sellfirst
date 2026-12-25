// sellfirst verdicts: read a locked test against the lines it was locked with.
//
// Rate tests (x successes out of n trials):
//   at or past the planned sample   pass if x/n >= pass line
//                                   kill if x/n <= kill line
//                                   inconclusive in between
//   before the planned sample       pass early only when the pass is already
//                                   guaranteed at the planned sample;
//                                   stop early for futility when, even if the
//                                   rest of the trials converted at the pass
//                                   line, the test would pass less than 5% of
//                                   the time; otherwise it is too early.
// Count tests (x commitments by a deadline): pass at x >= pass, kill at
// x <= kill once the deadline has gone.

import { wilson, posterior, needForPass, maxForKill, binomSf } from './stats.mjs';
import { pct, prob, money, int, niceDate } from './format.mjs';
import { RUNG_NAMES } from './ledger.mjs';

const FUTILITY = 0.05;

export function deadlinePassed(deadline, nowDate, deadlineAt) {
  if (!deadline) return false;
  const end = deadlineAt ? new Date(deadlineAt) : new Date(`${deadline}T23:59:59.999Z`);
  return nowDate.getTime() > end.getTime();
}

export function readTest(test, nowDate = new Date(), currency = '$') {
  const base = {
    id: test.id,
    kind: test.kind,
    rung: test.rung,
    n: test.n,
    x: test.x,
    kill: test.kill,
    pass: test.pass,
    minSample: test.minSample ?? null,
    deadline: test.deadline ?? null,
    spend: test.spend,
    amendedAfterData: test.amendments.some((a) => a.afterData),
  };
  const late = deadlinePassed(test.deadline, nowDate, test.deadlineAt);
  const overBudget = test.budget != null && test.spend != null && test.spend >= test.budget;
  const out = test.kind === 'count' ? readCount(test, late) : readRate(test, late, overBudget);
  const merged = { ...base, ...out, deadlinePassed: late, budgetSpent: overBudget };
  if (test.spend != null) {
    merged.costPerSuccess = test.x > 0 ? test.spend / test.x : null;
    merged.costPerTrial = test.n > 0 ? test.spend / test.n : null;
  }
  merged.next = nextStep(merged, test);
  merged.lines = describe(merged, test, currency);
  return merged;
}

function readCount(test, late) {
  const { x, kill, pass } = test;
  if (x >= pass) {
    return { verdict: 'PASS', early: !late, reason: 'pass_line_met', headline: `${int(x)} commitments, at or above the pass line of ${int(pass)}.` };
  }
  if (!late) {
    return {
      verdict: 'TOO_EARLY',
      early: false,
      reason: 'deadline_not_reached',
      headline: `${int(x)} so far. Needs ${int(pass - x)} more by ${niceDate(test.deadline)} to pass.`,
    };
  }
  if (x <= kill) {
    return { verdict: 'KILL', early: false, reason: 'kill_line_met', headline: `${int(x)} commitments by the deadline, at or below the kill line of ${int(kill)}.` };
  }
  return { verdict: 'INCONCLUSIVE', early: false, reason: 'between_lines', headline: `${int(x)} commitments by the deadline: above the kill line (${int(kill)}), short of the pass line (${int(pass)}).` };
}

function readRate(test, late, overBudget) {
  const { n, x, kill, pass } = test;
  const N = test.minSample;
  if (n === 0) {
    return { verdict: 'TOO_EARLY', early: false, reason: 'no_data', headline: 'No results recorded yet.' };
  }
  const rate = x / n;
  const ci = wilson(x, n, 0.9);
  const post = posterior(x, n);
  const stats = {
    rate,
    ciLo: ci.lo,
    ciHi: ci.hi,
    probPass: post.probAtLeast(pass),
    probKill: post.probAtMost(kill),
  };
  const frac = `${int(x)} of ${int(n)} = ${pct(rate)}`;

  if (n >= N) {
    if (x >= needForPass(pass, n)) {
      return { ...stats, verdict: 'PASS', early: false, reason: 'pass_line_met', headline: `${frac}, at or above the pass line with a full sample.` };
    }
    if (x <= maxForKill(kill, n)) {
      return { ...stats, verdict: 'KILL', early: false, reason: 'kill_line_met', headline: `${frac}, at or below the kill line with a full sample.` };
    }
    return { ...stats, verdict: 'INCONCLUSIVE', early: false, reason: 'between_lines', headline: `${frac}, between the lines with a full sample.` };
  }

  const needed = needForPass(pass, N);
  const remaining = N - n;
  const more = needed - x;
  if (more <= 0) {
    return {
      ...stats,
      verdict: 'PASS',
      early: true,
      reason: 'pass_guaranteed',
      headline: `${frac}. The ${int(needed)} successes needed at the planned sample of ${int(N)} are already in, so the pass is locked whatever the remaining trials do.`,
    };
  }
  const chance = binomSf(more, remaining, pass);
  const progress = { needed, remaining, more, chanceAtPassLine: chance, requiredRunRate: more / remaining };
  if (chance < FUTILITY) {
    const inKill = x <= maxForKill(kill, n);
    return {
      ...stats,
      ...progress,
      verdict: inKill ? 'KILL' : 'INCONCLUSIVE',
      early: true,
      reason: inKill ? 'futility' : 'futility_gray',
      headline: `${frac}. Even if the remaining ${int(remaining)} trials converted at the pass line, this test would pass only ${prob(chance)} of the time. Stop spending on it.`,
    };
  }
  if (late || overBudget) {
    return {
      ...stats,
      ...progress,
      verdict: 'INCONCLUSIVE',
      early: false,
      reason: late ? 'sample_shortfall' : 'budget_spent',
      headline: `${frac}, but only ${int(n)} of the planned ${int(N)} trials arrived before the ${late ? 'deadline' : 'budget ran out'}.`,
    };
  }
  return {
    ...stats,
    ...progress,
    verdict: 'TOO_EARLY',
    early: false,
    reason: 'below_min_sample',
    headline: `${frac} so far. Needs ${int(more)} more successes from the remaining ${int(remaining)} trials (${pct(more / remaining)}).`,
  };
}

function nextStep(r, test) {
  const rungName = `${test.rung} (${RUNG_NAMES[test.rung]})`;
  switch (r.verdict) {
    case 'PASS':
      if (test.rung === 'E2') return `Earned ${rungName}. Words are cheap, so the next test should ask for an action (E3): a signup from a cold channel, a reply, a booked call.`;
      if (test.rung === 'E3') return `Earned ${rungName}. Next, ask for money or a signature (E4), or build the smallest version that delivers the promise to exactly these people.`;
      return `Earned ${rungName}. Build the smallest thing that delivers what they committed to, and deliver it to them first.`;
    case 'KILL':
      return 'This version did not earn its rung. Change exactly one variable (customer, problem, channel or price) and lock a new test, or stop. Re-running the same test for a better number is not a new test.';
    case 'INCONCLUSIVE':
      if (r.reason === 'sample_shortfall') return 'Reach failed before demand could be measured. If you cannot put this in front of enough of these people in the time you gave yourself, the channel is the first problem to solve.';
      if (r.reason === 'budget_spent') return 'The budget ran out before the sample did. Either the audience is too expensive to reach this way, or the test needs a cheaper channel.';
      if (r.reason === 'futility_gray') return 'It cannot reach the pass line any more. Treat this as not validated: change one variable and lock a new test.';
      return 'Gray zone. One extension is fair if you fix its size before looking again (amend the minimum sample once, with a reason). Otherwise change one variable and lock a new test.';
    default:
      if (r.reason === 'no_data') return 'Run the test and record results as they come in.';
      if (test.kind === 'count') return 'Keep asking until the deadline. The count on that day is the result.';
      return 'Keep going to the planned sample. Checking is fine, stopping on a good-looking day is not.';
  }
}

function describe(r, test, currency) {
  const lines = [];
  if (test.kind === 'count') {
    lines.push(`Kill line ${int(test.kill)} or fewer, pass line ${int(test.pass)} or more, by ${niceDate(test.deadline)}.`);
  } else {
    if (r.rate !== undefined) lines.push(`90% interval for the true rate: ${pct(r.ciLo)} to ${pct(r.ciHi)}.`);
    lines.push(
      `Kill line ${pct(test.kill)}, pass line ${pct(test.pass)}, planned sample ${int(test.minSample)}${test.n >= test.minSample ? ' (reached)' : ''}.`,
    );
    if (r.probPass !== undefined) {
      lines.push(`Chance the true rate is at or above the pass line: ${prob(r.probPass)}. At or below the kill line: ${prob(r.probKill)}.`);
    }
  }
  if (test.spend != null) {
    const parts = [`Spend ${money(test.spend, currency)}`];
    if (r.costPerSuccess != null) parts.push(`${money(r.costPerSuccess, currency)} per success`);
    if (r.costPerTrial != null) parts.push(`${money(r.costPerTrial, currency)} per trial`);
    if (test.budget != null) parts.push(`budget ${money(test.budget, currency)}`);
    lines.push(`${parts.join(', ')}.`);
  }
  if ((test.records || []).some((rec) => rec.afterDeadline)) {
    lines.push('Note: some results were entered after the deadline had passed.');
  }
  if (r.amendedAfterData) lines.push('Note: a line or the sample was amended after data had been recorded. Read this result with that in mind.');
  return lines;
}
