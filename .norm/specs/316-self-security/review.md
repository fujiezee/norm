Round: 2
Commit: 4c625707acb4c6c76b35a028e3ff7335fa3f14f7

What this change does: The Norm FDE desk now refuses `/api/*` calls whose `Host` or `Origin` is not loopback, so a web page in the same browser can no longer drive the desk, and a `jobId` that could leave the `jobs/` folder is rejected. A new `npm run security` scans the repo for committed secrets and risky code patterns; CI runs it plus semgrep and gitleaks. Round 2 re-checks the fix for round 1's Must fix (scan CLI exited 0 without scanning from a spaced path). Load assumed: one developer running the desk on their own machine.

Round 1 item 1 is fixed: the main guard compares `fileURLToPath(import.meta.url)` with `fs.realpathSync(process.argv[1])`, which handles URL encoding (spaces) and symlinked folders (macOS `/var` to `/private/var`). `argv[1]` is always an existing file here (the script, or the test file under `node --test`), so `realpathSync` cannot throw. The new test copies the script into a spaced temp folder and expects a non-zero exit for a missing root; it fails with the fix removed and passes with it. On Linux CI there is no symlink, but the space still covers the encoding case.

**Nice to have**

1. **Pin the gitleaks download by checksum** (`.github/workflows/ci.yml`)
   - **What this is:** CI downloads the gitleaks release tarball and runs it.
   - **Problem:** The version is pinned, but the bytes are not; a replaced release asset would run in CI.
   - **Fix:** Add `sha256sum -c` against the checksum from the release's `checksums.txt`.
   - **If we skip it:** Low risk; GitHub release assets are rarely replaced.

Checked: `npm test` 306 / 306, `npm run test:live` pass, `npm run security` clean, semgrep `p/javascript` + `p/nodejs` exit 0 on `bin web scripts`; Origin / Host parsing against `http://127.0.0.1@evil.com`, `localhost.evil.com`, `null` and missing headers; every caller of the changed job-dir helpers; each fix's test fails with the fix removed.

Verdict: Ship.

Not checked: whether Cursor IDE Browser's proxy rewrites `Host` to something non-loopback; gitleaks over full history (local binary run was not permitted), so CI may surface old history hits on its first run. Pre-existing and out of scope: deliverable HTML served at `/api/artifact/` runs on the desk origin and so passes the new check; `bin/live-tooling.mjs:294` has the same `path.resolve` main guard, so its `--refresh-clis` CLI does nothing from a symlinked path.
