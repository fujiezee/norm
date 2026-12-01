# Feature Specification: A job cannot waive its own security gate

## Goal

Close the gap where the employee can switch off or silently bypass the
security gate it is judged by (user ask, 2026-12-02: follow the recommended
order; item 1 of 4).

## Scope

- `"security": false` in `.norm/memory/verify.json` counts only as committed
  at the merge base with the integration branch (or `HEAD` when on it). Edits
  on the job branch, committed or not, do not turn the gate off.
- `security-scan: allow` needs a reason; without one the hit stands.
- Every hit kept by an allow comment is listed for a human: `norm security`,
  `norm check` (as `warn`), and the Norm FDE desk status line.
- Docs: gate header, `norm-do`, `AGENTS.md`, rules, `testing.md`, CHANGELOG.

Out of scope: blocking on allow comments (they stay allowed; a human
confirms); new rules (job 2).

## Acceptance

1. A job branch that writes or commits `"security": false` still fails on a
   risky added line; the same switch committed on `develop` turns it off.
2. `security-scan: allow` with no reason does not suppress the hit.
3. An allowed hit shows up in `norm security`, `norm check` and the desk.
4. `npm test`, `npm run test:live`, `npm run security` pass.
5. Merged to `develop`, not pushed.

Assumption (recorded): an off switch committed on `develop` after the job
branched only applies once the branch picks it up (merge base moves).
