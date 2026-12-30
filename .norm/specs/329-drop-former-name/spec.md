# Remove the former product name

## Goal
Norm must not introduce or mention its former name.

## Acceptance
1. README, CHANGELOG, ADRs, skills, extension metadata and CLI messages use only the current name.
2. Installs from before the rename still migrate.
3. A test fails when the former name comes back.

## Out of scope
- Past Briefs under `.norm/specs/`, which are not published.
- The strings in `bin/legacy-names.mjs` and its tests that migration has to match.
