// sellfirst economics: turn the founder's own numbers into a pass line and a
// kill line, instead of borrowing a benchmark from a blog post.
//
// Two independent routes, either or both:
//   1. Cost route.     What you can afford to pay for a customer, divided into
//                      what a visitor or contact costs, gives the end-to-end
//                      conversion the business needs.
//   2. Audience route. How many customers you need, divided by how many people
//                      you can actually reach, gives the same thing.
// The test only measures the first step (visitor to signup, email to reply),
// so the required end-to-end rate is divided by an assumed downstream
// conversion. Base case gives the pass line. Best case gives the kill line:
// below it, even the optimistic version of the rest of the funnel fails.

export class EconError extends Error {}

function num(v, name, { min = 0, max = Infinity, exclusiveMin = false } = {}) {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new EconError(`${name} must be a number`);
  if (exclusiveMin ? n <= min : n < min) throw new EconError(`${name} must be ${exclusiveMin ? 'greater than' : 'at least'} ${min}`);
  if (n > max) throw new EconError(`${name} must be at most ${max}`);
  return n;
}

/** Accepts 0.2, "0.2", "20%" and returns a fraction. */
export function parseRate(v, name = 'rate') {
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v === 'string' && v.trim().endsWith('%')) {
    const n = Number(v.trim().slice(0, -1));
    if (!Number.isFinite(n)) throw new EconError(`${name} must be a number or a percentage`);
    return checkRate(n / 100, name);
  }
  const n = Number(v);
  if (!Number.isFinite(n)) throw new EconError(`${name} must be a number or a percentage`);
  if (n === 1 && typeof v === 'string') {
    throw new EconError(`${name}: a bare 1 could mean 1% or 100%. Write it with the % sign.`);
  }
  return checkRate(n, name);
}

function checkRate(n, name) {
  if (n < 0 || n > 1) {
    throw new EconError(`${name} must be between 0 and 1 (or 0% and 100%); write 8% or 0.08`);
  }
  return n;
}

/**
 * @param {object} i
 * @param {number} i.price            price per period (or one-time price)
 * @param {'monthly'|'yearly'|'once'} [i.billing]
 * @param {number} [i.margin]         gross margin as a fraction (required)
 * @param {number} [i.months]         expected customer lifetime in months
 * @param {number} [i.churn]          monthly churn as a fraction (alternative to months)
 * @param {number} [i.ltvCac]         target LTV:CAC ratio (default 3)
 * @param {number} [i.payback]        alternative constraint: months of margin you will spend to win a customer
 * @param {number} [i.costPerTrial]   cost of one visitor or one contacted prospect
 * @param {number} [i.audience]       people you can realistically reach
 * @param {number} [i.goal]           customers you need from that audience
 * @param {number} i.downstreamBase   base-case conversion from test success to paying customer
 * @param {number} i.downstreamBest   best-case conversion from test success to paying customer
 * @param {number} [i.targetMrr]      optional revenue target for the reverse funnel
 */
