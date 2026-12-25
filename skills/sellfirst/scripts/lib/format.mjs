// Small formatting helpers shared by the CLI, the report and the badge.

export function pct(v, { digits } = {}) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
  const p = v * 100;
  if (digits !== undefined) return `${p.toFixed(digits)}%`;
  if (p === 0) return '0%';
  if (p === 100) return '100%';
  if (p < 1) return `${p.toFixed(2)}%`;
  if (p < 10) return `${p.toFixed(1)}%`;
  return `${p.toFixed(1)}%`;
}

/** Probabilities read better capped: "<0.1%" and ">99.9%". */
export function prob(v) {
  if (v < 0.001) return '<0.1%';
  if (v > 0.999) return '>99.9%';
  return `${(v * 100).toFixed(1)}%`;
}

export function money(v, currency = '$') {
  if (v === null || v === undefined || !Number.isFinite(v)) return 'n/a';
  const abs = Math.abs(v);
  const digits = abs >= 100 ? 0 : 2;
  const s = abs.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sep = /^[A-Za-z]{2,}$/.test(currency) ? ' ' : '';
  return `${v < 0 ? '-' : ''}${currency}${sep}${s}`;
}

export function int(v) {
  if (!Number.isFinite(v)) return 'n/a';
  return Math.round(v).toLocaleString('en-US');
}

export function oneIn(v) {
  if (!Number.isFinite(v)) return 'none';
  if (v < 1) return 'more than everyone';
  if (v < 10) return `1 in ${v.toFixed(1).replace(/\.0$/, '')}`;
  return `1 in ${int(v)}`;
}

export function day(ts) {
  return String(ts).slice(0, 10);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "1 entry", "19 entries". */
export function entries(n) {
  return `${int(n)} ${n === 1 ? 'entry' : 'entries'}`;
}

/** "30 Nov 2026" from a date or a timestamp (UTC). */
export function niceDate(ts, withYear = true) {
  const d = new Date(ts);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ''}`;
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugOk(s) {
  return typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/.test(s) && !s.endsWith('-');
}

export function wrap(text, width = 78, indent = '') {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (line && (line + ' ' + w).length > width) {
      lines.push(indent + line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) lines.push(indent + line);
  return lines.join('\n');
}

/** A label and a wrapped value with a hanging indent, for terminal output. */
export function kv(label, text, { indent = 2, pad = 13, width = 78 } = {}) {
  const head = ' '.repeat(indent) + String(label).padEnd(pad);
  const body = wrap(text, width - head.length).split('\n');
  return body.map((l, i) => (i === 0 ? head : ' '.repeat(head.length)) + l).join('\n');
}
