# Changelog

All notable changes to sellfirst are listed here. Versions follow [semantic versioning](https://semver.org).

## Unreleased

- The license is now Apache 2.0 instead of MIT, with a NOTICE file that credits Athul Iyju Jacob. Versions already released stay under MIT.

## 1.0.0 - 2026-12-25

First release.

### The skill

- A nine-step session: open the ledger, write the claim, desk check, arithmetic, pick one test, lock it, build what it needs, read the result, decide.
- The evidence ladder, E0 opinion to E4 paid, with the rule that only a test locked before its data can pass a rung.
- Eleven reference files, loaded only when needed: the ladder, the claim, the desk check, thresholds and statistics, test designs, the landing page, outreach, interviews, reading results, honest tests, and working without Node.

### The engine

- `math` derives pass and kill lines from price, margin, lifetime and cost per trial, or from audience size and the customers needed. It says so when the numbers cannot work.
- `plan` finds the smallest sample at which both error rates are at most 5%, with exact binomial probabilities.
- `lock`, `record`, `verdict`, `amend` and `close` keep a hash-chained ledger. Amendments made after data are marked. Results entered after the deadline are marked. A test that has its planned sample takes no more trials without an amendment.
- Early calls only when they are safe: a pass that cannot be undone, and a stop for futility.
- `compare` gives the chance that one variant is better than another.
- `page` builds a single-file smoke-test page with variants, UTM capture, a honeypot and right-to-left support. It warns about invented proof and refuses pre-order pages without a delivery date and a refund rule.
- `report` writes a self-contained `report.html`, an `EVIDENCE.md` and a `badge.svg`.
- `verify` checks the ledger's hash chain.

### Checked against

- SciPy and statsmodels reference values for the statistics, and an independent brute-force search for the sample planner.
- Node 20, 22 and 24.

### For contributors

- Five behaviour cases for the instructions in `evals/`, in the format `claude plugin eval` reads.
