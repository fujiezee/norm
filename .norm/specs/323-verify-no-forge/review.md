Round: 1
Commit: 44fc99f0492d43ad87f10ae4b43d886ec9029ee7

What this change does: `norm check` and `node .norm/hooks/verify-gate.mjs` now always run the `verify.json` commands and never read the stored `verify-gate.json`, so a pass written into that file cannot get a job accepted by `norm check`. Stop hooks keep reading the stored result, because they cannot run slow commands; they only nudge. Docs state what stays forgeable (files the agent writes) and what does not (a fresh `norm check` run, CI, a human reading the review). Load assumed: one developer per checkout.

Looks good. Ship.

Checked: `withReviewGate` calls `jobGate` with `run` only from `checkDelivery`, and only for the active job when it claims accepted, so `norm check --workplace`, `norm job` and unaccepted jobs never run the commands; a failing security gate returns before the commands run; after a merge, `norm check` on `develop` runs them on the merge commit, which is correct for a verdict, while the hook still reports `merged`; the PR and review fixtures that pre-store a pass with `run: true` still work because the run writes the file; the new test forges a pass for the current commit and `norm check` reports the real failure and overwrites it; it fails without the change. `npm test` 41 / 41, `norm security --all` clean.

Verdict: Ship.
