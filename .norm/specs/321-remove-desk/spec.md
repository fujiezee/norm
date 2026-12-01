# Feature Specification: Remove the Norm FDE web desk

## Goal

Remove the Norm FDE web desk (`norm live`, http://127.0.0.1:8787). Neither the
team nor customers use it; Norm runs inside Claude Code, Cursor and other
editors (user decision, 2026-12-02).

## Scope

- Delete `bin/norm-live.mjs`, `bin/live-*.mjs`, `bin/deploy-targets.mjs`,
  `web/live-dev/`, desk-only tests, `live` / `test:live` scripts, `web` in the
  package files, the CI live-smoke job.
- `norm live` prints that the desk was removed (exit 1). `~/.norm/live` data
  is left untouched.
- Keep "tests must pass before accepted": `.norm/memory/verify.json` commands,
  which only the desk ran, now run in a new `.norm/hooks/verify-gate.mjs`
  via `jobGate`. `norm check` and `node .norm/hooks/verify-gate.mjs` run them
  and store the result per commit in the Brief; stop hooks only read it
  (hosts kill slow hooks). Commands committed on the integration branch win.
- Docs: README (EN/ZH), intro site, AGENTS.md, rules, norm-do, testing.md,
  live-desk doc and other desk mentions; CHANGELOG marks it breaking.
- CI runs `npm test` instead of the live smoke.

Out of scope: editor-side skills, review / PR / security gates (kept).

## Acceptance

1. No desk code, web assets, scripts or CI job remain; `norm live` explains
   the removal.
2. An accepted job whose verify commands fail, or were not run on the current
   commit, is unaccepted in `norm check` and blocked by the stop hook;
   `norm check` runs them and passes once they pass.
3. A job branch cannot weaken the commands committed on `develop`.
4. Docs no longer describe the desk as a feature.
5. `npm test`, `npm run security` pass. Merged to `develop`, not pushed.

Decision (2026-12-02): option A, verify commands move into `norm check` /
stop hooks.
