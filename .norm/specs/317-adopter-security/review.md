Round: 2
Commit: 211a2d63c8b559e20f20b72b23fff3641a5637b0

What this change does: Every repo that installs Norm now gets `.norm/hooks/security-gate.mjs`. Before a job counts as accepted, it reads the lines the job added (from the merge base with `develop` / `main` / `master`, plus uncommitted and untracked files) and blocks on committed secrets or risky JS/TS and Python patterns. `norm check`, the agent stop hooks and the Norm FDE desk all reopen the stamp on a hit; `norm security [--all]` runs it by hand. Round 2 re-checks the fix for round 1's Must fix. Load assumed: one developer, the desk polling a handful of jobs.

Round 1 item 1 is fixed: `git diff` now gets `--src-prefix=a/ --dst-prefix=b/`, which override both `diff.mnemonicPrefix` and `diff.noprefix`, so the `+++ b/<file>` header the parser expects no longer depends on user config. The other diff settings that could change the output are already pinned (`--no-color`, `--no-ext-diff`) or do not apply (`-C <repo root>` makes `diff.relative` a no-op). The new test sets each prefix option on a file under a folder with a space and expects the hit; it fails without the fix and passes with it.

Looks good. Ship.

Checked: `npm test` 311 / 311, `npm run test:live` pass, `norm security --all` clean on this repo; `jobGate` order (security first); desk runs the gate only for an accepted stamp with a live worktree and passing verify; on an integration branch only uncommitted lines are read; `norm init` into an empty repo installs the hook and blocks a new `os.system` line.

Verdict: Ship.

Not checked: repos whose integration branch has another name (e.g. `trunk`): the merge base is not found, so only uncommitted lines are read; file names with tabs, newlines or quotes (git quotes them in the header).
