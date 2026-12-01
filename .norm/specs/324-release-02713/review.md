Round: 1
Commit: 00cd43b

What this change does: Bumps `package.json` to 0.27.13 and turns the Unreleased notes into a 0.27.13 section. Desk-only fixes that never reached users (the desk was removed in the same release) are dropped, and intermediate states (desk status lines, earlier off-switch wording) are merged into the behavior that ships. Load assumed: a release commit, no code.

Looks good. Ship.

Checked: every 0.27.13 bullet matches the code on the tag (verify gate reruns in `norm check`, security rules list, `.gitignore` lines, `norm live` message); no other file pins 0.27.12; `npm test` 41 / 41 and `norm security --all` clean on the release commit; CI green on `develop` and `main`; npm `latest` is 0.27.13 with a provenance statement.

Verdict: Ship.
