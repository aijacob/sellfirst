# Contributing to sellfirst

Thanks for looking. Issues and pull requests are welcome, and small ones get reviewed fastest.

## Setup

There is nothing to install. You need Node.js 20 or newer.

```
git clone https://github.com/aijacob/sellfirst
cd sellfirst
node --test
```

Run the engine from the repo with `node skills/sellfirst/scripts/sellfirst.mjs help`.

## Ground rules

1. The engine has no runtime dependencies and uses Node's standard library only. A skill that needs `npm install` before it can do arithmetic fails for the people who need it most.
2. The engine makes no network calls. That means no telemetry, no update checks and no remote fonts in the report.
3. Statistics need an independent reference. If you add or change a statistical function, add cases to `test/fixtures/make_reference.py`, regenerate `reference.json` with SciPy or statsmodels, and test against it. A function that agrees only with itself has not been tested.
4. The words are part of the product. The engine's output is read by founders at a bad moment, so use plain words, say what the number means, and say what it does not show. If a message would make a kill easier to argue with, it is the wrong message.
5. Tests stay honest. Features that help invent proof, hide that a product is not open, or take money without terms will not be merged. See `skills/sellfirst/references/honest-tests.md`.
6. The ledger format stays stable, because old ledgers must keep verifying. If an entry needs a new field, add it without changing how existing entries hash.

## Before you open a pull request

1. `node --test` passes.
2. If output changed, rebuild the worked example and commit the result: `node examples/platewise/build.mjs`. The test suite compares it byte for byte.
3. If you changed what the skill tells the agent to do, change `SKILL.md` or the reference file in the same pull request, and run every command you show.
4. Work on a branch and open a pull request against `main`.

## Testing the instructions

`node --test` covers the engine. The instructions in `SKILL.md` have their own cases in `evals/`: a prompt, a description of a good result, and one grader file per check. Each case runs real, billed model sessions with and without the skill, so they are kept out of CI.

```
claude plugin eval . --allow-tools Bash,Write,Edit --scaffold
```

If you change how the skill tells the agent to behave, run them, and add a case when you fix a behaviour that had none.

## Reporting a problem with a verdict

If the engine gave a read you think is wrong, include the kill line, the pass line, the planned sample and the totals you recorded. `sellfirst verdict <id> --json` prints all of them.

## Security

Please report security problems privately through the repository's Security tab, not in a public issue.
