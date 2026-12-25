# Platewise: evidence

> Independent gym owners in the UAE who lose members who ask for nutrition help they cannot give will pay $149 a month per gym for branded weekly meal plans they can resell to members instead of sending them to outside nutritionists.
>
> Reach: paid social first, then direct messages to a list of 1,800 independent gyms

Highest rung passed for claim v2: **E4 (paid)**.

| Rung | Status | Tests |
| --- | --- | --- |
| E4 paid | passed | presale-1 |
| E3 did | passed | ads-page-1, outreach-1 |
| E2 said | not tested |  |
| E1 desk | clear to test |  |

## Tests

### ads-page-1 (claim v2, landing page smoke test, E3 did)

Gym owners who click a paid social ad will join the early access list for branded meal plans at $149 a month.

- One trial is: a unique visitor arriving from the ad set aimed at gym owners in the UAE
- A success is: submitted the early access form with a work email
- Lines: kill at 2.4% or below, pass at 5.9% or above, planned sample 129, deadline 19 Nov 2026
- Where the lines came from: sellfirst math, cost route: lifetime value $1,773, so at most $591 per customer. At $2.80 a click, 0.47% of visitors must end up paying. Pass assumes 8% of signups become customers, kill assumes 20%.
- Locked 5 Nov 2026, entry 7, hash `8e4949cb25916451`
- Result: **Kill**. 3 of 141 = 2.1%, at or below the kill line with a full sample.
  - 90% interval for the true rate: 0.85% to 5.2%.
  - Kill line 2.4%, pass line 5.9%, planned sample 129 (reached).
  - Chance the true rate is at or above the pass line: 1.7%. At or below the kill line: 54.0%.
  - Spend $395, $132 per success, $2.80 per trial, budget $450.
- Decision: Kill the channel, keep the claim. Owners do not sign up from an ad. Try asking them directly.

### outreach-1 (claim v2, cold outreach, E3 did)

Gym owners will reply with interest to a short, honest message about reselling branded meal plans.

- One trial is: one owner sent the message once, with no follow-up counted
- A success is: a reply asking for details, pricing or a call
- Lines: kill at 7.4% or below, pass at 14.8% or above, planned sample 69, deadline 2 Dec 2026
- Where the lines came from: sellfirst math, audience route: 40 gyms from 1,800 reachable is 2.2% end to end. Pass assumes 15% of interested replies become customers, kill assumes 30%.
- Locked 16 Nov 2026, entry 11, hash `2fe17b41360be6a2`
- Result: **Pass**. 14 of 80 = 17.5%, at or above the pass line with a full sample.
  - 90% interval for the true rate: 11.6% to 25.5%.
  - Kill line 7.4%, pass line 14.8%, planned sample 69 (reached).
  - Chance the true rate is at or above the pass line: 75.8%. At or below the kill line: 0.1%.
- Amendment 17 Nov 2026: deadline changed before any data. Cleaning the contact list took two extra days. No messages had gone out yet.
- Decision: Climb. Ask the interested owners for a deposit.

### presale-1 (claim v2, pre-order or deposit, E4 paid)

At least 3 of the interested owners will pay a refundable $149 deposit for the first month before anything is built.

- One trial is: an interested owner who was sent the pre-order link after a call
- A success is: paid the $149 deposit
- Lines: kill at 0 or fewer, pass at 3 or more, by 10 Dec 2026
- Where the lines came from: Three deposits from 14 interested owners is 21%, above the 15% the outreach lines assumed. Zero would mean interest without intent.
- Locked 26 Nov 2026, entry 16, hash `ccfa566e2f9cfd04`
- Result: **Pass (called early)**. 4 commitments, at or above the pass line of 3.
  - Kill line 0 or fewer, pass line 3 or more, by 10 Dec 2026.
- Decision: Build the smallest version, for these four gyms first.

## Every entry

1. 2 Nov 2026: Ledger opened for Platewise, kept by Old Port.
2. 2 Nov 2026: Claim v1: Busy parents of school-age children who run out of dinner ideas by midweek will pay $6 a month for a weekly meal plan and shopping list built around what the family will eat instead of scrolling recipe sites and ordering takeaway. Reach: Instagram and Facebook ads aimed at parents.
3. 2 Nov 2026: Desk check: clear to test. Crowded but alive: people already pay for this, so the question is whether we can afford to reach them. Riskiest assumption: A $6 subscription cannot pay for a paid click.
4. 2 Nov 2026: Ran the math on v1 before building anything: at $0.90 a click, 16% of ad visitors would have to become paying customers. No test locked. Changing the customer and the price.
5. 4 Nov 2026: Claim v2: Independent gym owners in the UAE who lose members who ask for nutrition help they cannot give will pay $149 a month per gym for branded weekly meal plans they can resell to members instead of sending them to outside nutritionists. Reach: paid social first, then direct messages to a list of 1,800 independent gyms. Why it changed: A $6 consumer subscription cannot pay for its own acquisition. Gyms already sell add-ons and can pay a business price.
6. 4 Nov 2026: Desk check: clear to test. Owners already buy in this category and no one sells a white-label version locally. Riskiest assumption: Owners will not respond to a cold approach about this.
7. 5 Nov 2026: Locked ads-page-1 (landing page smoke test, E3 did): kill at 2.4% or below, pass at 5.9% or above, planned sample 129, deadline 19 Nov 2026, budget $450.
8. 8 Nov 2026: ads-page-1: 2 of 60, spend $168.
9. 13 Nov 2026: ads-page-1: 3 of 141, spend $395.
10. 13 Nov 2026: Closed ads-page-1: Kill. Decision: Kill the channel, keep the claim. Owners do not sign up from an ad. Try asking them directly.
11. 16 Nov 2026: Locked outreach-1 (cold outreach, E3 did): kill at 7.4% or below, pass at 14.8% or above, planned sample 69, deadline 30 Nov 2026.
12. 17 Nov 2026: Amended outreach-1: deadline changed from 30 Nov 2026 to 2 Dec 2026, before any data. Reason: Cleaning the contact list took two extra days. No messages had gone out yet.
13. 21 Nov 2026: outreach-1: 7 of 40.
14. 25 Nov 2026: outreach-1: 14 of 80. Replies counted by hand against the success definition. Two polite refusals not counted.
15. 25 Nov 2026: Closed outreach-1: Pass. Decision: Climb. Ask the interested owners for a deposit.
16. 26 Nov 2026: Locked presale-1 (pre-order or deposit, E4 paid): kill at 0 or fewer, pass at 3 or more, deadline 10 Dec 2026.
17. 3 Dec 2026: presale-1: 2 commitments.
18. 8 Dec 2026: presale-1: 4 commitments.
19. 8 Dec 2026: Closed presale-1: Pass (called early). Decision: Build the smallest version, for these four gyms first.

Ledger chain intact (19 entries, head `b854a930a0c67eab`).

Every line and sample size above was fixed before results came in. A passed rung is evidence from the people asked, through the channel used. It is not a forecast.
