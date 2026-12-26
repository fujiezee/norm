# Feature Specification: Norm additions to ponytail-review

## Goal

Make the review gate catch what matters most in Norm: the agent that wrote
the code also reviews it, so it may game the gates. User ask, 2026-12-26:
all four additions, no A/B eval, ship with 0.27.15.

## Scope

Append a section to `.claude/skills/ponytail-review/SKILL.md`, marked as
Norm additions; the upstream text above it stays byte for byte (DietrichGebert/ponytail,
MIT), so a later upstream update is a plain merge. Ideas adapted from
GStack's review skill (gate integrity, scope check, edge-case pass,
evidence-backed blockers).

1. Gate integrity: unexplained removed or skipped tests, weaker assertions,
   placeholders reported as done, tests that cannot fail, Brief acceptance
   edited to fit the work, new `security-scan: allow` lines or `verify.json`
   changes are **Must fix**.
2. Brief check: every acceptance item of `spec.md` is met; work outside its
   scope is named.
3. Edge-case pass: empty input, concurrency, failure midway, retries, wrong
   exit codes.
4. Severity: a confirmed bug is never downgraded; one root cause, one
   finding; unsure is not Must fix; every Must fix names file and line, quotes
   the code and gives the trigger.

Out of scope: multi-agent review, a second model, auto-fix, measuring it.

## Acceptance

1. The upstream text is unchanged; the additions follow it under a heading
   that says they are not upstream.
2. `norm init` still copies the skill unchanged (existing test).
3. README EN/ZH and CHANGELOG mention the additions.
4. `npm test` passes; review Ship; merged to `develop`.
