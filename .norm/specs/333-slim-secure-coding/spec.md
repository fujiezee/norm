# Feature Specification: Slim the secure-coding rule

## Goal

Keep the part of `secure-coding` that showed a visible effect and drop the
rest (user confirmed 2026-12-30, after two blind comparisons).

## Evidence

Same rules with and without `secure-coding`, 3 fresh agents per side and round,
attack tests locked before the code was written:

| Round | Attacks that worked, with / without | Extra tokens | Extra time |
|---|---|---|---|
| New file service, 18 checks | 0 / 0 | 9% | 21% |
| 10 small tickets in an existing shop, 21 checks | 0 / 0 | 17% | 28% |

The only difference was that all six agents with the rule wrote `## Attacks`.
Not covered: weaker models, large repos, long sessions, other languages.

## Scope

- Rule cut to about 100 words: list attacks first, build the defense with the
  feature, test with hostile input. The defense table goes.
- `AGENTS.md` and README EN/ZH say the same and claim no security gain.
- CHANGELOG `Unreleased` entry corrected.

Out of scope: the gates, the review checks, `norm-do`, version bump.

## Attacks

None: rule text only, no outside input.

## Acceptance

1. The rule body is at most 130 words; Cursor and Claude copies are the same.
2. Every editor still gets it (existing test).
3. README and CHANGELOG do not claim safer code.
4. `npm test` and `npm run security` pass; review Ship; merged to local
   `develop`, not pushed.
