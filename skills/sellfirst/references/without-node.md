# When the engine cannot run

The engine needs Node.js 20 or newer. Check with `node --version`. If Node is missing or too old:

1. Tell the founder in one sentence, and that installing Node from nodejs.org fixes it.
2. Carry on with the parts that need no arithmetic: the claim, the desk check, choosing the test, writing the page copy, the outreach message or the interview guide.
3. For the numbers, use the hand methods below and say each time that the figure is approximate.
4. Keep the record in a plain file, `sellfirst/LEDGER.md`, with the date, the claim, each test's hypothesis, unit, success definition, both lines, sample, deadline and where the lines came from, written before any result. Have the founder commit it at once. It is not hash-chained, so the git history is the only proof of what came first.

Do not improvise the exact statistics. The approximations here are for planning. A close call needs the engine.

## Lines by hand

Cost route:

- lifetime value = price x gross margin x months a customer stays
- most a customer may cost = lifetime value / 3
- end-to-end rate needed = cost per visitor or contact / most a customer may cost
- pass line = end-to-end rate / base-case downstream rate
- kill line = end-to-end rate / best-case downstream rate

Audience route:

- end-to-end rate needed = customers needed / people reachable
- then the same two divisions

If either line comes out above 100%, the numbers do not work and there is nothing to test yet.

## Sample size by hand

With kill line K and pass line P as fractions:

```
n is about 2.7 x max( K x (1 - K), P x (1 - P) ) / (P - K)^2
```

Round up, add a quarter, then add 3. The extra covers small samples, where the approximation runs low. For K = 4% and P = 9%: 2.7 x 0.0819 / 0.0025 = 88.5, so 89, plus a quarter is 112, plus 3 is 115. (The engine's exact answer is 84. The hand figure is cautious on purpose: the test suite checks that it never comes out below the engine's.)

## Reading a result by hand

Only once the planned sample has been reached:

- observed rate = successes / trials
- pass if it is at or above the pass line
- kill if it is at or below the kill line
- otherwise inconclusive

Before the planned sample, the only safe early call is a pass when the successes needed at the full sample (pass line x planned sample, rounded up) are already in. Anything else is "too early". Do not attempt the futility calculation by hand.

For a rough 90% interval around an observed rate p from n trials:

```
p plus or minus 1.645 x square root of ( p x (1 - p) / n )
```

It is poor when there are fewer than about ten successes, which is most smoke tests. Say so, and treat it as a rough guide to how uncertain the rate is.

## When Node becomes available

Run `sellfirst init`, enter the claim, and lock any test that has not started. For a test already under way, lock it with the original lines, put "locked after the fact, lines first written in LEDGER.md on [day and month], see git history" in the rationale, then record the totals. The report will show the lock date as it is, which is the honest state of things.
