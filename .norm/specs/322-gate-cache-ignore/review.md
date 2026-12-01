Round: 1
Commit: e9ff46ba2ae7696b276674bf531f3426ccf5c31c

What this change does: `norm init` / `update` now add `.norm/specs/*/verify-gate.json` and `.norm/specs/*/pr-gate.json` to `.gitignore` (next to `.worktree/`, each line once), and this repo's `.gitignore` has them too. Those files are per-machine gate results; untracked, they dirtied every job and made `git worktree remove` refuse. Load assumed: one developer per checkout.

Looks good. Ship.

Checked: an existing `.gitignore` that already has `.worktree/` gets only the two missing lines (the old early return skipped them); running init twice adds nothing; with a stored verify and PR result, `git status` is clean; the pattern `.norm/specs/*/` matches the Brief folder depth the gates write to; the test fails without the change; `npm test` 40 / 40.

Verdict: Ship.
