Round: 1
Commit: 75820561d664befc735d9db2708941b14ff0dc39

What this change does: For jobs that change how something looks or is used, the `norm-do` job loop now uses the `ui-ux-pro-max` skill when it is installed. It reads the repo's `design-system/<slug>/MASTER.md`; for a new page or product it shows the human a proposed design system and saves it only after they confirm. It follows the skill's stack guidance and records the skill's pre-delivery checks as `UI checks:` in `review.md`, without gating. `norm check --workplace` prints a non-failing note for a front-end repo where the skill is missing. Load assumed: one developer; the check reads one `package.json` and stats six paths.

Looks good. Ship.

Checked: the note is printed after the workplace list and never touches `missing`, so exit codes are unchanged (test compares statuses); a malformed or `null` `package.json` returns "not front-end" instead of throwing (fixed in this round, test added); `homedir()` follows `HOME`, which the test uses to isolate the global case; the skill is found in the project or home under `.claude`, `.agents` or `.cursor`; the `norm-do` edit is in `.cursor/skills/norm-do`, which `norm init` / `update` mirror to `.claude` and `.agents`; the confirm-before-persist rule is stated to override the "may proceed" cases above it, and `--force` is forbidden, matching the skill's own rule; the UI checks are described as not enforced, and no hook parses them. The test fails without the change. `npm test` 43 / 43, `norm security` clean.

Should fix: none.

Not checked: monorepos whose front-end `package.json` is not at the repo root get no note (it is only a hint); a skill installed only for Copilot (`~/.copilot/skills`) is not looked for, so such a machine sees the note.

Verdict: Ship.
