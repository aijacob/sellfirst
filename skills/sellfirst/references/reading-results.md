# Reading results and deciding what follows

## The four reads

`sellfirst verdict <id>` returns one of four words, a one-sentence reason, and the numbers behind it. Pass them on as they are.

| Read | What happened | What it means |
| --- | --- | --- |
| **Pass** | The rate reached the pass line at the planned sample (or the count reached it) | This claim earned this rung, from these people, through this channel |
| **Kill** | The rate was at or below the kill line at the planned sample, or could no longer reach the pass line and sat below the kill line | This version did not earn the rung |
| **Inconclusive** | Between the lines, or the sample never arrived, or the test was abandoned | No answer. Not a soft pass and not a soft kill. |
| **Too early** | Below the planned sample and nothing is settled yet | Keep going |

"Called early" on a pass means the successes needed at the planned sample were already in. On a kill it means the test could no longer pass even with pass-line conversion for the rest of the sample.

## What the extra numbers are for

- **90% interval.** The range the true rate plausibly sits in. Wide intervals are normal at these sample sizes. Quote it whenever someone wants to treat the observed rate as exact.
- **Chance the true rate is at or above the pass line / at or below the kill line.** How firm the read is. A pass where that chance is 55% is still a pass, and a thin one. Say so.
- **Spend per success and per trial.** Compare the first with what `sellfirst math` said a customer may cost, divided by the downstream assumption. This is the founder's first real acquisition cost figure.

None of these change the verdict. The verdict comes from the lines that were locked.

## Recording honestly

- Totals are cumulative: `--n` and `--x` are trials and successes so far, counted the way `--unit` and `--success` say.
- Totals do not go down. If they must (duplicate signups, the founder's own test entries, bounced messages), use `--correction "what was wrong"`. Corrections are shown in the report.
- Record at natural points (end of a day, end of a batch), not every hour. The engine tolerates looking, because it only makes an early call when one is safe.
- When the planned sample is in, the test is over. The engine refuses further trials until the test is closed or one extension is amended in. Adding spend or fixing a mistake with `--correction` still works.
- Results entered after the deadline are accepted and marked as late in the report. Count only what arrived by the deadline. If the test is still running, amend the deadline instead.
- When the test is over, `sellfirst close <id> --decision "..."`. A closed test takes no more data. A test that ran out of steam is closed with `--abandon` and reads as inconclusive.

## After a pass

A pass is permission for the next step, not a reason to celebrate the whole idea.

- E2 passed: the problem is real. Use the customers' own phrases to write the page or the message, and lock an E3 test.
- E3 passed: strangers acted. Either ask those same people for money (the fastest E4 there is), or build the smallest version that delivers the promise to them specifically.
- E4 passed: build, and deliver to the people who paid before anything else. Their use of it is the next evidence.

Check the downstream assumption as the rungs are climbed. If the E3 lines assumed 15% of interested people would become customers and 4 of 14 paid, the assumption held and the earlier arithmetic stands. If 1 of 30 paid, rerun `sellfirst math` with the real figure before spending more.

## After a kill

The founder set the lines, so do not help them find a reading in which the result is fine. There are two honest moves.

**Change one variable and test again.** The claim has four that matter:

| Change the | When |
| --- | --- |
| Channel | The people who did arrive responded well, there were just too few or they cost too much. This keeps the claim: lock a new test through a different channel. |
| Customer | The replies or interviews show a sub-group that cared much more than the rest. |
| Problem or offer | People engaged with the topic and not with the promise. They named a different pain. |
| Price | Plenty of interest at E3, and nobody paid at E4. |

One variable at a time. A new customer, problem, offer or price is a new claim (`sellfirst claim ... --why "..."`), and the ladder restarts for it. A new channel alone is a new test under the same claim.

**Or stop.** A kill that arrives after two weeks and a few hundred dollars is the product working as intended. Say that. Then ask what the founder learned about these customers that points somewhere else.

What is not a move: running the same test again unchanged, extending a test that already has its sample, or deciding afterwards that the kill line was too strict.

## After an inconclusive read

Look at the reason the engine gives.

- **Between the lines with a full sample.** One extension is fair, if its size is fixed before any more data is looked at: `sellfirst amend <id> --field min-sample --to N --reason "..."`. If it is still between the lines after that, treat it as a kill of this version and change a variable. A product that needs a large sample to show it is wanted is not wanted much.
- **Sample shortfall or budget spent.** The channel failed before demand could be measured. Fix reach first: a different channel, or a bigger list.
- **Abandoned.** It proves nothing in either direction. If the idea still matters, lock a test that can be finished.

## When the founder wants to move a line

Sometimes there is a real reason: the cost per click turned out to be half the estimate, so the business needs less. The route is `sellfirst amend`, with the reason, and the report marks it as made after data. Explain that before doing it, then let them decide. A line moved because the result was disappointing looks the same in the ledger, which is exactly why it is recorded.

Never edit `ledger.json` directly. The file is hash-chained: a hand edit breaks the chain, `sellfirst verify` reports the entry, and the report says the chain is broken.

## The report

`sellfirst report` writes three files into `sellfirst/`:

- `report.html`: one self-contained page with the claim, the ladder, every test with its lines and result, every amendment, and the full log. This is what to send to a co-founder or an investor. It needs no server and makes no network requests.
- `EVIDENCE.md`: the same content as Markdown, for the repository.
- `badge.svg`: the highest rung passed, for a README.

Regenerate it after every close, and commit it with the ledger.

## When to stop testing and build

Testing is a means. Stop when:

- E4 has passed, or
- E3 has passed and the smallest useful version takes less effort than the next test would, or
- the founder decides to build for reasons the tests cannot speak to, knowing the rung the idea is on.

Then build the smallest thing that does what the test offered, for the people who responded. Treat the first real usage the same way: write down what would count as working before the data comes in.
