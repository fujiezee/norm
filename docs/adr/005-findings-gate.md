# ADR-005: Prove each security finding with a test on both sides of the fix

- **Status**: Accepted
- **Date**: 2026-12-30
- **Deciders**: Norm maintainers (digital-employee ops)

## Context

Pentest tools such as Decepticon report holes but do not turn them into lasting
defenses. The agent that fixes a hole also writes its test, so "the test failed
before the fix" is only a claim unless something else runs it.

## Decision

1. A Brief may hold `findings.json`. When it does, `findings-gate.mjs` joins
   the accept gates, after the verify gate and before the review.
2. The gate runs each finding's command in temporary git checkouts: on the
   job's commit (must pass) and on the merge base with the job's test files
   (must fail). The first run also shows that the checkout can run the test.
3. Commands are argument lists, run without a shell. They come from the job
   branch, the same trust as the test code that `npm test` runs.
4. Norm does not bundle or launch attack tools. Reports are untrusted data.

## Consequences

- A fix without a test that shows the problem cannot be accepted.
- `norm check` takes two more test runs per finding on such jobs.
- The gate cannot tell why a test failed or whether a finding was left out;
  the review and the human-check list cover that.
