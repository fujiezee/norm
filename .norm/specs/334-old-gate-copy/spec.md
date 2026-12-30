# Feature Specification: The gate does not flag its own older copies

## Goal

After `norm update`, the stop hook in the primary checkout reads older
worktrees. Their unchanged copy of `security-gate.mjs` from an earlier release
is reported as risky code (seen in 16 worktrees of one project after
0.27.18). Fix it and ship 0.27.19 (user confirmed 2026-12-30).

## Cause

The rule list matches its own labels, so the gate skips the file only when it
equals the running copy byte for byte. A copy from another release does not.

## Scope

- Write the rule labels so that they do not match the rules; drop the skip of
  the running copy. No later release needs a new exception.
- Skip the two contents already released (0.27.13-0.27.17, 0.27.18) by
  SHA-256.

Out of scope: other hook files, old jobs that miss a `review.md`.

## Attacks

- Hide risky code in a file named like the gate, or in an edited old copy →
  only the exact released bytes are skipped, never a name or path → test
  appends a secret and a shell call to the current and the old copy.

## Acceptance

1. An unchanged 0.27.17 or 0.27.18 copy is not reported; an edited one is.
2. The current file scans clean without an exception.
3. Rule names in the output stay the same.
4. `npm test` and `npm run security` pass; review Ship; CHANGELOG entry.
