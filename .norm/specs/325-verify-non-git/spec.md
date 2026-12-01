# Feature Specification: Verify gate in folders that are not git checkouts

## Goal

Hotfix for 0.27.13: in a Norm install that is not a git checkout (for
example a workspace folder), `norm check` reported "uncommitted changes
(commit, then verify)" forever, even when the verify commands pass, so no job
there could be accepted. Found while updating /Users/morgan/digital-employees
(2026-12-02). Reproduced with a temp folder.

Cause: the verify result is keyed by commit; without git there is no commit,
and `git status` failing was read as "dirty".

## Scope

- Not a git checkout: `norm check` / the CLI run the commands and judge the
  result directly (no stored result); stop hooks report `skip` and pass, as
  the security gate already does there.
- Release 0.27.14 (user ask: "修复 发布"); re-run `norm update` in
  /Users/morgan/digital-employees.

## Acceptance

1. In a non-git folder, `norm check` accepts a job whose verify commands
   pass and rejects one whose commands fail, with the real failure.
2. The stop hook does not block there.
3. Git checkouts behave as before (existing tests).
4. `npm test` passes; 0.27.14 on npm.
