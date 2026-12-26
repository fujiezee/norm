Round: 1
Commit: 12f92e06d4c613a309f2b76d9229b3be2faadf2b

What this change does: It appends a "Norm additions (not upstream)" section to the `ponytail-review` skill. The section adds checks for gamed gates, a check of every Brief acceptance item, an edge-case pass and severity rules. README EN/ZH and CHANGELOG describe it. It is text read by the reviewing agent; no code changes. Load assumed: one agent reviewing one job diff.

Looks good. Ship.

Checked: the part above the new section is byte for byte the previous file (`cmp`); the frontmatter is untouched, so the skill still loads; the new section keeps the upstream groups and the `Verdict: Ship.` line that the review gate parses; no test, assertion, `spec.md` acceptance, `verify.json` or `security-scan: allow` line changed. Brief acceptance 1 (upstream unchanged, marked heading), 2 (existing init test passes) and 3 (docs) are met; 4 completes with this review and the merge. `npm test` 43 / 43, security gate clean.

Not checked: whether the additions catch more bugs. The human chose to ship without an A/B eval (2026-12-26).

Verdict: Ship.
