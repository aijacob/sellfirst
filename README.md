<p align="center">
  <img src="docs/banner.png" alt="sellfirst: startup idea validation for AI agents. Lock the test before you see the data." width="100%">
</p>

<h1 align="center">sellfirst: validate a startup idea before you build it</h1>

<p align="center">
  <strong>An open-source skill for Claude and other AI agents that replaces "great idea!" with a real demand test.</strong>
</p>

<p align="center">
  <a href="https://github.com/aijacob/sellfirst/actions/workflows/ci.yml"><img src="https://github.com/aijacob/sellfirst/actions/workflows/ci.yml/badge.svg" alt="ci"></a>
  <a href="https://www.npmjs.com/package/sellfirst"><img src="https://img.shields.io/npm/v/sellfirst?color=17211b" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache_2.0-17211b" alt="license: Apache 2.0"></a>
  <img src="https://img.shields.io/badge/node-20%2B-17211b" alt="node 20 or newer">
  <img src="https://img.shields.io/badge/dependencies-0-0d5f27" alt="zero dependencies">
  <img src="https://img.shields.io/badge/agent-skill-0d5f27" alt="agent skill">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> |
  <a href="#how-it-works">How it works</a> |
  <a href="#worked-example-one-startup-idea-start-to-finish">Example</a> |
  <a href="#how-many-visitors-does-a-landing-page-smoke-test-need">Sample sizes</a> |
  <a href="#the-evidence-ladder">Evidence ladder</a> |
  <a href="#faq">FAQ</a>
</p>

AI will build your idea in a weekend, and it will tell you the idea is great while it does. Neither one is evidence that anyone wants it.

**sellfirst is a startup idea validation tool that runs inside your AI agent.** It turns an idea into one claim that can be wrong, works out a pass line and a kill line from your own price and costs, and locks both before any data exists. Then it builds the landing page smoke test, fake door, outreach or customer interview kit, reads the result with exact statistics, and tells you how strong your evidence is: opinion, desk, said, did or paid.

<p align="center">
  <img src="docs/report.png" alt="Startup validation report from sellfirst: an evidence ladder with E3 and E4 passed and a stamp reading passed, E4, paid" width="760">
</p>

## At a glance

| | |
| --- | --- |
| What it does | Tests demand for a startup, SaaS, product or feature idea before you build it |
| Who it is for | Founders, indie hackers, product managers and anyone about to vibe code a product |
| Tests it runs | Landing page smoke test, fake door, cold outreach, customer interviews, surveys, pre-orders, letters of intent, paid pilots |
| What you get | A pass, kill or inconclusive verdict, an evidence report and a tamper-evident ledger |
| Works with | Claude, Claude Code, any agent that reads Agent Skills, or your terminal |
| Needs | Node.js 20 or newer. No dependencies, no account, no network calls from the engine |
| Price | Free, Apache 2.0 licensed |

## Quick start

In Claude Code:

```
/plugin marketplace add aijacob/sellfirst
/plugin install sellfirst@sellfirst
```

In Codex, Cursor, Gemini CLI, Copilot and other agents that read Agent Skills:

```
npx skills add aijacob/sellfirst
```

