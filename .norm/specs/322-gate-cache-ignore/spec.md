# Feature Specification: Ignore gate result caches

## Goal

Fix: the verify gate writes `.norm/specs/<job>/verify-gate.json` (and PR mode
writes `pr-gate.json`); both were untracked files, so every job left the
checkout dirty and `git worktree remove` refused to clean up. Found on the
handoff of 321-remove-desk (2026-12-02).

## Scope

- `norm init` / `update` add `.norm/specs/*/verify-gate.json` and
  `.norm/specs/*/pr-gate.json` to `.gitignore`, next to `.worktree/`, once.
- This repo's `.gitignore` gets the same lines.

## Acceptance

1. After init, a job with a stored verify result leaves `git status` clean.
2. Running init twice adds each line once.
3. `npm test` passes; merged to `develop`, not pushed.
