# The smoke-test page

Contents: what the page is for, building it, the config, where signups go, counting visitors, getting it online, traffic, variants, other languages, restyling, fake door and pre-order modes.

## What the page is for

It makes one promise to one kind of customer and asks for one action. It is a measuring instrument, not a website. Everything on it either helps the right person decide in under a minute or is noise in the measurement.

So: the customer named at the top, the outcome as the headline, what it is in a sentence, the price, and the form. Short proof of how it works. Nothing invented.

## Building it

```bash
sellfirst page smoke-1 --init     # writes sellfirst/pages/smoke-1/page.json from the claim
# edit page.json
sellfirst page smoke-1            # writes sellfirst/pages/smoke-1/index.html
```

The starter config is a skeleton. Rewrite the copy. The best source is the customers' own words from interviews, reviews of the alternatives and the forum threads found in the desk check.

The output is one HTML file with no dependencies and no requests of its own. Open it locally and read it on a phone-sized window before it goes anywhere.

## The config

```json
{
  "testId": "smoke-1",
  "mode": "waitlist",
  "brand": "Platewise",
  "audience": "For independent gym owners",
  "headline": "Sell meal plans under your gym's name",
  "sub": "Platewise writes a weekly meal plan for each member and puts your logo on it. You set the price and keep the difference.",
  "cta": "Get early access",
  "price": "$149 a month per gym, for as many members as you like.",
  "benefits": [{ "title": "A reason for members to stay", "text": "Nutrition help is what they ask for and what you cannot staff." }],
  "steps": ["Send us your logo and your price.", "Members sign up through your link.", "They get a plan every Monday. You get the payment."],
  "faq": [{ "q": "Is it open yet?", "a": "No. We are checking that enough owners want it before we build it." }],
  "founderNote": { "text": "I ran a gym for six years and lost members over this.", "name": "A real name", "role": "Founder" },
  "contactEmail": "you@yourdomain.com",
  "form": { "endpoint": "https://...", "fields": { "access_key": "..." }, "emailField": "email" },
  "analytics": "<script defer src=\"https://your-analytics-provider.example/script.js\"></script>",
  "variants": { "b": { "headline": "Your members want nutrition help. Sell it to them." } },
  "split": false,
  "accent": "#0f766e",
  "lang": "en",
  "dir": "ltr",
  "index": false
}
```

Required: `testId`, `mode`, `brand`, `headline`, `sub`, `contactEmail`. Everything else is optional.

Copy rules that protect the measurement:

- **Name the customer** in `audience`. People who are not the customer should be able to tell and leave.
- **Headline is the outcome**, in words the customer uses. No category names, no adjectives doing the work.
- **Show the price.** A page without one measures curiosity. If the price is the thing being tested, it must be on the page.
- **Three or four `benefits` at most**, each one sentence. `steps` only if it really is a sequence.
- **`founderNote` only if it is true** and signed with a real name. There is no testimonial field, on purpose.
- The engine warns when the copy contains a customer count, "trusted by", a press claim or scarcity. Remove those unless they are literally true today.

## Where signups go

The form posts to `form.endpoint` with the email plus hidden fields the page fills in by itself: `sf_test`, `sf_variant`, `sf_page`, `sf_referrer` and any `utm_` parameters from the URL. Any form backend that accepts a plain form post works. Hosted form services give you an endpoint URL and sometimes a key, which goes in `form.fields`. A serverless function or a row in a database works equally well.

With no endpoint, the page runs in preview: the form appears to work, nothing is saved, and a red bar across the bottom says so. Never send traffic to a page showing that bar.

The founder creates the form backend account and pastes the endpoint. Do not create accounts on their behalf.

## Counting visitors

A rate needs a denominator. `--unit` in the lock says what a visitor is, and the count comes from analytics:

- Paste the provider's snippet into `analytics`. It is inserted into the page head as written.
- The page reports `cta_click`, `signup` and `preorder_click` to whichever of the common analytics libraries it finds on the page, and to `eventEndpoint` if one is set.
- Count unique visitors from the test's traffic source only (filter by the `utm_` tags or the referrer). Then:

```bash
sellfirst record smoke-1 --n 141 --x 3 --spend 394.80
```

`--n` is unique visitors from that source so far. `--x` is unique emails submitted with this `testId`, with the founder's own test entries removed. Cross-check the visitor count against the click count in the ad account: a large gap means bots, accidental taps or a broken tag.

## Getting it online

It is a static file, so anything that serves HTML will do: a static host, object storage with a public URL, the founder's existing site in a subfolder. A plain domain reads as more credible than a long generated one, which matters for the measurement.

Putting a page on the public internet is the founder's decision. Have it ready, say exactly what will be published and where, and ask before running any deploy command. The page is marked `noindex` unless `index` is true.

## Traffic

Send every visitor through a link with `utm_source` and `utm_campaign` so sources can be told apart. Use the channel from the claim and only that channel. If the claim says Reddit ads to freelancers, a post to the founder's own followers is a different test.

For paid traffic, the narrowest targeting and placement the platform offers, a daily cap, and the budget from the lock as the hard stop. Draft the ad in the same words as the headline so the click and the page make the same promise. Spending the money is the founder's action.

## Variants

To compare two headlines, add entries under `variants` (`headline`, `sub`, `cta`). The base page is `a`.

- `?v=b` in the URL forces a variant. Use this when each ad points at its own variant.
- `"split": true` assigns each new visitor at random and remembers it.

Every signup carries `sf_variant`. The locked test is judged on all variants together. To see whether one variant is really ahead:

```bash
sellfirst compare --a 12/200 --b 21/205
```

Smoke tests are usually too small to separate two headlines. When the engine says "no reliable difference", believe it.

## Other languages and right-to-left

Set `lang` and `dir` (`"rtl"` for Arabic, Hebrew and so on). The layout uses logical properties, so it mirrors correctly. Every fixed string can be replaced: `formLabel`, `privacy`, `notLive`, `doneTitle`, `doneText`, `badEmailText`, `failedText`, `benefitsTitle`, `stepsTitle`, `priceTitle`, `faqTitle`, `noteTitle`, and for the other modes `revealCta`, `reveal.title`, `reveal.text` and `preorderLabel`.

## Restyling

The generated look is deliberately plain. Restyle it to fit the product: type, colour, spacing, an image of the real thing if one exists. Keep these or the measurement breaks:

- every `data-sf="..."` attribute
- the inline script at the end of the body
- the form's hidden honeypot input
- the honest lines: the "not open yet" note, the privacy line, the contact address

`accent` (a hex colour) recolours the button without touching the CSS. For anything more, edit the HTML that was generated, or rebuild from the config and apply the changes again.

Do not add a mock product screenshot that implies the product exists. A sketch labelled as a sketch is fine.

## Fake door mode

`"mode": "fakedoor"` shows the price and a call to action that looks live. The click is the measured event. It opens a note in place: the product is not open, nothing was charged, no account was created, leave an email to be told when it opens. Use `reveal.title` and `reveal.text` to change the wording, not the substance.

## Pre-order mode

`"mode": "preorder"` replaces the form with a link to a real payment page and prints the terms beside it.

```json
{
  "mode": "preorder",
  "price": "$149 for the first month",
  "cta": "Pre-order for $149",
  "paymentLink": "https://...",
  "preorder": {
    "delivery": "The first plans go out in February 2027.",
    "refund": "Full refund on request at any time before your first plan arrives."
  }
}
```

The engine refuses to build this mode without a delivery line and a refund line. The count of paid orders comes from the payment provider, not the page. The founder creates the payment link.
