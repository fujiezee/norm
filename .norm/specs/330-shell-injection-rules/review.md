Round: 1
Commit: d2f23927fffbdbcc050308efc747e2a141cf25be

What this change does: The security gate now stops two ways of running a shell command from outside input that it used to miss: `exec` called on a child_process name, and a shell started with `-c` and a command that is not one plain string. The review skill also gets three attack paths to follow by hand. Load assumed: one scan per job, on the lines the job added.

Looks good. Ship.

Checked: the new hitting cases were run against the old rules first and all were missed; they are caught now. `regex.exec()`, `db.exec()`, `cp.execFile()`, `scp.exec()` and plain-literal shell commands pass. Every form the old template rule caught is still caught. 50,000-character lines scan in about 1 ms. No test, assertion, `verify.json` or `security-scan: allow` line was removed, weakened or added; the shell rule was renamed and nothing else in the repo used the old name. The skill diff only adds lines, in the Norm section. Brief acceptance 1 to 4 are met; 5 completes with this review and the merge. `npm test` 45 / 45, security scan clean.

Not checked: how often the wider shell rule flags safe code in adopting repos. Other import aliases and calls split over several lines are still missed, as the Brief and CHANGELOG say. CI's semgrep and gitleaks were not run locally.

Verdict: Ship.
