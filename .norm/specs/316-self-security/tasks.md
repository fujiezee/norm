# Tasks: 316-self-security

- [x] T1 Reject foreign Host / Origin on `/api/*` in the live desk server
- [x] T2 Tests: foreign Host 403, foreign Origin 403, loopback Origin OK
- [ ] T3 Validate `jobId` before joining it into a path
- [ ] T4 Test: `jobId` with `..` / `/` rejected
- [ ] T5 `scripts/security-scan.mjs`: secret patterns + shell-string / eval rules, with allowlist
- [ ] T6 `npm run security` = npm audit (high) + scan; exits 0 on current tree
- [ ] T7 Test: scan fails on planted secret and on planted shell-string spawn
- [ ] T8 CI: run `npm run security`, gitleaks, semgrep
- [ ] T9 `testing.md`: security level + risk row; document verify-gate accepted risk
- [ ] T10 Version 0.27.13 + CHANGELOG
- [ ] T11 Review (ponytail-review) Ship, stamp delivery, merge to `develop`