export function thresholds(i) {
  const price = num(i.price, 'price', { exclusiveMin: true });
  const billing = i.billing || 'monthly';
  if (!['monthly', 'yearly', 'once'].includes(billing)) {
    throw new EconError('billing must be monthly, yearly or once');
  }
  const margin = parseRate(i.margin, 'margin');
  const ltvCac = num(i.ltvCac ?? 3, 'ltv-cac', { exclusiveMin: true });
  const payback = num(i.payback, 'payback', { exclusiveMin: true });
  const costPerTrial = num(i.costPerTrial, 'cost-per-trial');
  const audience = num(i.audience, 'audience', { exclusiveMin: true });
  const goal = num(i.goal, 'goal', { exclusiveMin: true });
  const base = parseRate(i.downstreamBase, 'downstream-base');
  const best = parseRate(i.downstreamBest, 'downstream-best');
  const assumptions = [];
  const warnings = [];

  if (base === undefined || best === undefined) {
    throw new EconError(
      'downstream-base and downstream-best are required: what share of people who pass this ' +
        'test step (signup, reply, click) become paying customers, in your base case and your best case',
    );
  }
  if (base <= 0 || best <= 0) throw new EconError('downstream rates must be above 0');
  if (best < base) throw new EconError('downstream-best must be at least downstream-base');

  let ltv;
  let maxCac;
  let lifetimeMonths;
  if (price !== undefined) {
    if (margin === undefined) {
      throw new EconError('margin is required with price (gross margin after hosting, AI, payment and support costs)');
    }
    const monthlyPrice = billing === 'yearly' ? price / 12 : price;
    if (billing === 'once') {
      ltv = price * margin;
      assumptions.push('one-time purchase, no repeat revenue counted');
    } else {
      const months = num(i.months, 'months', { exclusiveMin: true });
      const churn = parseRate(i.churn, 'churn');
      if (months === undefined && churn === undefined) {
        throw new EconError('give months (expected customer lifetime) or churn (monthly) for a subscription');
      }
      lifetimeMonths = months ?? 1 / churn;
      ltv = monthlyPrice * margin * lifetimeMonths;
    }
    if (payback !== undefined && billing !== 'once') {
      maxCac = monthlyPrice * margin * payback;
      assumptions.push(`customer cost capped at ${payback} months of gross margin`);
    } else {
      maxCac = ltv / ltvCac;
      assumptions.push(`customer cost capped at lifetime value / ${ltvCac}`);
    }
  }

  const routes = [];
  if (costPerTrial !== undefined && costPerTrial > 0) {
    if (maxCac === undefined) throw new EconError('the cost route needs price and margin');
    routes.push({ route: 'cost', endToEnd: costPerTrial / maxCac, detail: { costPerTrial, maxCac } });
  }
  if (audience !== undefined || goal !== undefined) {
    if (audience === undefined || goal === undefined) {
      throw new EconError('the audience route needs both audience and goal');
    }
    routes.push({ route: 'audience', endToEnd: goal / audience, detail: { audience, goal } });
  }
  if (routes.length === 0) {
    throw new EconError(
      'nothing to derive lines from: give cost-per-trial (with price and margin), or audience and goal',
    );
  }

  const binding = routes.reduce((m, r) => (r.endToEnd > m.endToEnd ? r : m));
  const endToEnd = binding.endToEnd;
  const pass = endToEnd / base;
  const kill = endToEnd / best;

  let verdict = 'testable';
  let blocker = null;
  if (kill >= 1) {
    verdict = 'impossible';
    blocker =
      'Dead on the numbers. Even in your best case, more than everyone who sees it would have to ' +
      'pass the test step. No demand test can rescue this: change the price, the cost of reaching ' +
      'people, or the audience.';
  } else if (pass >= 1) {
    verdict = 'best-case-only';
    blocker =
      'Not worth a demand test yet. Your base case needs more than everyone to pass the test step, ' +
      'so only the lucky case is even arithmetically possible. Fix the price, the cost of reaching ' +
      'people, or the audience first.';
  }
  if (verdict === 'testable' && pass >= 0.5) {
    warnings.push(
      'The pass line asks at least half of everyone reached to take the step. From strangers that is a very high bar. ' +
        'If you have never seen a result like it, change the price, the channel or the customer before testing.',
    );
  }
  if (best === base) {
    warnings.push('Base case and best case are the same, so the two lines coincide. Give a best case you would honestly call lucky.');
  }
  if (best / base > 4) {
    warnings.push('Best case is more than 4x the base case, so the gap between the lines is mostly hope.');
  }

  const out = {
    verdict,
    blocker,
    ltv,
    maxCac,
    lifetimeMonths,
    routes,
    bindingRoute: binding.route,
    endToEnd,
    oneIn: endToEnd > 0 ? 1 / endToEnd : Infinity,
    pass: Math.min(pass, 1),
    kill: Math.min(kill, 1),
    rawPass: pass,
    rawKill: kill,
    downstreamBase: base,
    downstreamBest: best,
    assumptions,
    warnings,
  };

  const targetMrr = num(i.targetMrr, 'target-mrr', { exclusiveMin: true });
  if (targetMrr !== undefined && price !== undefined && billing !== 'once') {
    const monthlyPrice = billing === 'yearly' ? price / 12 : price;
    const customers = Math.ceil(targetMrr / monthlyPrice);
    const reverse = { targetMrr, customers };
    if (lifetimeMonths) {
      reverse.replacementsPerMonth = customers / lifetimeMonths;
      reverse.trialsPerMonthToHold = reverse.replacementsPerMonth / endToEnd;
      if (costPerTrial) reverse.spendPerMonthToHold = reverse.trialsPerMonthToHold * costPerTrial;
    }
    reverse.trialsToReach = customers / endToEnd;
    if (costPerTrial) reverse.spendToReach = reverse.trialsToReach * costPerTrial;
    out.reverse = reverse;
  }
  return out;
}
