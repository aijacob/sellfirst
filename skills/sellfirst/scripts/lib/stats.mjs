// sellfirst statistics. Zero dependencies.
// Everything a demand test needs: binomial tails, intervals, a sample planner
// and a comparison of two variants. Checked against scipy in test/stats.test.mjs.

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** Natural log of the gamma function (Lanczos, g = 7). */
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

function betacf(x, a, b) {
  const MAXIT = 20000;
  const EPS = 3e-16;
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** Regularized incomplete beta function I_x(a, b). */
export function betainc(x, a, b) {
  if (!(a > 0) || !(b > 0)) throw new RangeError('betainc needs a > 0 and b > 0');
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(
    lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x),
  );
  if (x < (a + 1) / (a + b + 2)) return clamp01((front * betacf(x, a, b)) / a);
  return clamp01(1 - (front * betacf(1 - x, b, a)) / b);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** P(X <= k) for X ~ Binomial(n, p). */
export function binomCdf(k, n, p) {
  k = Math.floor(k);
  if (k < 0) return 0;
  if (k >= n) return 1;
  if (p <= 0) return 1;
  if (p >= 1) return 0;
  return betainc(1 - p, n - k, k + 1);
}

/** P(X >= k) for X ~ Binomial(n, p). */
export function binomSf(k, n, p) {
  k = Math.ceil(k);
  if (k <= 0) return 1;
  if (k > n) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return betainc(p, k, n - k + 1);
}

/** Inverse of the standard normal CDF (Acklam's rational approximation). */
export function normInv(p) {
  if (!(p > 0 && p < 1)) throw new RangeError('normInv needs 0 < p < 1');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416];
  const pLow = 0.02425;
  let x;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  return x;
}

/** Wilson score interval for x successes in n trials. */
export function wilson(x, n, conf = 0.9) {
  if (n <= 0) return { lo: 0, hi: 1 };
  const z = normInv(1 - (1 - conf) / 2);
  const z2 = z * z;
  const p = x / n;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { lo: Math.max(0, center - half), hi: Math.min(1, center + half) };
}

/**
 * Posterior for a rate after x successes in n trials, Jeffreys prior Beta(0.5, 0.5).
 * Returns probabilities about the true rate, not about the sample.
 */
export function posterior(x, n) {
  const a = x + 0.5;
  const b = n - x + 0.5;
  return {
    a,
    b,
    mean: a / (a + b),
    probAtLeast: (t) => 1 - betainc(t, a, b),
    probAtMost: (t) => betainc(t, a, b),
  };
}

/** Successes needed for x/n >= pass, robust to floating point noise. */
export function needForPass(pass, n) {
  return Math.max(0, Math.ceil(pass * n - 1e-9));
}

/** Largest success count with x/n <= kill. */
export function maxForKill(kill, n) {
  return Math.floor(kill * n + 1e-9);
}

/**
 * Error rates of the fixed-sample decision rule at sample size n:
 *   pass when x/n >= pass, kill when x/n <= kill.
 * falsePass: chance an idea whose true rate sits on the kill line shows a pass.
 * falseKill: chance an idea whose true rate sits on the pass line shows a kill.
 */
export function errorRates(kill, pass, n) {
  return {
    falsePass: binomSf(needForPass(pass, n), n, kill),
    falseKill: binomCdf(maxForKill(kill, n), n, pass),
  };
}

/**
 * Smallest sample at which both error rates stay at or below alpha, and keep
 * doing so for the next `window` sample sizes (the rule is a sawtooth in n,
 * so a single lucky n is not a plan).
 */
export function planSample(kill, pass, alpha = 0.05, window = 25) {
  if (!(kill >= 0 && pass <= 1 && kill < pass)) {
    throw new RangeError('planSample needs 0 <= kill < pass <= 1');
  }
  if (!(alpha > 0 && alpha < 0.5)) throw new RangeError('alpha must be between 0 and 0.5');
  const z = normInv(1 - alpha);
  const variance = Math.max(kill * (1 - kill), pass * (1 - pass), 1e-12);
  const approx = (z * z * variance) / ((pass - kill) * (pass - kill));
  const step = Math.max(1, Math.floor(approx / 4000));
  const cap = Math.max(2000, Math.ceil(approx * 40));
  const ok = (n) => {
    const e = errorRates(kill, pass, n);
    return e.falsePass <= alpha && e.falseKill <= alpha;
  };
  let n = Math.max(2, Math.floor(approx * 0.25));
  for (; n <= cap; n += step) {
    if (!ok(n)) continue;
    let holds = true;
    for (let j = 1; j <= window; j++) {
      if (!ok(n + j * step)) {
        holds = false;
        break;
      }
    }
    if (holds) return { n, approx: Math.ceil(approx), ...errorRates(kill, pass, n) };
  }
  throw new RangeError('lines are too close together to plan a sample; widen the gap');
}

/** Inverse of betainc in x, by bisection. `lo` lets callers reuse a bracket. */
export function betaincInv(u, a, b, lo = 0) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  let hi = 1;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (betainc(mid, a, b) < u) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Probability that variant B's true rate is higher than variant A's.
 * P(pB > pA) = integral over u in (0,1) of F_A(Q_B(u)), where Q_B is B's
 * posterior quantile function. Midpoint rule on B's quantiles, so it stays
 * accurate for very peaked or zero-success posteriors.
 */
export function probBBeatsA(xa, na, xb, nb, points = 1000) {
  const A = posterior(xa, na);
  const B = posterior(xb, nb);
  let sum = 0;
  let bracket = 0;
  for (let j = 0; j < points; j++) {
    const q = betaincInv((j + 0.5) / points, B.a, B.b, bracket);
    bracket = Math.max(0, q - 1e-9);
    sum += betainc(q, A.a, A.b);
  }
  return clamp01(sum / points);
}
