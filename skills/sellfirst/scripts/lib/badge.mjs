// sellfirst badge: a small SVG for a README, showing the highest rung the
// current claim has passed. No network, no tracking, just a file in the repo.

import { RUNG_NAMES } from './ledger.mjs';
import { escapeHtml as h } from './format.mjs';

const COLORS = { E0: '#5b655f', E1x: '#a82425', E2: '#7a5200', E3: '#1b7a3a', E4: '#0d5f27' };

// Rough advance widths for 11px Verdana-like text, enough to size the boxes.
function textWidth(s) {
  let w = 0;
  for (const ch of s) {
    if ('il.,:;|!\' '.includes(ch)) w += 3.6;
    else if ('mwMW'.includes(ch)) w += 9.6;
    else if (ch >= 'A' && ch <= 'Z') w += 7.6;
    else if (ch >= '0' && ch <= '9') w += 7;
    else w += 6.5;
  }
  return Math.ceil(w);
}

export function badgeFor(lad) {
  if (lad.validated) {
    return { label: 'evidence', value: `${lad.validated} ${RUNG_NAMES[lad.validated]}`, color: COLORS[lad.validated] };
  }
  if (lad.rungs.E1.status === 'killed') return { label: 'evidence', value: 'killed at the desk', color: COLORS.E1x };
  return { label: 'evidence', value: 'E0 opinion', color: COLORS.E0 };
}

export function renderBadge({ label, value, color }) {
  const lw = textWidth(label) + 14;
  const vw = textWidth(value) + 14;
  const w = lw + vw;
  const title = `${label}: ${value}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" viewBox="0 0 ${w} 20" role="img" aria-label="${h(title)}">
<title>${h(title)}</title>
<clipPath id="r"><rect width="${w}" height="20" rx="3"/></clipPath>
<g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#17211b"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/></g>
<g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">
<text x="${lw / 2}" y="14">${h(label)}</text>
<text x="${lw + vw / 2}" y="14">${h(value)}</text>
</g>
</svg>
`;
}
