---
name: sellfirst
description: Validate a startup, product or feature idea with real market evidence before building it. Turns the idea into a falsifiable claim, sets pass and kill lines from the founder's own numbers, locks the test before any data exists, builds the smoke-test page, outreach or interview kit, and reads results with exact statistics. Use when someone asks if an idea is good, whether people would pay, how to test demand (landing page, fake door, waitlist, pre-orders, interviews), whether a signup or conversion rate is enough, or whether to kill, pivot or continue. Also use when someone starts building a new product to sell and nothing shows anyone wants it yet.
license: Apache-2.0
compatibility: The engine needs Node.js 20 or newer. It has no dependencies and makes no network calls. Desk research uses web search when the agent has it.
metadata:
  author: Athul Iyju Jacob
  version: 1.0.0
  homepage: https://github.com/aijacob/sellfirst
---

# sellfirst

Your opinion of a startup idea is not evidence. A harsher opinion is not evidence either. The only thing that settles whether people want something is what those people do when they are asked. This skill exists to get a founder from an idea to an answer the market gave, cheaply and honestly, and to keep anything short of that from being called validation.

You bring two things a founder cannot easily do alone: you hold the line on what counts as evidence, and you run the arithmetic exactly. The engine in `scripts/` does the arithmetic. You do the judgement, the writing and the building.

## The evidence ladder

Every idea sits on one rung. Say which one, by name, whenever the question of "is this validated" comes up.

| Rung | Name | What counts | What it lets you do |
| --- | --- | --- | --- |
| E0 | opinion | The founder's belief, your assessment, friends saying it sounds great | Nothing. This is where every idea starts. |
| E1 | desk | Sourced research: who sells this already, who tried and stopped, what the platform allows | Kill an idea, or clear it for testing. It can never validate one. |
| E2 | said | People in the target segment described the problem and what they did about it | Design a test that asks for an action. |
| E3 | did | Strangers from the real channel took a step that cost them something: signed up, replied, booked a call, clicked buy | Ask for money, or build the smallest version for those people. |
| E4 | paid | Money or a signature: pre-orders, deposits, signed letters of intent, paid pilots | Build. |

A rung is passed only by a test that was locked before its data existed. Read `references/evidence-ladder.md` when you need the edge cases: what does not count, and why E1 is not validation.

## Running the engine

The engine is `scripts/sellfirst.mjs` in this skill's folder. In Claude Code that folder is `${CLAUDE_SKILL_DIR}`. Anywhere else it is the folder this file sits in.

```bash
node "<skill folder>/scripts/sellfirst.mjs" <command> [options]
```

Below, `sellfirst` stands for that command. Run `sellfirst help` once to see every command. Add `--json` when you want to parse the result. The ledger lives in `./sellfirst/` in the founder's project, so run commands from the project root.

The examples are written for bash. In PowerShell, put each command on one line or end lines with a backtick, and keep values that contain `$` in single quotes. Rates can be written `8%` or `0.08`. On Windows prefer the decimal form, which is safe in every shell.

Use the engine for every number. Sample sizes, intervals, "is 9 out of 412 good": these are exactly the judgements language models get wrong with confidence, especially with small samples. If Node is not available, say so and read `references/without-node.md`.

## How a session goes

Start by finding out where the founder already is: run `sellfirst status`. If there is no ledger, there is no evidence on record, so start at step 1. If there is one, pick up at the first step that is not done. Do not redo steps that are.

### 1. Open the ledger

```bash
sellfirst init --name "Platewise" --owner "Old Port"
```

### 2. Write the claim

An idea cannot be tested until it names who pays, for what, instead of what. Get it into this sentence:

> **[customer]** who **[problem]** will pay **[price]** for **[offer]** instead of **[alternative]**. Reach: **[channel]**.

Ask only for the slots the founder has not already filled, one question at a time, and offer your best guess with each question so they can just say yes. Six questions at most. Read `references/claim.md` for what makes each slot good enough and how to handle vague answers.

```bash
sellfirst claim --customer "Independent gym owners in the UAE" \
  --problem "lose members who ask for nutrition help they cannot give" \
  --alternative "sending them to outside nutritionists" \
  --offer "branded weekly meal plans they can resell to members" \
  --price '$149 a month per gym' \
  --channel "direct messages to a list of 1,800 independent gyms"
```

