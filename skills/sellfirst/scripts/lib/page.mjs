// sellfirst page: a single-file smoke-test page. No build step, no external
// requests of its own. It carries the instrumentation a demand test needs
// (test id, variant, UTM capture, honest states) so the agent can restyle the
// look freely without breaking the measurement.
//
// Three modes:
//   waitlist  email form, clearly an early access list
//   fakedoor  a real-looking call to action; the click is the measured event,
//             and the reveal says straight away that nothing was charged
//   preorder  a link to a real payment page, with delivery and refund terms
//             printed next to the button

import { escapeHtml as h } from './format.mjs';

export class PageError extends Error {}

const MODES = ['waitlist', 'fakedoor', 'preorder'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function starterConfig(state, test) {
  const c = state.claim || {};
  const mode = test && test.type === 'fakedoor' ? 'fakedoor' : test && test.type === 'preorder' ? 'preorder' : 'waitlist';
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  const cfg = {
    _help: [
      'Edit the copy, then run: sellfirst page ' + (test ? test.id : '<test-id>'),
      'headline: the outcome, in the words these customers use. sub: what it is and who it is for, in one or two sentences.',
      'form.endpoint: where signups go (Web3Forms, Formspree, Basin, your own). Leave empty to preview only.',
      'No invented testimonials, logos, counters or deadlines. If it is not true today, it does not go on the page.',
    ],
    testId: test ? test.id : 'smoke-1',
    mode,
    lang: 'en',
    dir: 'ltr',
    brand: state.name || 'Your product',
    audience: c.customer ? `For ${c.customer}` : '',
    headline: cap(c.offer) || 'Say the outcome here',
    sub: c.problem && c.alternative ? `If you ${c.problem}, this replaces ${c.alternative}.` : 'One or two plain sentences: what it is, who it is for.',
    cta: mode === 'preorder' ? 'Pre-order' : mode === 'fakedoor' ? 'Get started' : 'Get early access',
    price: c.price || '',
    benefits: [
      { title: 'First outcome', text: 'What changes for them, concretely.' },
      { title: 'Second outcome', text: 'Keep each one to a sentence.' },
      { title: 'Third outcome', text: 'Cut this one if you only have two.' },
    ],
    steps: ['What they do first', 'What happens next', 'What they end up with'],
    faq: [],
    founderNote: null,
    contactEmail: '',
    form: { endpoint: '', fields: {} },
    analytics: '',
    eventEndpoint: '',
    variants: {},
    split: false,
    accent: '',
    index: false,
  };
  if (mode === 'preorder') {
    cfg.paymentLink = '';
    cfg.preorder = { delivery: '', refund: '' };
  }
  return cfg;
}

export function validate(cfg) {
  const errors = [];
  const warnings = [];
  const need = (key, label) => {
    if (!cfg[key] || !String(cfg[key]).trim()) errors.push(`${key} is required (${label})`);
  };
  if (!MODES.includes(cfg.mode)) errors.push(`mode must be one of ${MODES.join(', ')}`);
  need('testId', 'the id of the locked test this page belongs to');
  need('brand', 'the product name');
  need('headline', 'the main promise');
  need('sub', 'one or two sentences under the headline');
  need('contactEmail', 'a real address people can write to, also used for removal requests');
  if (cfg.contactEmail && !EMAIL.test(cfg.contactEmail)) errors.push('contactEmail does not look like an email address');
  if (cfg.form?.endpoint && !/^https:\/\//.test(cfg.form.endpoint)) errors.push('form.endpoint must be an https:// URL');
  if (cfg.eventEndpoint && !/^https:\/\//.test(cfg.eventEndpoint)) errors.push('eventEndpoint must be an https:// URL');
  if (cfg.mode === 'fakedoor' && !cfg.price) warnings.push('fakedoor without a price measures curiosity, not intent to buy: show the price');
  if (cfg.mode === 'preorder') {
    if (!cfg.paymentLink || !/^https:\/\//.test(cfg.paymentLink)) errors.push('preorder needs paymentLink (an https:// payment page)');
    if (!cfg.price) errors.push('preorder needs price');
    if (!cfg.preorder?.delivery) errors.push('preorder needs preorder.delivery (when buyers get the product)');
    if (!cfg.preorder?.refund) errors.push('preorder needs preorder.refund (how buyers get their money back)');
  }
  if (cfg.mode !== 'preorder' && !cfg.form?.endpoint) {
    warnings.push('no form.endpoint set: the page is a preview and signups will not be saved');
  }
  if (cfg.accent && !/^#[0-9a-fA-F]{6}$/.test(cfg.accent)) errors.push('accent must be a 6-digit hex colour like #0f766e');
  if (cfg.dir && !['ltr', 'rtl'].includes(cfg.dir)) errors.push('dir must be ltr or rtl');
  for (const [k, v] of Object.entries(cfg.variants || {})) {
    if (!/^[a-z0-9]{1,12}$/.test(k) || k === 'a') errors.push(`variant key "${k}" must be short lowercase letters or digits, and not "a" (the base page is "a")`);
    if (!v || typeof v !== 'object') errors.push(`variant "${k}" must be an object with headline, sub or cta`);
  }
  if ((cfg.benefits || []).length > 4) warnings.push('more than four benefits: a smoke test page should be short');
  const text = JSON.stringify([cfg.headline, cfg.sub, cfg.benefits, cfg.faq, cfg.founderNote]).toLowerCase();
  for (const [re, msg] of [
    [/\b\d[\d,.]*\+?\s*(happy\s+)?(customers|users|teams|companies|businesses)\b/, 'a customer count on a page for a product that does not exist yet'],
    [/\b(only|just)\s+\d+\s+(spots|seats|places)\s+left\b/, 'a scarcity claim'],
    [/\btrusted by\b/, '"trusted by" on a page for a product that does not exist yet'],
    [/\b(as seen (in|on)|featured (in|on))\b/, 'a press claim'],
  ]) {
    if (re.test(text)) warnings.push(`the copy contains ${msg}. Remove it unless it is literally true today.`);
  }
  return { errors, warnings };
}

function onAccent(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.36 ? '#000000' : '#ffffff';
}

const CSS = `
:root{color-scheme:light dark;--bg:#ffffff;--ink:#14161a;--soft:#585e69;--line:#d6d9df;--btn:#14161a;--btn-ink:#ffffff;--ok:#0b6b2b}
@media (prefers-color-scheme:dark){:root{--bg:#101215;--ink:#f1f2f4;--soft:#a3a9b4;--line:#2e333b;--btn:#f1f2f4;--btn-ink:#101215;--ok:#5ad27a}}
*{box-sizing:border-box}
html{background:var(--bg)}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue","Noto Sans",Arial,sans-serif;-webkit-text-size-adjust:100%}
.wrap{max-width:720px;margin:0 auto;padding:28px 22px 72px}
.brand{font-weight:750;font-size:1.05rem;margin:0 0 clamp(40px,9vw,88px)}
.aud{margin:0 0 10px;color:var(--soft)}
h1{font-size:clamp(2.2rem,7.4vw,3.7rem);line-height:1.04;font-weight:780;margin:0;max-width:16ch;text-wrap:balance}
.sub{font-size:1.18rem;line-height:1.5;margin:20px 0 0;max-width:34em;color:var(--ink)}
.stub{position:relative;margin:36px 0 0;padding:22px 22px 18px;border:1.5px solid var(--ink);border-top:2px dashed var(--ink);border-radius:0 0 10px 10px;max-width:560px}
.stub::before,.stub::after{content:"";position:absolute;top:-9px;width:16px;height:16px;border-radius:50%;background:var(--bg);border:1.5px solid var(--ink)}
.stub::before{inset-inline-start:-9px;clip-path:inset(0 0 0 50%)}
.stub::after{inset-inline-end:-9px;clip-path:inset(0 50% 0 0)}
[dir=rtl] .stub::before{clip-path:inset(0 50% 0 0)}
[dir=rtl] .stub::after{clip-path:inset(0 0 0 50%)}
.stub label{display:block;font-weight:650;margin:0 0 8px}
.field{display:flex;gap:10px;flex-wrap:wrap}
.field input{flex:1 1 220px;min-width:0;font:inherit;color:var(--ink);background:var(--bg);border:1.5px solid var(--ink);border-radius:8px;padding:12px 14px}
.btn{font:inherit;font-weight:700;color:var(--btn-ink);background:var(--btn);border:1.5px solid var(--btn);border-radius:8px;padding:12px 20px;cursor:pointer;text-decoration:none;display:inline-block;text-align:center}
.btn:hover{filter:brightness(1.12)}
.btn[disabled]{opacity:.6;cursor:progress}
input:focus-visible,.btn:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.fine{margin:12px 0 0;font-size:.9rem;color:var(--soft)}
.price{font-size:1.5rem;font-weight:750;margin:0 0 14px}
.terms{margin:14px 0 0;padding:0;list-style:none;font-size:.95rem}
.terms li{margin-top:4px}
.done h2,.reveal h2{font-size:1.3rem;margin:0 0 6px}
.done p,.reveal p{margin:0}
.done{color:var(--ok)}.done p{color:var(--ink)}
.err{margin:12px 0 0;font-weight:650}
.hp{position:absolute;inset-inline-start:-9999px;width:1px;height:1px;opacity:0}
section{margin-top:clamp(48px,9vw,84px)}
h2{font-size:1.5rem;line-height:1.2;margin:0 0 18px}
.gets{margin:0;padding:0;list-style:none;display:grid;gap:18px}
.gets li{padding-inline-start:18px;border-inline-start:3px solid var(--ink);max-width:36em}
.gets strong{display:block}
.steps{margin:0;padding-inline-start:1.3em;display:grid;gap:10px;max-width:36em}
.steps li::marker{font-weight:750}
.cost{font-size:1.2rem;max-width:34em;margin:0}
details{border-top:1px solid var(--line);padding:14px 0;max-width:36em}
details:last-of-type{border-bottom:1px solid var(--line)}
summary{font-weight:650;cursor:pointer}
details p{margin:10px 0 0;color:var(--soft)}
.note{max-width:34em;margin:0}
.after{margin-top:16px}
.note p{margin:0;font-size:1.1rem}
.note footer{margin-top:10px;color:var(--soft)}
.foot{margin-top:clamp(56px,10vw,96px);padding-top:18px;border-top:1px solid var(--line);font-size:.9rem;color:var(--soft);display:grid;gap:6px;max-width:46em}
.foot a{color:inherit}
.preview{position:fixed;inset-inline:0;bottom:0;margin:0;padding:10px 16px;background:#7a1f1f;color:#fff;font-size:.9rem;text-align:center;z-index:9}
[hidden]{display:none!important}
@media (prefers-reduced-motion:no-preference){.btn{transition:filter .12s}}
`;

function stubHtml(cfg) {
  const fields = Object.entries(cfg.form?.fields || {})
    .map(([k, v]) => `<input type="hidden" name="${h(k)}" value="${h(v)}">`)
    .join('');
  const privacy = cfg.privacy || `We use your email only to tell you when ${cfg.brand} opens. Write to ${cfg.contactEmail} to be removed.`;
  const form = `<form data-sf="form" method="post"${cfg.form?.endpoint ? ` action="${h(cfg.form.endpoint)}"` : ''} novalidate>
      <label for="sf-email">${h(cfg.formLabel || 'Your email')}</label>
      <div class="field">
        <input id="sf-email" name="${h(cfg.form?.emailField || 'email')}" type="email" autocomplete="email" inputmode="email" required placeholder="you@company.com">
        <button class="btn" type="submit" data-sf="submit">${h(cfg.mode === 'fakedoor' ? cfg.revealCta || 'Tell me when it opens' : cfg.cta)}</button>
      </div>
      <input class="hp" type="text" name="company_site" tabindex="-1" autocomplete="off" aria-hidden="true">
      ${fields}
      <p class="err" data-sf="error" role="alert" hidden></p>
      <p class="fine">${h(privacy)}</p>
    </form>
    <div class="done" data-sf="done" role="status" hidden><h2>${h(cfg.doneTitle || 'You are on the list.')}</h2><p>${h(cfg.doneText || `We will write once, when ${cfg.brand} opens.`)}</p></div>`;

  if (cfg.mode === 'waitlist') {
    return `<div class="stub" data-sf="stub">${form}<p class="fine" data-sf="notlive">${h(cfg.notLive || `${cfg.brand} is not open yet. This puts you on the early access list.`)}</p></div>`;
  }
  if (cfg.mode === 'fakedoor') {
    const title = cfg.reveal?.title || `${cfg.brand} is not open yet.`;
    const text = cfg.reveal?.text || 'You have not been charged and no account was created. We are checking that enough people want this before we build it. Leave your email and you will be first in when it opens.';
    return `<div class="stub" data-sf="stub">
    <div data-sf="door">${cfg.price ? `<p class="price">${h(cfg.price)}</p>` : ''}<button class="btn" type="button" data-sf="cta">${h(cfg.cta)}</button></div>
    <div class="reveal" data-sf="reveal" hidden><h2>${h(title)}</h2><p>${h(text)}</p><div class="after">${form}</div></div>
  </div>`;
  }
  return `<div class="stub" data-sf="stub">
    <p class="price">${h(cfg.price)}</p>
    <a class="btn" href="${h(cfg.paymentLink)}" data-sf="pay" rel="noopener">${h(cfg.cta)}</a>
    <ul class="terms"><li><strong>${h(cfg.preorderLabel || 'This is a pre-order.')}</strong> ${h(cfg.brand)} is not built yet.</li><li>${h(cfg.preorder.delivery)}</li><li>${h(cfg.preorder.refund)}</li></ul>
  </div>`;
}

const SCRIPT = `(function(){
var C=__CFG__;
var qs=new URLSearchParams(location.search);
var keys=['a'].concat(Object.keys(C.variants));
var v=qs.get('v');
var store='sf_variant_'+C.testId;
if(!v&&C.split&&keys.length>1){try{v=localStorage.getItem(store)}catch(e){}
if(!v||keys.indexOf(v)<0){v=keys[Math.floor(Math.random()*keys.length)];try{localStorage.setItem(store,v)}catch(e){}}}
if(!v||keys.indexOf(v)<0)v='a';
document.documentElement.setAttribute('data-variant',v);
function $(n){return document.querySelector('[data-sf="'+n+'"]')}
if(v!=='a'){var V=C.variants[v];['headline','sub','cta'].forEach(function(k){var el=$(k==='cta'?(C.mode==='waitlist'?'submit':C.mode==='fakedoor'?'cta':'pay'):k);if(V[k]&&el)el.textContent=V[k]})}
function own(name){var p={test:C.testId,variant:v,event:name};
try{if(C.eventEndpoint&&navigator.sendBeacon)navigator.sendBeacon(C.eventEndpoint,new Blob([JSON.stringify(p)],{type:'text/plain'}))}catch(e){}
try{document.dispatchEvent(new CustomEvent('sellfirst',{detail:p}))}catch(e){}
return p}
function track(name){var p=own(name);
try{if(window.plausible)window.plausible(name,{props:p})}catch(e){}
try{if(window.gtag)window.gtag('event',name,p)}catch(e){}
try{if(window.umami&&window.umami.track)window.umami.track(name,p)}catch(e){}
try{if(window.posthog&&window.posthog.capture)window.posthog.capture(name,p)}catch(e){}
try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name+'-'+C.testId+'-'+v,title:name,event:true})}catch(e){}}
window.sellfirstTrack=track;
own('view');
var cta=$('cta');if(cta)cta.addEventListener('click',function(){track('cta_click');$('door').hidden=true;var r=$('reveal');r.hidden=false;var i=r.querySelector('input[type=email]');if(i)i.focus()});
var pay=$('pay');if(pay)pay.addEventListener('click',function(){track('preorder_click')});
var form=$('form');if(!form)return;
function hid(n,val){if(!val)return;var i=document.createElement('input');i.type='hidden';i.name=n;i.value=val;form.appendChild(i)}
hid('sf_test',C.testId);hid('sf_variant',v);hid('sf_page',location.origin+location.pathname);hid('sf_referrer',document.referrer);
['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(k){hid(k,qs.get(k))});
var err=$('error');
function fail(msg){err.textContent=msg;err.hidden=false;var b=$('submit');b.disabled=false}
function done(){form.hidden=true;var n=$('notlive');if(n)n.hidden=true;$('done').hidden=false;track('signup')}
form.addEventListener('submit',function(ev){ev.preventDefault();err.hidden=true;
var email=form.querySelector('input[type=email]');
if(!email.value||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.value)){fail(C.t.badEmail);email.focus();return}
if(form.querySelector('.hp').value){done();return}
$('submit').disabled=true;
if(!C.endpoint){if(window.console)console.info('sellfirst preview: no form endpoint, nothing was sent');done();return}
fetch(C.endpoint,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}}).then(function(r){if(r.ok)done();else fail(C.t.failed)}).catch(function(){fail(C.t.failed)})});
})();`;

export function renderPage(cfg) {
  const { errors } = validate(cfg);
  if (errors.length) throw new PageError(`page config has problems:\n  - ${errors.join('\n  - ')}`);
  const dir = cfg.dir || 'ltr';
  const accent = cfg.accent ? `:root{--btn:${cfg.accent};--btn-ink:${onAccent(cfg.accent)}}` : '';
  const benefits = (cfg.benefits || []).filter((b) => b && (b.title || b.text));
  const steps = (cfg.steps || []).filter(Boolean);
  const faq = (cfg.faq || []).filter((f) => f && f.q && f.a);
  const preview = cfg.mode !== 'preorder' && !cfg.form?.endpoint;
  const client = {
    testId: cfg.testId,
    mode: cfg.mode,
    endpoint: cfg.form?.endpoint || '',
    eventEndpoint: cfg.eventEndpoint || '',
    variants: cfg.variants || {},
    split: Boolean(cfg.split),
    t: {
      badEmail: cfg.badEmailText || 'That email address does not look right. Check it and try again.',
      failed: cfg.failedText || `That did not go through. Email ${cfg.contactEmail} and we will add you by hand.`,
    },
  };
  const script = SCRIPT.replace('__CFG__', () => JSON.stringify(client).replace(/</g, '\\u003c'));
  const desc = cfg.description || cfg.sub;
  return `<!doctype html>
<html lang="${h(cfg.lang || 'en')}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(cfg.title || `${cfg.brand}: ${cfg.headline}`)}</title>
<meta name="description" content="${h(desc)}">
${cfg.index ? '' : '<meta name="robots" content="noindex">\n'}<meta property="og:title" content="${h(cfg.title || cfg.headline)}">
<meta property="og:description" content="${h(desc)}">
<meta name="generator" content="sellfirst">
<style>${CSS}${accent}</style>
${cfg.analytics || ''}
</head>
<body>
<main class="wrap">
  <p class="brand">${h(cfg.brand)}</p>
  ${cfg.audience ? `<p class="aud">${h(cfg.audience)}</p>` : ''}
  <h1 data-sf="headline">${h(cfg.headline)}</h1>
  <p class="sub" data-sf="sub">${h(cfg.sub)}</p>
  ${stubHtml(cfg)}
  ${benefits.length ? `<section><h2>${h(cfg.benefitsTitle || 'What you get')}</h2><ul class="gets">${benefits.map((b) => `<li>${b.title ? `<strong>${h(b.title)}</strong>` : ''}${h(b.text || '')}</li>`).join('')}</ul></section>` : ''}
  ${steps.length ? `<section><h2>${h(cfg.stepsTitle || 'How it works')}</h2><ol class="steps">${steps.map((s) => `<li>${h(s)}</li>`).join('')}</ol></section>` : ''}
  ${cfg.price && cfg.mode === 'waitlist' ? `<section><h2>${h(cfg.priceTitle || 'What it will cost')}</h2><p class="cost">${h(cfg.price)}</p></section>` : ''}
  ${cfg.founderNote?.text ? `<section><h2>${h(cfg.noteTitle || 'Why we are building this')}</h2><blockquote class="note"><p>${h(cfg.founderNote.text)}</p><footer>${h([cfg.founderNote.name, cfg.founderNote.role].filter(Boolean).join(', '))}</footer></blockquote></section>` : ''}
  ${faq.length ? `<section><h2>${h(cfg.faqTitle || 'Questions')}</h2>${faq.map((f) => `<details><summary>${h(f.q)}</summary><p>${h(f.a)}</p></details>`).join('')}</section>` : ''}
  <footer class="foot">
    <p>${h(cfg.brand)}. Questions: <a href="mailto:${h(cfg.contactEmail)}">${h(cfg.contactEmail)}</a></p>
    ${cfg.legal ? `<p>${h(cfg.legal)}</p>` : ''}
  </footer>
</main>
${preview ? '<p class="preview" data-sf="preview">Preview only: no form endpoint is set, so signups are not being saved.</p>' : ''}
<script>${script}</script>
</body>
</html>
`;
}
