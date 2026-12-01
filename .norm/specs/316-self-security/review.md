Round: 1
Commit: 34ae40cbce464f2f46c2988dc2c142e5852d0c6e

What this change does: The Norm FDE desk now refuses `/api/*` calls whose `Host` or `Origin` is not loopback, so a web page in the same browser can no longer drive the desk, and a `jobId` that could leave the `jobs/` folder is rejected. A new `npm run security` scans the repo for committed secrets and risky code patterns; CI runs it plus semgrep and gitleaks. Load assumed: one developer running the desk on their own machine.

**Must fix**

1. **Security scan passes without scanning when the path has a space** (`scripts/security-scan.mjs:64`)
   - **What this is:** The script only runs its main block when `import.meta.url` equals `file://` plus the script path.
   - **Problem:** `import.meta.url` is URL-encoded, so a checkout under `/Users/a/My Projects/norm` gives `My%20Projects` on one side and `My Projects` on the other. The block never runs and the process exits 0. Reproduced: a copy under a spaced folder exits 0 even for a root that does not exist.
   - **Fix:** Compare `fileURLToPath(import.meta.url)` with `path.resolve(process.argv[1])`, the same guard `bin/live-tooling.mjs` uses. Use `fileURLToPath` in the test's repo-root line too.
   - **If we skip it:** The security gate reports clean on any machine whose path has a space, which is exactly the failure a gate must never have.

**Nice to have**

2. **Pin the gitleaks download by checksum** (`.github/workflows/ci.yml`)
   - **What this is:** CI downloads the gitleaks release tarball and runs it.
   - **Problem:** The version is pinned, but the bytes are not; a replaced release asset would run in CI.
   - **Fix:** Add `sha256sum -c` against the checksum from the release's `checksums.txt`.
   - **If we skip it:** Low risk; GitHub release assets are rarely replaced.

Checked: Origin / Host parsing against `http://127.0.0.1@evil.com`, `localhost.evil.com`, `null` and missing headers; same-origin desk fetches (GET sends no Origin, POST sends the loopback one); every caller of `syncJobDirToDb` / `ensureJobDirMaterialized` passes generated ids; the three semgrep suppressions (all values pass through `esc()`); the tests fail with the fixes removed.

Verdict: fix 1 first.

Not checked: whether Cursor IDE Browser's proxy rewrites `Host` to something non-loopback; gitleaks over full history (local binary run was not permitted), so CI may surface old history hits on its first run. Pre-existing and out of scope: deliverable HTML served at `/api/artifact/` runs on the desk origin and so passes the new check.
