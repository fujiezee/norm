# Tasks: 316-self-security

- [x] T1 Reject foreign Host / Origin on `/api/*` in the live desk server
- [x] T2 Tests: foreign Host 403, foreign Origin 403, loopback Origin OK
- [x] T3 Validate `jobId` before joining it into a path
- [x] T4 Test: `jobId` with `..` / `/` rejected
- [x] T5 `scripts/security-scan.mjs`: secret patterns + shell-string / eval rules, with allowlist
- [x] T6 `npm run security` runs the scan; exits 0 on current tree (npm audit deferred, zero deps)
- [x] T7 Test: scan fails on planted secret and on planted shell-string spawn
- [x] T8 CI: run `npm run security`, gitleaks, semgrep
- [x] T9 `testing.md`: security level + risk row; document verify-gate accepted risk
- [x] T10 CHANGELOG Unreleased (version bump left to the release job)
- [x] T11 Review (ponytail-review) Ship, stamp delivery, merge to `develop`
- [x] R1 Review round 1 Must fix 1: scan main guard must use fileURLToPath (spaced paths exited 0 without scanning)
