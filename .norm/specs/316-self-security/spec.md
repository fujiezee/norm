# Feature Specification: Security checks for Norm itself

## Goal

Detect security problems in Norm's own code during development, and fix the
confirmed high-risk ones (user ask, 2026-12-02). Phase 1 of 2; phase 2 brings
the same gate to adopting repos.

## Scope

- `npm run security`: a repo-local secret scan and static rules for our risk
  patterns (string-built shell commands, `eval` / `new Function`). No new
  runtime or dev dependencies. Dependency audit is deferred: the package has
  zero dependencies and no lockfile, so `npm audit` has nothing to check; add
  it with the first dependency.
- CI runs `npm run security`; CI additionally runs gitleaks and semgrep.
- Fix confirmed findings, one commit each:
  1. Live desk `/api/*` accepts cross-site and DNS-rebinding requests (no
     Host / Origin check; `text/plain` JSON bodies are parsed).
  2. `jobId` is joined into a path unchecked (`../` escapes `jobs/`).
- Security cases in `npm run test:live` / `npm test` that prove the fixes.
- `.norm/memory/testing.md` gains a security level and risk row.

Out of scope: gate for adopting repos (phase 2); external scanners such as
nuclei; probing any non-local target.

Accepted risk (documented, not changed): the verify gate runs commands from the
repo's own `.norm/memory/verify.json` with a shell, the same trust boundary as npm
scripts.

## Acceptance

1. `npm run security` exits 0 on the tree and non-zero when a planted secret or
   shell-string spawn is added.
2. `/api/*` returns 403 for a foreign `Host` and for a foreign `Origin`;
   same-origin and loopback requests still work (Cursor IDE Browser loopback
   ports included).
3. A `jobId` containing `/`, `\` or `..` is rejected.
4. `npm test` and `npm run test:live` pass; CI workflow runs the security step.
5. CHANGELOG `Unreleased` entry, merged to `develop`, not pushed. No version
   bump: this repo bumps in a dedicated release job.
