# Lines, samples and the statistics

Contents: why the lines come from the founder's numbers, the cost route, the audience route, choosing the downstream rates, when neither route fits, what the sample size means, early stopping, the gray zone, when the arithmetic says no.

## Why not use a benchmark

"A good landing page converts at 5%" is true of somebody's page, selling something else, to other people, at another price. Passing that bar says nothing about whether this business can work. The useful question is different: what conversion does this business need to exist? That number comes from the founder's own price, margin, cost of reaching people and size of audience, and `sellfirst math` works it out.

Every test gets two lines:

- **Pass line.** The rate the test step needs if the rest of the funnel goes as the founder honestly expects (the base case).
- **Kill line.** The rate it needs even if the rest of the funnel goes as well as it plausibly could (the best case). Below this, no version of the story works.

Between the two lines is a gray zone, and a result there is reported as inconclusive. That is by design: a test that always returns a confident answer is lying some of the time.

## The cost route

Use it when reaching each person costs money: ads, sponsored posts, paid lists.

```bash
sellfirst math --price 149 --margin 85% --months 14 --cost-per-trial 2.80 \
  --downstream-base 8% --downstream-best 20%
```

What it does:

1. Lifetime value = price x gross margin x expected months as a customer. Here 149 x 0.85 x 14 = $1,773.
2. The most a customer may cost = lifetime value / 3 (change the ratio with `--ltv-cac`, or cap it in months of margin with `--payback 6`). Here $591.
3. End-to-end rate needed = cost per trial / most a customer may cost. Here 2.80 / 591 = 0.47%, or 1 in 211 visitors must end up paying.
4. Pass line = that rate / base downstream. 0.47% / 8% = 5.9% of visitors must sign up.
5. Kill line = that rate / best downstream. 0.47% / 20% = 2.4%.

Inputs worth a second look:

- `--margin` is gross margin after hosting, AI usage, payment fees and support. For products that call paid AI models on every use, work this out per customer before trusting it.
- `--months` is how long a customer stays. With no data, ask the founder for a cautious guess and label it. `--churn 8%` (monthly) does the same job.
- `--cost-per-trial` is what one visitor or one contacted person costs. Use a quote from the ad platform's own planner or a small real spend, and say which.
- `--billing yearly` and `--billing once` handle annual plans and one-time purchases.

## The audience route

Use it when the limit is how many people exist, not what each costs: direct outreach, a niche community, a fixed list.

```bash
sellfirst math --audience 1800 --goal 40 --downstream-base 15% --downstream-best 30%
```

End-to-end rate needed = customers needed / people reachable. 40 gyms from a list of 1,800 is 2.2%. Divide by the downstream rates as before: pass line 14.8% positive replies, kill line 7.4%.

`--goal` should be the number of customers that makes the business worth doing in the period the founder cares about, at the claim's price. Give both routes at once when both limits apply, and the engine uses the stricter one and says which.

## Choosing the downstream rates

The test measures one step. Downstream is everything after it: of the people who signed up, replied or clicked, what share end up as paying customers?

- Ask the founder for a base case and a best case, and write both into the lock's `--rationale` so they are on the record as assumptions.
- If they have run anything like this before, their own past numbers beat every other source.
- If they have no idea, look for published figures for the same kind of step and the same kind of customer, cite them, and treat them as a guess that needs replacing.
- Do not supply a figure from memory and present it as known.
- Keep the best case honest. If it is more than about four times the base case, the engine warns that the gap between the lines is mostly hope.

The downstream assumption is exactly what the next rung tests. A passed signup test at an assumed 8% signup-to-customer rate is followed by a pre-order test that finds out whether 8% was right.

## When neither route fits

Interviews and some pilots have no cost per trial and no fixed audience. Set the lines by reasoning about what the claim needs, and write that reasoning into `--rationale`:

- Interviews: "if fewer than 3 in 10 of these people have already tried to solve this, the problem is not painful enough in this segment; I expect at least 6 in 10" gives `--kill 30% --pass 60%`.
- Count tests: pass and kill are numbers of commitments by a date. Tie the pass number to the downstream rate the earlier lines assumed. If the outreach lines assumed 15% of interested owners become customers and 14 were interested, 3 deposits (21%) confirms it and 0 contradicts it.

Manual lines are allowed. Unexplained lines are not: `--rationale` is required so that a reader can see where they came from.

## What the sample size means

For a rate test the engine plans the smallest sample at which two things hold (`sellfirst plan --kill 4% --pass 9%` shows them):

- If the true rate sits exactly on the kill line, the test shows a pass at most 5% of the time.
- If the true rate sits exactly on the pass line, the test shows a kill at most 5% of the time.

It uses exact binomial probabilities, not a normal approximation, because demand tests live at small counts where the approximation is poor. `--alpha 0.1` relaxes both to 10% for a scrappier test.

Lines that are close together need a large sample, and lines far apart need a small one. Under ten trials the engine adds a note that one miscounted trial can decide the result, so the unit and the success definition have to be strict. If the planned sample is unaffordable, the honest fixes are a cheaper channel, or accepting wider lines that the arithmetic still supports. Setting `--min-sample` below the plan is allowed, and the lock then records the worse error rates and marks the test as underpowered.

Sample times cost per trial is the budget for the test. `sellfirst math` prints it.

## The decision rule

At or past the planned sample:

- pass if successes / trials is at or above the pass line
- kill if it is at or below the kill line
- inconclusive in between

The interval and the two probabilities printed with a verdict (90% Wilson interval, and the chance the true rate is above the pass line or below the kill line, from a Jeffreys prior) are there to show how firm the read is. They do not change the verdict.

## Before the planned sample

Looking early is fine. Stopping early on a good day is how founders fool themselves, so only two early calls exist:

- **Early pass:** the successes needed at the planned sample are already in. Further trials cannot undo it.
- **Early stop for futility:** even if every remaining trial converted at the pass line, the test would reach a pass less than 5% of the time. The read is kill if the current rate is at or below the kill line, and inconclusive otherwise. Either way the engine says to stop spending.

Anything else before the planned sample is "too early", with a count of what is still needed.

Deadlines end at the end of that day on the machine that locked the test. If the deadline or the budget runs out before the sample arrives, the read is inconclusive with the reason given. That is a finding about reach, not about demand: the channel could not deliver the people in the time or money allowed.

Count tests are simpler. They pass the moment the count reaches the pass line, and are judged against the kill line only once the deadline has gone.

## The gray zone and extensions

Once a test has its planned sample, the engine stops taking more trials for it. Collecting on and closing whenever the number looks good is the oldest way to manufacture a pass, so going further has to be an amendment.

An inconclusive result between the lines allows one fair extension: decide the new sample before looking at anything further, then

```bash
sellfirst amend smoke-1 --field min-sample --to 170 --reason "One extension, fixed in advance, after an inconclusive read at 84."
```

The amendment is dated and shown in the report. A second extension is fishing, and the engine says so when it is asked for one. So is moving a line after the data is in: the engine allows it, records it as made after data, and the report prints it in red.

## When the arithmetic says no

`sellfirst math` sometimes reports that more than everyone would have to convert. Nothing needs testing in that case, and the founder just saved the cost of a test. What can change:

- **Price.** The same product sold to a customer who values it more (a business in place of a consumer, an annual plan in place of a monthly one).
- **Cost of reach.** A channel where people can be reached for time in place of money: direct outreach, a community the founder already belongs to, a partner's list.
- **Audience.** A narrower group with a sharper version of the problem, where a higher share will respond.

Change one, rewrite the claim, and run the numbers again.

A pass line of a half or more is still testable on paper, and the engine warns that it is a very high bar from strangers. Treat that warning as a no unless the founder has seen a rate like it with their own eyes.