In Claude on the web or desktop, download `sellfirst.skill` from the [latest release](https://github.com/aijacob/sellfirst/releases/latest). On the Plugins page choose Add, then Upload plugin.

From the command line, with no agent:

```
npx sellfirst help
```

Then talk to your agent the way you already do:

- "I want to build a scheduling tool for dog groomers. Is it a good idea?"
- "Set up a smoke test for this before I build anything."
- "I got 9 signups from 412 visitors. Is that good?"
- "Three customer interviews went well. Am I validated?"
- "Should I kill this, pivot or keep going?"

It answers with the rung the idea is on and the cheapest test that would move it. Everything it writes goes into `./sellfirst/` in your project. Commit that folder.

Without Node the skill still runs the conversation, the test design and the copy, and does the arithmetic by hand with every figure labelled approximate.

## How it works

<p align="center">
  <img src="docs/how-it-works.png" alt="How to validate a startup idea with sellfirst: claim, desk check, arithmetic, lock, test, then a pass, kill or between-the-lines verdict" width="100%">
</p>

1. **Claim.** Who pays, how much, for what, instead of what, and how you reach them.
2. **Desk check.** Who sells this already, and who tried and stopped. It can kill an idea but never validate one.
3. **Arithmetic.** The conversion rate your business needs, worked out from price, margin, lifetime and cost per visitor.
4. **Lock.** The hypothesis, both lines, the sample size and the deadline go into a hash-chained ledger before the first visitor.
5. **Test.** Your agent builds the page, the messages or the interview script. You decide when it goes out.
6. **Verdict.** Pass, kill, inconclusive or too early, with the interval and the reason.

## How is this different from asking an AI if my idea is good?

Ask an assistant whether your idea is good and you get an opinion. Ask it to be brutal and you get a harsher opinion. sellfirst files both at the bottom of the ladder.

| | Asking an AI assistant | A landing page on its own | sellfirst |
| --- | --- | --- | --- |
| Evidence comes from | The model | Real visitors | Real people, through the channel you would sell in |
| Success is defined | Never | Usually after the numbers are in | Before any data exists |
| The bar comes from | Tone | Someone else's benchmark | Your price, margin and cost per visitor |
| Small samples | Guessed | Left to you | Exact binomial statistics |
| Can it say no? | If you ask it to | No | Yes, and it records why |

## The evidence ladder

| Rung | Name | What counts | What it lets you do |
| --- | --- | --- | --- |
| E0 | opinion | Your belief, an assistant's assessment, friends saying it sounds great | Nothing. Every idea starts here. |
| E1 | desk | Sourced research: who sells this already, who tried and stopped | Kill an idea or clear it for testing. It never validates one. |
| E2 | said | People in the segment described the problem and what they did about it | Design a test that asks for an action. |
| E3 | did | Strangers from the real channel signed up, replied, booked or clicked buy | Ask for money, or build the smallest version for those people. |
| E4 | paid | Pre-orders, deposits, signed letters of intent, paid pilots | Build. |

A rung is passed only by a test that was locked before its data existed. Change the claim and the old evidence stays in the ledger but stops counting, because a result about parents says nothing about gym owners.

## How many visitors does a landing page smoke test need?

Often between 40 and 200, if you decide first what would make you stop. These are the smallest samples where a dead idea passes at most 5% of the time and a viable one is killed at most 5% of the time:

| Kill at or below | Pass at or above | Visitors needed |
| --- | --- | --- |
| 1% | 3% | 157 |
| 2% | 5% | 124 |
| 3% | 6% | 173 |
| 4% | 9% | 84 |
| 5% | 10% | 103 |
| 10% | 20% | 44 |

A result between the two lines is inconclusive on purpose. The same arithmetic covers customer interviews: if 30% or fewer having the problem would stop you and 60% would convince you, you need 11 interviews. Get your own number with `sellfirst plan --kill 2% --pass 5%`.

## What is a good landing page conversion rate?

"A good landing page converts at 5%" is true of somebody else's page, product and price. The useful question is what conversion rate your business needs to exist, and there are two ways to get it.

- When reaching people costs money, take lifetime value (price times margin times months) and divide by three. That is what a customer may cost. Divide the cost of one visitor by it and you have the share of visitors who must end up paying.
- When the limit is how many people exist, divide the customers you need by the people you can reach.

A test measures one step, so that share is divided by what you expect from the rest of the funnel. Your base case gives the pass line. Your best case gives the kill line: below it, even the lucky version of the story fails.

## Worked example: one startup idea, start to finish

[Platewise](examples/platewise) is an invented company. Its ledger is rebuilt by a script, so every number below can be checked.

| Step | What happened | Result |
| --- | --- | --- |
| 1 | Meal plans for busy parents at $6 a month | Dies on arithmetic. Cost: $0 |
| 2 | Same product for gym owners at $149 a month | Pass line 5.9%, kill line 2.4%, 129 visitors |
| 3 | Paid social ads to a smoke-test page | 3 of 141 signed up. **Kill**, for $395 |
| 4 | Direct messages to gym owners | 14 of 80 interested. **Pass** |
| 5 | Pre-sale with a deposit | 4 paid against a line of 3. **Pass, E4** |

Three of 141 would have been easy to explain away. Bad week, wrong creative, give it another hundred clicks. The line was written down eight days earlier, so there was nothing to argue with. The [full evidence file](examples/platewise/sellfirst/EVIDENCE.md) is in the repo.

<details>
<summary><strong>Step 1 in the terminal: the arithmetic says no</strong></summary>

```
$ sellfirst math --price 6 --margin 70% --months 4 --cost-per-trial 0.90 \
    --downstream-base 10% --downstream-best 25%

Lifetime value per customer   $16.80  (4.0 months)
Most you can pay for one      $5.60
Cost route      $0.90 per trial / $5.60 = 16.1% must end up paying (1 in 6.2)

Pass line  160.7%  of trials, if 10.0% of successes become customers (base case)
Kill line  64.3%   of trials, even if 25.0% of them become customers (best case)
Result     Not worth a demand test yet. Your base case needs more than
           everyone to pass the test step, so only the lucky case is even
           arithmetically possible. Fix the price, the cost of reaching
           people, or the audience first.
```

That answer cost nothing, and no landing page would have changed it.

</details>

<details>
<summary><strong>Step 2: pass and kill lines, then the lock</strong></summary>

```
$ sellfirst math --price 149 --margin 85% --months 14 --cost-per-trial 2.80 \
    --downstream-base 8% --downstream-best 20%

Lifetime value per customer   $1,773  (14.0 months)
Most you can pay for one      $591
Cost route      $2.80 per trial / $591 = 0.47% must end up paying (1 in 211)

Pass line  5.9%    of trials, if 8.0% of successes become customers (base case)
Kill line  2.4%    of trials, even if 20.0% of them become customers (best case)
Sample     129 trials, about $361 at this cost per trial
           a dead idea passes 1.2% of the time, a viable one is killed 4.9%

$ sellfirst lock --id ads-page-1 --type page --kill 2.37% --pass 5.92% \
    --deadline 2026-11-19 --budget 450 --hypothesis ... --unit ... --success ... --rationale ...

Locked ads-page-1  (landing page smoke test, E3 did)
  Hypothesis   Gym owners who click a paid social ad will join the early
               access list for branded meal plans at $149 a month.
  One trial    a unique visitor arriving from the ad set aimed at gym owners
               in the UAE
  Success      submitted the early access form with a work email
  Lines        kill 2.4% or below, pass 5.9% or above
  Sample       at least 129 trials, deadline 2026-11-19, budget $450
  Error rates  a dead idea passes 1.2% of the time, a viable idea is killed
               4.9%
  Ledger       entry 7, hash 8e4949cb25916451
  Commit the ledger now. The git commit is what proves the lines came before the
  data.
```

</details>

<details>
<summary><strong>Step 3: the ad test is killed</strong></summary>

```
$ sellfirst record ads-page-1 --n 141 --x 3 --spend 394.80

ads-page-1: KILL
  3 of 141 = 2.1%, at or below the kill line with a full sample.
  90% interval for the true rate: 0.85% to 5.2%.
  Kill line 2.4%, pass line 5.9%, planned sample 129 (reached).
  Chance the true rate is at or above the pass line: 1.7%. At or below the kill
  line: 54.0%.
  Spend $395, $132 per success, $2.80 per trial, budget $450.
  Next: This version did not earn its rung. Change exactly one variable
  (customer, problem, channel or price) and lock a new test, or stop. Re-running
  the same test for a better number is not a new test.
```

Had the founder moved the line at that point, the ledger would have allowed it and said so in the report:

```
$ sellfirst amend ads-page-1 --field pass --to 2.5% --reason "The line felt too strict"

Amended ads-page-1: pass is now 2.5%.
  This change was made after data had been recorded. It is marked that way in
  the report.
```

</details>

<p align="center">
  <img src="docs/test-kill.png" alt="A smoke test result in sellfirst: kill and pass lines on a meter, the observed conversion rate with its 90% interval, and the verdict Kill" width="760">
</p>

## What it builds

A smoke-test page comes from one JSON file. It is a single HTML file with the form, A/B variants, UTM capture, a honeypot and right-to-left support. It tells the visitor the product is not open yet, and it shows a red banner while no form endpoint is set, so you do not pay for traffic to a page that saves nothing.

<p align="center">
  <img src="docs/page.png" alt="A landing page smoke test generated by sellfirst, with an email signup form and a red banner saying signups are not being saved" width="760">
</p>

For outreach, the agent writes the message, the list criteria and the definition of a positive reply before the first send. For interviews, what counts as a hit is fixed before the first call.

The evidence report is `report.html`, one self-contained page to send a co-founder or an investor. `EVIDENCE.md` is the same thing for your repo, and `badge.svg` goes in your README. For the example it reads ![evidence: E4 paid](examples/platewise/sellfirst/badge.svg).

```
[![evidence](sellfirst/badge.svg)](sellfirst/EVIDENCE.md)
```

## Why lock the test first?

If you pick the bar after seeing the numbers, almost any result can pass. Researchers fix this with pre-registration, and sellfirst does the same for a startup idea.

`sellfirst lock` writes the test into `sellfirst/ledger.json`. Each entry carries the hash of the one before it, so editing an old entry breaks every later one, and `sellfirst verify` reports it. A local file can still be rewritten from scratch, so the ledger is tamper-evident and not tamper-proof. The git commit you make right after a lock is what dates it from the outside.

Lines can be amended. Every amendment needs a reason, gets a date, and is marked in the report when it came after data. Once the planned sample is in, the engine takes no more trials, because collecting until the number looks good is how a pass gets manufactured. One extension is allowed if its size is fixed first.

## Honest tests only

A test that deceives people measures how well the deception worked, and it burns the audience you will need later.

- No invented testimonials, logos, customer counts, press mentions, countdowns or scarcity. The page builder warns when it sees them.
- A fake door says at once that the product is not open and that nothing was charged.
- Money is taken only as a labelled pre-order with a delivery date and a refund rule. The page builder refuses to build a pre-order page without both.
- Outreach is short, true about who is writing and why, and sent once.

## The numbers are checked

Language models are confidently wrong about small samples, which is the reason the arithmetic lives in code. The statistics behind every verdict (binomial tails, intervals, posterior probabilities, the A/B comparison) are tested against reference values computed separately with SciPy and statsmodels, and [the script that makes them](test/fixtures/make_reference.py) is in the repo. The sample planner is tested against an independent brute-force search.

```
git clone https://github.com/aijacob/sellfirst && cd sellfirst
node --test
```

## Commands

```
init      open a ledger for an idea
claim     who pays, for what, instead of what, reached how
desk      record a sourced desk check
math      pass and kill lines from your own numbers
plan      the sample two lines need
lock      pre-register a test
record    add results as they come in
verdict   the current read, writes nothing
amend     change a locked field, with a reason, on the record
close     write the final verdict and the decision
compare   is variant B really better than A?
page      build the smoke-test page
report    report.html, EVIDENCE.md and badge.svg
status    claim, ladder and tests at a glance
verify    check the ledger's hash chain
```

`sellfirst help` lists every option. Most commands take `--json`.

## FAQ

### How do I validate a startup idea with AI?

Use the AI to design and build the test, and let strangers supply the answer. Write one claim, work out the conversion rate your business needs, lock the pass and kill lines, then put a landing page, a message or a price in front of people who match the claim. sellfirst walks your agent through those steps.

### What is a smoke test for a startup?

A page or message that offers a product before it exists, to see whether people act. An honest one says the product is not open yet.

### What is a fake door test?

A button for something you have not built. The clicks measure interest, and the next screen says it is not available yet. sellfirst builds one with that message included.

### How many customer interviews are enough?

It depends on what would change your mind. With a kill line of 30% and a pass line of 60%, 11 interviews are enough. Interviews reach rung E2 (said), so a test that asks for an action still comes next.

### Why not ask the model to be brutally honest?

A harsher opinion is still an opinion. It moves you from flattered to discouraged without moving you off E0.

### What if the arithmetic says my idea cannot work?

Then you found out for free. Change the price, the channel or the customer and run it again. In the example that step is what turned a $6 consumer app into a $149 product for gyms.

### Can I cheat?

Yes. You can lie to your own ledger, count your friends as strangers, or rebuild the file. The tool makes self-deception visible and inconvenient, and that is all.

### Does anything leave my machine?

Not through the engine. It reads and writes files in `./sellfirst/` and never opens a connection. The page it builds sends signups to the form endpoint you choose and nowhere else. The desk check uses your agent's own web search, if it has one.

### Do I have to use the whole flow?

No. `sellfirst plan`, `math` and `compare` work alone, with no ledger. And if you tell the agent to build, it builds. It says once that nothing is on record yet, then leaves it alone.

### What does it not do?

It does not write market research reports, score ideas or forecast revenue. A pass is evidence from the people who were asked, through the channel that was used. The notes on consent, pre-orders and cold outreach tell you what to check where you operate, and they are not legal advice.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the ground rules, and the short version is that anything touching the statistics needs a reference value from an independent source.

If sellfirst saved you from building the wrong thing, a star helps the next founder find it.

## Author

Built by [Athul Iyju Jacob](https://athuliyjujacob.com), a marketing lead and independent researcher in Dubai. Useful next to this one: [pagelift](https://github.com/aijacob/pagelift) audits a landing page, [adproof](https://github.com/aijacob/adproof) checks ad copy against platform limits, and [signalflag](https://github.com/aijacob/signalflag) checks that your tracking works before you pay for clicks.

## License

Apache 2.0, see [LICENSE](LICENSE). The report embeds the Besley typeface, which is licensed under the [SIL Open Font License 1.1](skills/sellfirst/assets/fonts/OFL.txt).

**Using sellfirst in your own project?** If you share it or something built on it, keep the [NOTICE](https://github.com/aijacob/sellfirst/blob/main/NOTICE) file with it, as the license asks. A visible credit is optional and always welcome:

```md
[![Made with sellfirst](https://img.shields.io/badge/made_with-sellfirst-17211b)](https://github.com/aijacob/sellfirst)
```
