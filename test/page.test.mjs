import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPage, validate, starterConfig, PageError } from '../skills/sellfirst/scripts/lib/page.mjs';

const base = (over = {}) => ({
  testId: 'smoke-1', mode: 'waitlist', brand: 'Platewise', headline: 'Sell meal plans', sub: 'A plan for each member.',
  cta: 'Get early access', contactEmail: 'hello@example.com', form: { endpoint: 'https://forms.example.com/f/abc', fields: { access_key: 'k' } },
  benefits: [{ title: 'One', text: 'First' }], steps: ['a', 'b'], faq: [{ q: 'Open?', a: 'Not yet.' }], variants: {}, ...over,
});

test('a valid waitlist page', () => {
  const html = renderPage(base());
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /action="https:\/\/forms\.example\.com\/f\/abc"/);
  assert.match(html, /name="access_key" value="k"/);
  assert.match(html, /Platewise is not open yet/);
  assert.doesNotMatch(html, /Preview only/);
  assert.doesNotMatch(html, /<link|src="http/, 'the page makes no external requests of its own');
});

test('everything from the config is escaped', () => {
  const html = renderPage(base({ headline: '<img src=x onerror=alert(1)>', brand: 'A & B "Co"', faq: [{ q: '<script>x</script>', a: 'y' }] }));
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /A &amp; B &quot;Co&quot;/);
  assert.doesNotMatch(html, /<script>x<\/script>/);
});

test('a variant cannot break out of the inline script', () => {
  const html = renderPage(base({ variants: { b: { headline: '</script><script>alert(1)</script>' } } }));
  const scripts = html.match(/<script>/g) || [];
  assert.equal(scripts.length, 1);
  assert.match(html, /\\u003c\/script>/);
});

test('required fields and formats', () => {
  const errs = (cfg) => validate(cfg).errors.join(' | ');
  assert.match(errs(base({ contactEmail: '' })), /contactEmail is required/);
  assert.match(errs(base({ contactEmail: 'nope' })), /does not look like an email/);
  assert.match(errs(base({ mode: 'popup' })), /mode must be one of/);
  assert.match(errs(base({ form: { endpoint: 'http://insecure.example.com' } })), /must be an https/);
  assert.match(errs(base({ accent: 'teal' })), /6-digit hex/);
  assert.match(errs(base({ dir: 'up' })), /ltr or rtl/);
  assert.match(errs(base({ variants: { a: { headline: 'x' } } })), /not "a"/);
  assert.throws(() => renderPage(base({ headline: '' })), PageError);
});

test('preorder pages must state delivery and refund terms', () => {
  const errs = validate(base({ mode: 'preorder', price: '$149' })).errors.join(' | ');
  assert.match(errs, /paymentLink/);
  assert.match(errs, /preorder\.delivery/);
  assert.match(errs, /preorder\.refund/);
  const html = renderPage(base({
    mode: 'preorder', price: '$149', paymentLink: 'https://pay.example.com/x',
    preorder: { delivery: 'Ships in February.', refund: 'Full refund before it ships.' },
  }));
  assert.match(html, /This is a pre-order\./);
  assert.match(html, /Ships in February\./);
  assert.match(html, /Full refund before it ships\./);
  assert.doesNotMatch(html, /<form/);
});

test('fake door pages reveal honestly and warn without a price', () => {
  const cfg = base({ mode: 'fakedoor', cta: 'Start now' });
  assert.ok(validate(cfg).warnings.some((w) => /show the price/.test(w)));
  const html = renderPage({ ...cfg, price: '$29 a month' });
  assert.match(html, /data-sf="cta"/);
  assert.match(html, /data-sf="reveal" hidden/);
  assert.match(html, /You have not been charged and no account was created/);
});

test('invented proof is flagged', () => {
  const w = (over) => validate(base(over)).warnings.join(' | ');
  assert.match(w({ sub: 'Trusted by teams everywhere' }), /trusted by/);
  assert.match(w({ headline: 'Join 10,000+ happy customers' }), /customer count/);
  assert.match(w({ sub: 'Only 5 spots left' }), /scarcity/);
  assert.match(w({ sub: 'As seen on TV' }), /press claim/);
  assert.equal(validate(base()).warnings.length, 0);
});

test('preview mode is loud when there is nowhere to send signups', () => {
  const cfg = base({ form: { endpoint: '' } });
  assert.ok(validate(cfg).warnings.some((w) => /preview/.test(w)));
  assert.match(renderPage(cfg), /Preview only: no form endpoint is set/);
});

test('right-to-left and accent colour', () => {
  const html = renderPage(base({ dir: 'rtl', lang: 'ar', accent: '#ffe066' }));
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /--btn:#ffe066;--btn-ink:#000000/);
  assert.match(renderPage(base({ accent: '#0f766e' })), /--btn:#0f766e;--btn-ink:#ffffff/);
});

test('starter config comes from the claim and the test type', () => {
  const state = { name: 'Platewise', claim: { customer: 'gym owners', offer: 'branded meal plans', problem: 'lose members', alternative: 'referrals', price: '$149' } };
  const wait = starterConfig(state, { id: 'smoke-1', type: 'page' });
  assert.equal(wait.mode, 'waitlist');
  assert.equal(wait.headline, 'Branded meal plans');
  assert.equal(wait.price, '$149');
  assert.equal(starterConfig(state, { id: 'd', type: 'fakedoor' }).mode, 'fakedoor');
  const pre = starterConfig(state, { id: 'p', type: 'preorder' });
  assert.equal(pre.mode, 'preorder');
  assert.ok('paymentLink' in pre && 'preorder' in pre);
  assert.ok(validate(wait).errors.some((e) => /contactEmail/.test(e)), 'the starter does not build until an address is set');
});
