Round: 1
Commit: 61e738f33ea8a687c4f9e5259e14127be9216186

What this change does: Removes the Norm FDE web desk (`norm live`, its web assets, 48k lines of code and tests, the CI smoke job) and every doc that sold it. The one desk duty that still matters, running the `verify.json` test commands before a job counts as accepted, moves into `.norm/hooks/verify-gate.mjs`, which `norm check` runs and the stop hooks read. Load assumed: one developer per checkout, editor sessions stopping often.

**Must fix**

1. **Every merged job is blocked again on `develop`** (`.norm/hooks/verify-gate.mjs`, `verifyStatus`)
   - **What this is:** The stored test result is keyed by commit. Stop hooks only read it.
   - **Problem:** After the job branch merges, the primary checkout sits on the merge commit, which was never run. `.norm/active-job.json` still names the accepted job, so the next stop hook there says "verify commands not run on this commit" and blocks, for a job that already passed and merged. The review gate avoids this: off the job branch it does not compare commits.
   - **Fix:** Pass the job `branch` into `verifyStatus` and, when reading only, treat "not on the job branch" (or on an integration branch when no branch is recorded) the same way `codeMatches` does: nothing to compare, so the merged result stands. `norm check` and the CLI still run the commands when asked.
   - **If we skip it:** Every session in the primary checkout after a merge gets pushed to rerun tests for finished work.

Checked: no file, script, CI step or doc still points at the desk (`fde-8787`, `live-desk`, `worker-models`, `deploy-targets`, `norm-fde`, `web/live`); the package holds 100 files and no desk code; `norm init` into an empty repo installs all four hooks and `norm check --workplace` is ready; the desk-only Cursor rule never shipped to adopters, and `norm update` overwrites the shipped `ai-ui-copy` / `agents-workflow` rules; develop's `verify.json` beats the job branch (test); semgrep on `bin` and `.norm/hooks` clean; `npm test` 38 / 38; `norm security --all` clean.

Verdict: fix 1 first.

Not checked: the stored `verify-gate.json` is written by whoever runs the CLI, so an agent could forge a pass the same way it could forge `review.md`; `norm check` re-runs only when the stored key does not match.
