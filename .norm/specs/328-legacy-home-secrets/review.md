Round: 1
Commit: ed5b4957d78bdacc4d2ff4cd5392587d678e25a2

What this change does: Every `norm` command used to move all of `~/.duaer` into `~/.norm`. Now it moves only the four entries duaer-spec wrote (`live`, `tools`, `update-check.json`, `cli-tools-check.json`), and `norm update` run in the home directory no longer renames `~/.duaer`. Load assumed: one developer's machine.

Looks good. Ship.

Checked: the four names against every home path in the git history of `bin/`; `~/.norm` is created only when there is something to move; a clash still leaves the old entry in place; `~/.duaer` is removed only when empty; a retry or a stop halfway leaves each entry in exactly one place, because each move is one rename; the only callers are `legacy-names-init.mjs` and `reportLegacyMigration`, and both keep working with the defaults; no test was removed or weakened. The new test fails without the fix. Brief acceptance 1 to 3 are met. `npm test` 44 / 44, security gate clean.

Not checked: a home directory reached through a symlink is compared by path only, so `norm update` there could still rename `~/.duaer`.

Verdict: Ship.
