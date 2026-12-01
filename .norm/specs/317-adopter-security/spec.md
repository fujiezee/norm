# Feature Specification: Security gate for adopting repos

## Goal

Every repo that adopts Norm gets an automatic security check on each
delivery, with no setup (user ask, 2026-12-02; phase 2 of 316-self-security).

## Scope

- `.norm/hooks/security-gate.mjs` (no dependencies, shipped with `.norm/`):
  secret rules for all files; code rules for JS/TS and Python.
- Scans only lines the job added: the diff from the merge base with the
  integration branch, plus uncommitted and untracked files. Old code the job
  did not touch never blocks.
- A hit blocks the accept stamp in all three gates: `norm check` / stop hooks
  (via `jobGate`) and the FDE desk (reopens `delivery.json`).
- A reviewed line passes with `security-scan: allow <reason>` on it or on
  the line above.
- `norm security` (job diff) and `norm security --all` (whole repo) CLI.
  Norm's own `npm run security` uses it; `scripts/security-scan.mjs` goes.
- On by default after `norm update`; `.norm/memory/verify.json`
  `"security": false` turns it off.
- `norm-do` Accept step and `testing.md` SEC level describe the gate and when
  to run `security-review`.

Out of scope: CI workflow templates for adopters, rules for other languages,
dependency audit, history scans.

## Acceptance

1. In a test repo, a job diff that adds a secret or `shell=True` fails the
   gate; `norm check` shows the job unaccepted with the finding.
2. The same line with an allow comment passes.
3. A hit in a file or line the job did not add does not block.
4. `"security": false` skips the gate.
5. The desk reopens an accepted stamp on a hit.
6. `npm test`, `npm run test:live`, `npm run security` pass.
7. CHANGELOG `Unreleased` entry; merged to `develop`, not pushed.

Decisions (confirmed 2026-12-02): hits block delivery; on by default.
