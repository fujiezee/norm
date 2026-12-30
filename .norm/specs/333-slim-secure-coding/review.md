Round: 1
Commit: 4e4a31c6a8d72788acf38adeca31c5404e543722

What this change does: It cuts the always-on `secure-coding` rule from about 550 to 117 words: list attacks first, build the defense with the feature, test with hostile input. `AGENTS.md`, README EN/ZH and CHANGELOG now say the same and claim no security gain. Load assumed: text read once per session.

Looks good. Ship.

Checked: Brief acceptance 1 (117 words; the init test compares the installed copies for six editors), 2, 3 and 4 (`npm test` 52 / 52, scan clean). `## Attacks` is `None`: rule text only. No test, gate, `verify.json` or `security-scan: allow` line changed; the existing entries in `norm-do` and the review skill still fit the shorter rule.

Not checked: the short version was not compared again. The two comparisons were small (3 per side), on one strong model and Node only, so the table may still have helped weaker models.

Verdict: Ship.
