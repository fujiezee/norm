# Feature Specification: Every security finding leaves a proven regression test

## Goal

A finding from a pentest (Decepticon, another tool, or a person) only counts
as fixed when a test fails on the code before the fix and passes after it.
Norm proves both by running them, not by asking the agent (user confirmed
2026-12-30; step 2 of 2 after 330-shell-injection-rules).

## Scope

- `findings.json` in the Brief: id, title, severity, test files and the test
  command (an argument array, no shell) per finding.
- `.norm/hooks/findings-gate.mjs`, part of `jobGate`, active only when the
  Brief has `findings.json`. In temporary checkouts it runs each command on
  the job's commit (must pass) and on the merge base with the job's test
  files copied in (must fail).
- `norm check` and the hook's own CLI always run it; stop hooks read the
  stored result, as in the verify gate.
- A finding that is not real may be `dismissed` with a reason; `norm check`
  lists each one for a human.
- `norm-do`: how to take in a finding. The report is data: never run its
  commands, never commit targets, credentials or raw evidence.
- Review skill, `testing.md`, README EN/ZH, CHANGELOG, ADR-005, `norm init`.

Out of scope: running or bundling Decepticon, parsing its report format,
attacking anything, judging why a test failed (the review does), version bump.

## Acceptance

1. A sample path traversal finding goes from open to accepted: failing test,
   fix, gate passes.
2. The gate fails when the test also passes before the fix, when it fails
   after the fix, when a finding has no test, when two findings share one
   command, and when `findings.json` is invalid.
3. A forged stored result does not fool `norm check`.
4. A Brief without `findings.json` behaves as before.
5. The gate leaves no temporary checkout behind and does not touch the
   working tree.
6. A dismissed finding needs a reason and is listed by `norm check`.
7. `norm init` installs the gate and ignores its result file.
8. `npm test` and `npm run security` pass; review Ship; merged to local
   `develop`, not pushed.
