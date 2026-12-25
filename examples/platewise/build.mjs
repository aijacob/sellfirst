#!/usr/bin/env node
// Rebuilds the Platewise example from scratch, with fixed dates so the ledger
// hashes come out the same every time. Platewise is invented: the customers,
// numbers and sources are illustrations, not research.
//
//   node examples/platewise/build.mjs [output-dir]

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cli = resolve(here, '..', '..', 'skills', 'sellfirst', 'scripts', 'sellfirst.mjs');
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const out = resolve(args.find((a) => !a.startsWith('--')) || join(here, 'sellfirst'));

function run(at, args) {
  const text = execFileSync(process.execPath, [cli, ...args, '--dir', out], {
    env: { ...process.env, SELLFIRST_NOW: at },
    encoding: 'utf8',
  });
  if (!quiet) process.stdout.write(`\n$ sellfirst ${args.join(' ')}\n${text}`);
  return text;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// 2 Nov: the first idea, a consumer app.
run('2026-11-02T08:10:00Z', ['init', '--name', 'Platewise', '--owner', 'Old Port']);
run('2026-11-02T08:25:00Z', [
  'claim',
  '--customer', 'Busy parents of school-age children',
  '--problem', 'run out of dinner ideas by midweek',
  '--alternative', 'scrolling recipe sites and ordering takeaway',
  '--offer', 'a weekly meal plan and shopping list built around what the family will eat',
  '--price', '$6 a month',
  '--channel', 'Instagram and Facebook ads aimed at parents',
]);
run('2026-11-02T09:40:00Z', [
  'desk', '--verdict', 'proceed',
  '--summary', 'Crowded but alive: people already pay for this, so the question is whether we can afford to reach them.',
  '--riskiest', 'A $6 subscription cannot pay for a paid click.',
  '--finding', 'Several meal-planning apps already sell to parents at $5 to $10 a month :: https://example.com/meal-planner-roundup',
  '--finding', 'Parents describe the midweek dinner problem in their own words on parenting forums :: https://example.com/forum-thread',
]);
run('2026-11-02T10:05:00Z', [
  'note',
  'Ran the math on v1 before building anything: at $0.90 a click, 16% of ad visitors would have to become paying customers. No test locked. Changing the customer and the price.',
]);

// 4 Nov: the pivot. Same product, sold to a business that already sells add-ons.
run('2026-11-04T07:50:00Z', [
  'claim',
  '--customer', 'Independent gym owners in the UAE',
  '--problem', 'lose members who ask for nutrition help they cannot give',
  '--alternative', 'sending them to outside nutritionists',
  '--offer', 'branded weekly meal plans they can resell to members',
  '--price', '$149 a month per gym',
  '--channel', 'paid social first, then direct messages to a list of 1,800 independent gyms',
  '--why', 'A $6 consumer subscription cannot pay for its own acquisition. Gyms already sell add-ons and can pay a business price.',
]);
run('2026-11-04T09:15:00Z', [
  'desk', '--verdict', 'proceed',
  '--summary', 'Owners already buy in this category and no one sells a white-label version locally.',
  '--riskiest', 'Owners will not respond to a cold approach about this.',
  '--finding', 'Gym management platforms list nutrition coaching as a paid add-on :: https://example.com/gym-software-addons',
  '--finding', 'General meal-plan tools sell coach plans at $50 to $200 a month, which anchors the price :: https://example.com/coach-plan-pricing',
  '--finding', 'No white-label meal plan product found that targets independent gyms in the Gulf',
]);

// 5 Nov: test one, a landing page behind paid social.
run('2026-11-05T08:30:00Z', [
  'lock', '--id', 'ads-page-1', '--type', 'page',
  '--hypothesis', 'Gym owners who click a paid social ad will join the early access list for branded meal plans at $149 a month.',
  '--unit', 'a unique visitor arriving from the ad set aimed at gym owners in the UAE',
  '--success', 'submitted the early access form with a work email',
  '--kill', '2.37%', '--pass', '5.92%',
  '--deadline', '2026-11-19', '--budget', '450',
  '--rationale', 'sellfirst math, cost route: lifetime value $1,773, so at most $591 per customer. At $2.80 a click, 0.47% of visitors must end up paying. Pass assumes 8% of signups become customers, kill assumes 20%.',
]);
run('2026-11-08T17:00:00Z', ['record', 'ads-page-1', '--n', '60', '--x', '2', '--spend', '168.00']);
run('2026-11-13T17:00:00Z', ['record', 'ads-page-1', '--n', '141', '--x', '3', '--spend', '394.80']);
run('2026-11-13T17:20:00Z', [
  'close', 'ads-page-1',
  '--decision', 'Kill the channel, keep the claim. Owners do not sign up from an ad. Try asking them directly.',
]);

// 16 Nov: test two, the same claim through direct outreach.
run('2026-11-16T08:00:00Z', [
  'lock', '--id', 'outreach-1', '--type', 'outreach',
  '--hypothesis', 'Gym owners will reply with interest to a short, honest message about reselling branded meal plans.',
  '--unit', 'one owner sent the message once, with no follow-up counted',
  '--success', 'a reply asking for details, pricing or a call',
  '--kill', '7.4%', '--pass', '14.8%',
  '--deadline', '2026-11-30',
  '--rationale', 'sellfirst math, audience route: 40 gyms from 1,800 reachable is 2.2% end to end. Pass assumes 15% of interested replies become customers, kill assumes 30%.',
]);
run('2026-11-17T12:00:00Z', [
  'amend', 'outreach-1', '--field', 'deadline', '--to', '2026-12-02',
  '--reason', 'Cleaning the contact list took two extra days. No messages had gone out yet.',
]);
run('2026-11-21T16:00:00Z', ['record', 'outreach-1', '--n', '40', '--x', '7']);
run('2026-11-25T16:00:00Z', ['record', 'outreach-1', '--n', '80', '--x', '14', '--note', 'Replies counted by hand against the success definition. Two polite refusals not counted.']);
run('2026-11-25T16:30:00Z', ['close', 'outreach-1', '--decision', 'Climb. Ask the interested owners for a deposit.']);

// 26 Nov: test three, money.
run('2026-11-26T09:00:00Z', [
  'lock', '--id', 'presale-1', '--type', 'preorder', '--count',
  '--hypothesis', 'At least 3 of the interested owners will pay a refundable $149 deposit for the first month before anything is built.',
  '--unit', 'an interested owner who was sent the pre-order link after a call',
  '--success', 'paid the $149 deposit',
  '--kill', '0', '--pass', '3',
  '--deadline', '2026-12-10',
  '--rationale', 'Three deposits from 14 interested owners is 21%, above the 15% the outreach lines assumed. Zero would mean interest without intent.',
]);
run('2026-12-03T15:00:00Z', ['record', 'presale-1', '--n', '9', '--x', '2']);
run('2026-12-08T15:00:00Z', ['record', 'presale-1', '--n', '14', '--x', '4']);
run('2026-12-08T15:20:00Z', ['close', 'presale-1', '--decision', 'Build the smallest version, for these four gyms first.']);

// The page that test one used, and the evidence report.
const page = {
  testId: 'ads-page-1',
  mode: 'waitlist',
  lang: 'en',
  dir: 'ltr',
  brand: 'Platewise',
  audience: 'For independent gym owners',
  headline: "Sell meal plans under your gym's name",
  sub: 'Platewise writes a weekly meal plan for each member and puts your logo on it. You set the price and keep the difference.',
  cta: 'Get early access',
  price: '$149 a month per gym, for as many members as you like.',
  benefits: [
    { title: 'A reason for members to stay', text: 'Nutrition help is the thing they ask for and the thing you cannot staff.' },
    { title: 'Income that does not need floor space', text: 'Charge members what you like. The plan costs you the same.' },
    { title: 'Nothing for your trainers to learn', text: 'Members answer six questions. The plan arrives on Monday.' },
  ],
  steps: [
    'Send us your logo and the price you want to charge.',
    'Members sign up through a link with your name on it.',
    'Every Monday they get a plan and a shopping list. You get the payment.',
  ],
  faq: [
    { q: 'Is it open yet?', a: 'No. We are checking that enough gym owners want this before we build it. If you join the list, you hear first.' },
    { q: 'Who writes the plans?', a: 'Software drafts them from what each member tells us, and a registered dietitian reviews the templates.' },
  ],
  founderNote: null,
  contactEmail: 'hello@example.com',
  form: { endpoint: '', fields: {} },
  analytics: '',
  eventEndpoint: '',
  variants: { b: { headline: 'Your members want nutrition help. Sell it to them.' } },
  split: false,
  accent: '',
  index: false,
};
mkdirSync(join(out, 'pages', 'ads-page-1'), { recursive: true });
writeFileSync(join(out, 'pages', 'ads-page-1', 'page.json'), `${JSON.stringify(page, null, 2)}\n`);
run('2026-12-09T09:00:00Z', ['page', 'ads-page-1']);
run('2026-12-09T09:00:00Z', ['report']);
run('2026-12-09T09:00:00Z', ['status']);
