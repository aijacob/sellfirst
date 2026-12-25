# Test designs

Contents: choosing a test, rules for every test, then one section per type (interviews, survey, landing page, fake door, outreach, pre-order, letter of intent, paid pilot, custom).

## Choosing

Pick the test that attacks the riskiest assumption from the desk check, at the highest rung the founder can reach now. If they can ask for money this week, skip straight to E4. Nothing says the rungs must be climbed in order.

| Riskiest assumption | Test | `--type` | Rung |
| --- | --- | --- | --- |
| These people have this problem and it hurts | Interviews | `interview` | E2 |
| Strangers will act on the promise | Landing page | `page` | E3 |
| Users of an existing product want this | Fake door | `fakedoor` | E3 |
| These people can be reached and will respond | Cold outreach | `outreach` | E3 |
| They will pay this price | Pre-order or deposit | `preorder` | E4 |
| A company will commit | Letter of intent | `loi` | E4 |
| The thing is worth paying for again | Paid pilot, delivered by hand | `pilot` | E4 |

## Rules for every test

- Change one variable: one claim, one channel, one offer. A test that changes two things cannot say which one mattered.
- Use cold, on-target people. Trials come from the channel in the claim. Friends, colleagues, the founder's own followers and other founders are not the customer unless the claim says they are. Keep them out, or the count means nothing.
- Define the count before it starts. `--unit` says what one trial is. `--success` says what one success is. Write both so that a stranger could do the counting and get the same number.
- Count people, not events. One person who signs up twice is one success. Remove the founder's own test submissions (use `--correction` if they slipped in).
- Set a deadline and, where money is spent, a budget. Both go into the lock. Running out of either before the sample arrives is itself a result.
- Keep it honest. See `honest-tests.md`.

## Interviews (E2)

Use when nobody has yet confirmed that the problem exists for these people.

Setup: eight to twelve people from the claim's customer, recruited cold. Twenty minutes each, about the last time the problem happened. No pitch. Full guide in `interviews.md`.

Unit: one interviewed person who fits the customer definition.
Success: a behaviour, defined in advance. For example: "described a time in the last six months when it happened, and had paid for or built a workaround".

```bash
sellfirst lock --id talks-1 --type interview \
  --hypothesis "Most independent gym owners have already tried to offer nutrition help and given up" \
  --unit "one gym owner interviewed, recruited cold from the list" \
  --success "described trying to offer nutrition help in the last year, with what it cost them" \
  --kill 30% --pass 60% --deadline 2026-11-20 \
  --rationale "If fewer than 3 in 10 have even tried, the problem is not felt. I expect 6 in 10."
sellfirst record talks-1 --hit --note "Paid a freelance nutritionist for 3 months, stopped when she left"
sellfirst record talks-1 --miss --note "Never considered it, members do not ask"
```

How it gets fooled: leading questions, describing the product, counting enthusiasm as a hit, interviewing people who were easy to find in place of people who fit.

## Survey (E2, weak)

Use when interviews are impossible at the needed scale. Ask about past behaviour only ("how did you handle this last month", "what do you pay for today"). Never ask whether they would use or buy the product. A survey sits on the same rung as interviews and is worth less, because nobody can follow up on an answer.

Unit: one completed response from someone who fits the customer definition (screen for it). Success: an answer describing past behaviour that meets the bar set in advance.

## Landing page smoke test (E3)

Use when the question is whether strangers will act on the promise.

Setup: a single page that states the offer and the price and asks for one action, with traffic from the channel in the claim. `sellfirst page` builds it. Details in `landing-page.md`.

Unit: one unique visitor from the named traffic source, as counted by the page's analytics.
Success: submitted the form with a real email address.

```bash
sellfirst lock --id smoke-1 --type page \
  --hypothesis 'Gym owners who click the ad will join the early access list at $149 a month' \
  --unit "a unique visitor arriving from the ad set aimed at gym owners in the UAE" \
  --success "submitted the early access form with a work email" \
  --kill 2.4% --pass 5.9% --deadline 2026-11-19 --budget 450 \
  --rationale 'math, cost route: $591 max per customer, $2.80 a click; base 8%, best 20%'
```

How it gets fooled: no price on the page (measures curiosity). Traffic from the founder's own audience. Bots and accidental clicks from broad ad placements: use the platform's narrowest placement and check that the visit count in analytics roughly matches the click count in the ad account. A page so vague that everyone and no one signs up.

## Fake door (E3)

Use when an existing product has users and the question is whether they want a new feature or plan.

Setup: a real-looking entry point (a button, a menu item, a pricing tier) shown to a defined share of users. Clicking it opens an honest note: not built yet, nothing was charged, leave your email or tell us what you hoped it would do. For a standalone page, `sellfirst page` with `"mode": "fakedoor"` does this.

Unit: one user who was shown the entry point. Success: clicked it. Record how many then left an email as a note: that second number is the stronger one.

How it gets fooled: a prominent button gets curiosity clicks. Put it where the real feature would live. Show the price if there will be one.

## Cold outreach (E3)

Use when the customers are few and nameable, or the question is whether they can be reached at all.

Setup: a list built to the customer definition, one short message each, no follow-up counted. Full guide in `outreach.md`.

Unit: one person on the list who was sent the message once.
Success: a reply that asks for something: details, a price, a call. "Sounds interesting, good luck" is not a success, and neither is an out-of-office.

```bash
sellfirst record outreach-1 --add-n 20 --add-x 3    # after each batch
```

How it gets fooled: counting polite replies. Sending to warm contacts. Changing the message halfway (that is a new test). Follow-ups that turn one trial into three.

## Pre-order or deposit (E4)

Use when there are interested people and the question is the price.

Setup: a real payment page (a payment link from any provider is enough) with the price, a delivery date and a refund rule. Usually a count test: so many paid commitments by a date.

Unit: one person who was sent the offer. Success: paid.

```bash
sellfirst lock --id presale-1 --type preorder --count \
  --hypothesis 'At least 3 interested owners will pay a refundable $149 deposit before anything is built' \
  --unit "an interested owner who was sent the pre-order link after a call" \
  --success 'paid the $149 deposit' \
  --kill 0 --pass 3 --deadline 2026-12-10 \
  --rationale "3 of 14 interested is 21%, above the 15% the outreach lines assumed"
sellfirst record presale-1 --x 2 --n 9
```

For a count test `--x` is the number of commitments so far. `--n` is optional context (offers made).

How it gets fooled: a deposit so small it is a tip. A refund rule so generous nobody feels committed, or so harsh nobody trusts it. Friends paying to be supportive.

## Letter of intent (E4)

Use when selling to companies that cannot prepay. A signed letter naming the price, the scope and a start condition. A count test like pre-orders. A letter with no price in it belongs at E2.

Unit: one company that was asked. Success: returned the letter signed by someone who holds the budget.

## Paid pilot, delivered by hand (E4)

Use when the open question is whether the result is worth paying for more than once. Deliver the outcome manually to a few paying customers (the founder does by hand what the software would do) and count renewals.

Unit: one customer who paid for the first period. Success: paid for the second.

How it gets fooled: free pilots (they test politeness). Doing so much by hand that the customer is buying the founder, not the product. Say what will and will not be automated.

## Custom

For anything else, use `--type custom` and name the rung with `--rung`. Choose the rung by what a success costs the person: words are E2, an action is E3, money or a signature is E4. Be strict. If in doubt, it is the lower one.