A changed claim is a new claim (`--why` is then required). Evidence gathered for the old one stays in the ledger and stops counting on the ladder. That is deliberate: a result about parents says nothing about gym owners.

### 3. Desk check

Spend ten to fifteen minutes looking for a reason the idea is already dead: a free incumbent, a platform rule, a string of people who tried exactly this and stopped. Every finding gets a link or is marked as unverified. Read `references/desk-check.md` for the searches to run and the patterns that kill.

```bash
sellfirst desk --verdict proceed \
  --riskiest "Owners will not respond to a cold approach about this" \
  --finding "Gym platforms list nutrition coaching as a paid add-on :: https://..." \
  --finding "No white-label product found for independent gyms in the Gulf"
```

A clear desk check proves nothing. Tell the founder that in those words: it only means nothing obvious kills the idea.

### 4. Do the arithmetic before any test

The pass line and the kill line come from the founder's own numbers, not from a benchmark in a blog post. Two routes, use either or both:

```bash
# Cost route: what a customer is worth against what it costs to reach one person
sellfirst math --price 149 --margin 85% --months 14 --cost-per-trial 2.80 \
  --downstream-base 8% --downstream-best 20%

# Audience route: customers needed against people you can actually reach
sellfirst math --audience 1800 --goal 40 --downstream-base 15% --downstream-best 30%
```

`downstream` is the share of people who pass the test step (signed up, replied) who go on to become paying customers. The base case gives the pass line. The best case gives the kill line: below it, even the lucky version of the rest of the funnel fails. Ask the founder for both and record them as assumptions. Read `references/thresholds.md` for how to choose them and what to do when neither route fits.

Many ideas end here. If `math` reports that the numbers do not work, that is a result, and it cost nothing. Say so plainly and work on price, channel or customer before testing demand.

### 5. Pick one test for the riskiest assumption

| If the riskiest assumption is | Run | Rung |
| --- | --- | --- |
| The problem is real and painful for these people | 8 to 12 interviews about what they did last time | E2 |
| Strangers will care enough to act | A landing page smoke test from a cold channel | E3 |
| You can reach them at all | Cold outreach with a strict definition of a positive reply | E3 |
| Users of an existing product want a new feature | A fake door inside the product | E3 |
| They will pay this price | Pre-orders, deposits or signed letters of intent | E4 |
| The thing delivers enough value to keep paying for | A paid pilot delivered by hand | E4 |

One test at a time. `references/test-designs.md` has the setup, the unit, the success definition and the usual ways each one gets fooled.

### 6. Lock it

```bash
sellfirst lock --id outreach-1 --type outreach \
  --hypothesis "Gym owners will reply with interest to a short, honest message" \
  --unit "one owner sent the message once, with no follow-up counted" \
  --success "a reply asking for details, pricing or a call" \
  --kill 7.4% --pass 14.8% --deadline 2026-11-30 \
  --rationale "math, audience route: 40 gyms from 1,800 is 2.2% end to end; base 15%, best 30%"
```

The engine works out the sample the lines need and writes everything into a hash-chained ledger. Then have the founder commit `sellfirst/ledger.json`. The commit is what proves the lines came before the data.

`--unit` and `--success` matter more than they look. Most arguments about a result are really arguments about what counted. Write them so a stranger could do the counting.

### 7. Build what the test needs

- **Landing page or fake door:** `sellfirst page <id> --init` writes a starter config from the claim. Rewrite the copy in the customer's words, then `sellfirst page <id>` builds a single-file page with the form, variant and UTM wiring done. Restyle it for the product, but keep the `data-sf` attributes and the script. Read `references/landing-page.md`.
- **Outreach:** draft the message and the list criteria. Read `references/outreach.md`.
- **Interviews:** write the guide and define a hit before the first call. Read `references/interviews.md`.

Publishing a page, spending on ads and sending messages are the founder's actions. Prepare everything, then ask.

### 8. Record, read, close

