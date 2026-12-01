# Tasks: 317-adopter-security

- [ ] T1 `security-gate.mjs`: rules (secrets all files; JS/TS + Python code rules) and allow comment
- [ ] T2 Added-line detection: merge base with integration branch + uncommitted + untracked
- [ ] T3 `securityStatus` honors `verify.json` `"security": false`
- [ ] T4 `jobGate` fails on a security hit (norm check + stop hooks)
- [ ] T5 Desk reopens an accepted stamp on a hit, with a nudge
- [ ] T6 `norm security` / `norm security --all`; `npm run security` uses it; remove `scripts/security-scan.mjs`
- [ ] T7 Tests: added hit fails; allow passes; untouched old hit ignored; off switch; Python rule
- [ ] T8 Hook commit reminder lists the new hook file
- [ ] T9 `norm-do` Accept step + `testing.md` SEC level for adopters
- [ ] T10 CHANGELOG Unreleased
- [ ] T11 Review Ship, stamp, merge to `develop`
