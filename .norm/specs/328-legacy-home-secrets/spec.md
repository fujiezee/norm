# Feature Specification: Leave other apps' files in ~/.duaer

## Goal

Every `norm` command moves all of `~/.duaer` into `~/.norm`. Other Duaer
products keep files there too: motioneed reads its API key from
`~/.duaer/secrets`. Once that folder exists, the next `norm` run would move it
and break them. User ask, 2026-12-26.

## Scope

- `migrateLegacyHome` moves only what duaer-spec itself wrote there: `live`,
  `tools`, `update-check.json`, `cli-tools-check.json`.
- `migrateLegacyRepo` does not rename `.duaer` when the target is the home
  directory.

Out of scope: moving back entries that an earlier version already moved.

## Acceptance

1. `~/.duaer/secrets` stays in place, with and without an existing `~/.norm`;
   the listed entries still move.
2. `norm update` in the home directory leaves `~/.duaer/secrets` in place.
3. The new tests fail without the fix; `npm test` passes; review Ship.
