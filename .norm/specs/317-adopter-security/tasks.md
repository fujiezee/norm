# Tasks: 317-adopter-security

- [x] T1 `security-gate.mjs`: rules (secrets all files; JS/TS + Python code rules) and allow comment
- [x] T2 Added-line detection: merge base with integration branch + uncommitted + untracked
- [x] T3 `securityStatus` honors `verify.json` `"security": false`
- [x] T4 `jobGate` fails on a security hit (norm check + stop hooks)
- [x] T5 Desk reopens an accepted stamp on a hit, with a nudge
- [x] T6 `norm security` / `norm security --all`; `npm run security` uses it; remove `scripts/security-scan.mjs`
- [x] T7 Tests: added hit fails; allow passes; untouched old hit ignored; off switch; Python rule
- [x] T8 Hook commit reminder lists the new hook file
- [x] T9 `norm-do` Accept step + `testing.md` SEC level for adopters
- [x] T10 CHANGELOG Unreleased
- [x] T11 Review Ship, stamp, merge to `develop`
- [x] R1 Review round 1 Must fix 1: pin git diff prefixes so user diff config cannot hide files
