# Feature Specification: Defend against attacks while writing the code

## Goal

The employee thinks like an attacker before it writes code and builds the
defense with the feature, instead of learning about a hole from a scan, a
review or a real attack (user ask, 2026-12-30, correcting the focus of 330 and
331, which check afterwards).

## Scope

- New always-on rule `secure-coding`, installed for every supported editor:
  when it applies, how to list attacks before coding, the default defense for
  each kind of input, and testing the attack together with the feature.
- `norm-do`: the Brief gets an `## Attacks` section before Work; each attack
  becomes a task; the defense ships in the same step as the feature.
- `AGENTS.md` and the spec template carry the same step.
- `ponytail-review`: a missing or unmet `## Attacks` is a Must fix.
- README EN/ZH, CHANGELOG.

Out of scope: a script that judges whether the attack list is complete (it
cannot); rules per framework; new gate patterns; version bump.

## Attacks

None: this job changes rule text and the list of files `norm init` copies. It
reads no outside input.

## Acceptance

1. `norm init` installs the rule for Cursor, Claude Code, Windsurf, Devin,
   Cline and Continue; the Cursor and Claude copies say the same.
2. The rule tells the agent to list attacks before coding, and a job without
   outside input needs only one line.
3. `norm-do`, `AGENTS.md`, the spec template and the review name the
   `## Attacks` section.
4. The upstream part of `ponytail-review` is unchanged.
5. `npm test` and `npm run security` pass; review Ship; merged to local
   `develop`, not pushed.

Assumption: enforced through the review gate, not a new script.