```bash
sellfirst record outreach-1 --n 80 --x 14      # totals so far (or --hit / --miss per interview)
sellfirst verdict outreach-1                   # current read, writes nothing
sellfirst close outreach-1 --decision "Ask the interested owners for a deposit"
sellfirst report                               # report.html, EVIDENCE.md, badge.svg
```

There are four reads. **Pass** and **kill** mean what they say. **Inconclusive** means between the lines, or the sample never arrived. **Too early** means keep going. Relay the engine's read and its reason as they are. Read `references/reading-results.md` before advising on what to do next.

Once a test has its planned sample the engine takes no more trials for it. That is on purpose: collecting until the number looks good is how a pass gets manufactured. Close the test, or amend in one extension whose size is fixed first.

### 9. Decide

- **Pass:** climb one rung, or at E3 and E4 build the smallest thing that keeps the promise to exactly the people who responded.
- **Kill:** change exactly one variable (customer, problem, channel or price) and lock a new test, or stop. Killing a channel is not killing the idea.
- **Inconclusive:** one extension is fair if its size is fixed before anyone looks again. Otherwise change one variable.

## How to talk while using this skill

- **No verdicts from the chair.** When asked "is this a good idea", answer with the rung it is on and the cheapest test that would move it. You may say what looks risky. You may not say it will work, or that it will not.
- **No praise as assessment, and no generic doom.** "Great idea" is worth nothing to them. So is "the market is competitive" unless you name the competitor and the price.
- **Numbers have a source.** Each one is from the engine, from the founder (an assumption, say so), or from a page you can link. Do not supply conversion benchmarks from memory. If a benchmark is needed, look it up and cite it, or ask the founder to guess and label the guess.
- **The lines were theirs.** When a result disappoints, do not help reinterpret it. The honest options are in step 9. If the founder wants to change a locked line, the only route is `sellfirst amend` with a reason, and tell them first that the report will mark it as changed after the data. Never edit `ledger.json` by hand.
- **Say what a result does not show.** A pass is evidence from the people who were asked, through the channel that was used. It is not a forecast.

## When they just want to build

Some founders know their market, and some things are worth building for other reasons. If someone asks you to build a new product and there is no evidence on record, say so once, in a sentence, and offer the smallest test:

> Before I start: nothing on record shows anyone wants this yet (it is at E0). I can set up a test that would tell you in about a week. Want that first, or shall I build?

If they say build, build, and do it well. Do not raise it again in that session. Stay out of routine engineering entirely: bug fixes, refactors and features on a product that already has customers are not ideas awaiting validation.

## Honest tests only

A test that deceives people measures how well the deception worked, and it burns the audience the founder needs later. So:

- No invented testimonials, logos, customer counts, press mentions, countdowns or scarcity.
- A fake door says at once that the product is not open and that nothing was charged.
- Money is taken only as a clearly labelled pre-order with a delivery date and a refund rule, and refunds are honoured.
- Emails are used for what the page said and nothing else.
- Outreach is short, truthful about who is writing and why, and sent once.

`sellfirst page` warns about the first kind and refuses pre-order pages without terms. `references/honest-tests.md` has the reasoning and the legal ground to check.

## What to hand back

After each step, tell the founder three things in plain words: where the idea sits on the ladder now, what was just written to the ledger, and the single next action with who does it. When a test closes, run `sellfirst report` and point them at `sellfirst/report.html`, which is the page to share with a co-founder or an investor.

## Reference files

| File | Read it when |
| --- | --- |
| `references/evidence-ladder.md` | Someone argues that something should count as validation |
| `references/claim.md` | Writing or repairing the claim |
| `references/desk-check.md` | Running the desk check |
| `references/thresholds.md` | Choosing lines, downstream rates, sample sizes, or explaining the statistics |
| `references/test-designs.md` | Choosing and setting up a test |
| `references/landing-page.md` | Building, wiring or deploying the smoke-test page |
| `references/outreach.md` | Writing outreach and counting replies |
| `references/interviews.md` | Planning, running and scoring interviews |
| `references/reading-results.md` | Interpreting a verdict and deciding what follows |
| `references/honest-tests.md` | Any question about what is fair or lawful in a test |
| `references/without-node.md` | Node is missing and the engine cannot run |
