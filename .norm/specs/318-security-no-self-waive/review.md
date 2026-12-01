Round: 1
Commit: 117734a22fc0ba504a2c91722bad656e76d641e4

What this change does: The security gate's off switch (`"security": false` in `verify.json`) now only counts when committed on the integration branch, so a job cannot turn off the check it is judged by. An allow comment now needs a reason, and every line it keeps is listed for a human in `norm security`, `norm check` and the Norm FDE desk. Load assumed: one developer, the desk polling a handful of jobs.

**Must fix**

1. **A secret hidden in the gate file itself is never scanned** (`.norm/hooks/security-gate.mjs`, `scanFiles`)
   - **What this is:** The gate skips its own file by path, because its rule list would match itself.
   - **Problem:** In a product repo that file is just another file the job can edit. A job that appends `// AKIA…` to `.norm/hooks/security-gate.mjs` passes: reproduced, `norm security` prints clean. This is the same self-waive class this change closes.
   - **Fix:** Skip the file only when its bytes equal the running gate (`fs.readFileSync(fileURLToPath(import.meta.url))`). An edited copy is scanned like any file, so the added line is caught. `norm check` and the desk run the package's copy, so a job cannot change what it is compared to.
   - **If we skip it:** The gate has a known hiding place for secrets.

Checked: off switch read with `git show <merge base>:.norm/memory/verify.json` (job-branch edits, committed or not, ignored; develop commit honored; tests for each); `ALLOW` needs at least one non-space character after `allow`; all existing allow comments in this repo have reasons; `scanFiles` return shape changed, its only caller is `securityStatus`; desk `securityAllowed` is set only on the accepted path and defaults to `[]`.

Verdict: fix 1 first.

Not checked: the agent stop hooks run the repo's own copy of the hooks, so a job that rewrites `review-gate.mjs` / `security-gate.mjs` weakens the stop hook (not `norm check` or the desk, which use the package copy).
