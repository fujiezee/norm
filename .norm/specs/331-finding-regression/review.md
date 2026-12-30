Round: 1
Commit: e54caa2223567bcc21dba68a2b0599b753f7c5a5

What this change does: When a job's Brief lists security findings in `findings.json`, Norm now proves each fix. It runs the finding's test on the job's commit (must pass) and on the code before the job (must fail), in temporary checkouts. The job skill, the review skill and the docs say how to take in a report. Load assumed: one job at a time per checkout, a handful of findings.

Looks good. Ship.

Checked: every Brief acceptance item. 1 sample path traversal finding from failing test to accepted; 2 each refusal has a test; 3 forged result is overwritten by `norm check`; 4 no `findings.json` means result "none"; 5 no temporary checkout left, working tree unchanged; 6 dismissed needs a reason and is listed; 7 init ignores the result file and the workplace check names the gate; 8 `npm test` 51 / 51, security scan clean. Also tried by hand: a linked worktree, a path with a space, `node --test`. Installed packages are linked in and survive the cleanup.

Security, read by hand: commands run as argument lists without a shell, with the same trust as the test code `npm test` already runs; test paths cannot leave the repo or reach `.git` / `.norm`; links are removed before the checkout is deleted. No `security-scan: allow` line, `verify.json` change or weakened test. The one edited assertion list only grew.

Known limits, written in the docs: the gate cannot tell why a test failed before the fix or whether a finding was left out; the review checks both. Monorepo packages linked back to the main checkout may run fixed code in the "before" run; that blocks the job, it never passes it wrongly.

Not checked: the `security-review` skill refused to start in this worktree (it said this is not a git repository, though git works here), so the diff was reviewed by hand. No real Decepticon report was tried. Windows and Python projects were not tried. CI's semgrep and gitleaks were not run locally.

Verdict: Ship.
