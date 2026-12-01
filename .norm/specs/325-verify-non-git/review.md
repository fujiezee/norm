Round: 1
Commit: 8611066363702fff76a4ac01fe2dd217f7c05cdd

What this change does: In a Norm install that is not a git checkout, the verify gate no longer reads a failing `git status` as "uncommitted changes". `norm check` and the CLI run the `verify.json` commands and judge that run directly (nothing stored, since there is no commit to key it by); stop hooks report `skip` and pass, as the security gate does there. Load assumed: one developer; a workspace folder with Norm installed.

Looks good. Ship.

Checked: the non-git branch sits after the contract checks, so a missing or invalid `verify.json` still blocks there; `resolveVerifyContract` already falls back to the folder's own file when `git show` fails; inside a git checkout nothing changes (all earlier verify, review, PR and security tests pass); `--is-inside-work-tree` is checked with `-C <repo root>`, so a Norm folder nested in another repo is judged by that repo, as before; the new test accepts passing commands, rejects failing ones with the real exit code, and keeps the hook quiet, and it fails without the change. `npm test` 42 / 42, `norm security --all` clean.

Verdict: Ship.

Not checked: whether any adopter relies on running Norm jobs outside git; branches and worktrees, which the job loop requires, need git anyway.
