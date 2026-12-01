Round: 1
Commit: c0a5fa78ab3c878d21ee3c5d7965617def00876b

What this change does: Every repo that installs Norm now gets `.norm/hooks/security-gate.mjs`. Before a job counts as accepted, it reads the lines the job added (from the merge base with `develop` / `main` / `master`, plus uncommitted and untracked files) and blocks on committed secrets or risky JS/TS and Python patterns. `norm check`, the agent stop hooks and the Norm FDE desk all reopen the stamp on a hit; `norm security [--all]` runs it by hand. Load assumed: one developer, the desk polling a handful of jobs.

**Must fix**

1. **Gate reports clean when git uses other diff prefixes** (`.norm/hooks/security-gate.mjs`, `addedLines` / `parseAddedLines`)
   - **What this is:** The gate runs `git diff` and expects new-file headers like `+++ b/app.js`, then strips `b/` to find the file.
   - **Problem:** With `diff.mnemonicPrefix=true` in the user's git config the header is `+++ w/app.js`. The gate looks for a file called `w/app.js`, cannot read it, skips it, and prints clean. Reproduced: a planted AWS key is found by default and missed with that setting. With `diff.noprefix=true` a real folder named `b/` would be stripped the same wrong way.
   - **Fix:** Pass `--src-prefix=a/ --dst-prefix=b/` to the `git diff` call so the header shape no longer depends on user config. Add a test with `diff.mnemonicPrefix=true`.
   - **If we skip it:** On any machine with that setting the gate lets every secret through without a word.

Checked: `jobGate` order (security first, so a fix does not waste a review round); the desk only runs the gate when the worktree exists, verify passed and the stamp says accepted, so polling cost matches the existing review check; on an integration branch only uncommitted lines are read, so a merged job is not re-scanned against old history; Python `exec(` rule ignores `.exec(` calls; every `HOOK_FILES` / `checkWorkplace` caller; `norm init` into an empty repo installs the hook and blocks a new `os.system` line; each new test fails with the gate wiring removed.

Verdict: fix 1 first.

Not checked: repos whose integration branch has another name (e.g. `trunk`): the merge base is not found, so only uncommitted lines are read; file names with tabs, newlines or quotes (git quotes them in the header).
