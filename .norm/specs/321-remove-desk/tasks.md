# Tasks: 321-remove-desk

- [x] T1 `.norm/hooks/verify-gate.mjs`: contract (develop wins), run + per-commit result, hook read-only
- [x] T2 `jobGate` runs security → verify → review → PR; `norm check` runs verify, `norm job` reads
- [x] T3 Tests: pending/fail/dirty/pass per commit, develop wins, missing contract
- [x] T4 Delete desk code, web assets, desk-only tests; fix shared tests
- [x] T5 `norm live` removal message; drop live flags; package scripts/files; CI test job
- [x] T6 Docs: README EN/ZH, site, AGENTS.md, rules, norm-do, testing.md, docs/agent, CHANGELOG
- [ ] T7 Review Ship, stamp, merge to `develop`
- [x] R1 Review round 1 Must fix 1: verify result off the job branch is not re-demanded after merge
