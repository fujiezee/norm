# Feature Specification: `norm check` does not trust a stored verify result

## Goal

A forged `verify-gate.json` pass must not get past `norm check` (user ask,
2026-12-02: close the known point from 321-remove-desk).

## Scope

- With `run` (`norm check`, `node .norm/hooks/verify-gate.mjs`) the verify
  commands always run; the stored result is written, never read.
- Stop hooks keep reading the stored result: they cannot run slow commands,
  and they only nudge the agent; `norm check` is the verdict.
- Docs say plainly what stays trusted: the stop hook's read and `review.md`
  are written by the agent; `norm check`, CI and a human reading the review
  are the checks it cannot fake.

Limit (recorded): the agent runs as the same OS user, so no local file it can
write is unforgeable; signing would not help because it can read the key.

## Acceptance

1. A forged pass in `verify-gate.json` for the current commit makes
   `norm check` run the commands and report the real failure.
2. The stop hook still reads the stored result (no command run).
3. `npm test` passes; merged to `develop`, not pushed.
