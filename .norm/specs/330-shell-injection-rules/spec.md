# Feature Specification: Catch the shell injection forms the gate misses

## Goal

The security gate blocks two command injection forms that pass today, and the
review looks for attack types a line pattern cannot judge (user confirmed
2026-12-30; step 1 of 2, step 2 turns pentest findings into regression tests).

## Scope

- JS/TS rules in `.norm/hooks/security-gate.mjs`:
  1. `exec` / `execSync` called on `child_process`, `childProcess`, `cp` or
     `require("child_process")`.
  2. A shell run with `-c` and a command that is not a plain string literal
     (today only a template string is caught).
- `ponytail-review` Norm additions: path traversal, SSRF and missing
  authorization as review checks, not gate rules (too many false hits).
- CHANGELOG `Unreleased`, `testing.md` SEC row if its wording changes.

Out of scope: other import aliases, calls split over several lines, data-flow
analysis, other languages, bundling Decepticon, launching attacks from a gate,
the finding-to-test loop (step 2), version bump.

## Acceptance

1. Both forms fail the gate; each has hitting cases in the rule table that
   fail before the fix.
2. `regex.exec()`, `db.exec()`, and a shell run with a plain literal pass.
3. The review skill names the three attack types; its upstream text is
   unchanged.
4. `npm test` and `npm run security` pass.
5. Review Ship; merged to local `develop`, not pushed.
