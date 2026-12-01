Round: 2
Commit: 864959dded5e43f3de990cc1323235e104db785a

What this change does: The security gate's off switch (`"security": false` in `verify.json`) now only counts when committed on the integration branch, so a job cannot turn off the check it is judged by. An allow comment now needs a reason, and every line it keeps is listed for a human in `norm security`, `norm check` and the Norm FDE desk. Round 2 re-checks the fix for round 1's Must fix. Load assumed: one developer, the desk polling a handful of jobs.

Round 1 item 1 is fixed: the gate skips a file only when its bytes equal the running gate (`SELF_BYTES`, read once at import). An edited copy of `.norm/hooks/security-gate.mjs` is scanned like any other file, so an appended secret is caught. `norm check` and the desk load the package's copy, so the comparison target is out of the job's reach. In this repo the running copy is the repo copy, so `norm security --all` stays clean. The new test fails without the fix and passes with it.

Looks good. Ship.

Checked: `npm test` 313 / 313, `npm run test:live` pass, `norm security --all` clean; off switch ignored on the job branch (uncommitted and committed) and honored when committed on `develop`; reasonless allow keeps the hit; allowed hits show in `norm security`, `norm check` (`warn`) and the desk payload.

Verdict: Ship.

Not checked: the agent stop hooks run the repo's own copy of the hooks, so a job that rewrites them weakens the stop hook (not `norm check` or the desk). When the desk checks a Norm job that edits the gate itself, the rule lines it adds will show as hits and need allow comments.
