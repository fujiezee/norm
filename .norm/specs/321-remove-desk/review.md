Round: 2
Commit: 5e3968e99229f33175f2880412414301ad175121

What this change does: Removes the Norm FDE web desk (`norm live`, its web assets, 48k lines of code and tests, the CI smoke job) and every doc that sold it. The one desk duty that still matters, running the `verify.json` test commands before a job counts as accepted, moves into `.norm/hooks/verify-gate.mjs`, which `norm check` runs and the stop hooks read. Round 2 re-checks round 1's fix. Load assumed: one developer per checkout, editor sessions stopping often.

Round 1 item 1 is fixed: `jobGate` passes the job's `branch` to `verifyStatus`; when only reading and the checkout is not on that branch (or is on `develop` / `main` / `master` when none is recorded), the result is `merged`, which passes, the same rule `codeMatches` uses for the review. `norm check` and the CLI still run the commands when asked, so a human can always re-verify on `develop`. The new test merges a verified job into `develop` and expects no stop-hook block; it fails without the fix.

Looks good. Ship.

Checked: `npm test` 39 / 39, `norm security --all` clean; reading on the job branch still demands a run on a new commit (existing test); `INTEGRATION_BRANCHES` is now exported from `security-gate.mjs` and used in one more place only.

Verdict: Ship.

Not checked: the stored `verify-gate.json` is written by whoever runs the CLI, so an agent could forge a pass the same way it could forge `review.md`; `norm check` re-runs only when the stored key does not match.
