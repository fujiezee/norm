Round: 1
Commit: eec077edfce67899fc0381bf6effa88484f01e00

What this change does: It adds an always-on rule, `secure-coding`, that makes the agent list attacks in the Brief before it writes code, and build each defense and its attack test together with the feature. The job skill, `AGENTS.md`, the Brief template and the review skill name the same step. `norm init` installs the rule for every editor. Load assumed: text read once per session, about 550 words.

Looks good. Ship.

Checked: Brief acceptance 1 (new test compares the installed rule for six editors with the source and checks the always-on header), 2 (rule text, one-line `None: <why>`), 3 (all four files name `## Attacks`), 4 (upstream part of the review skill is byte for byte the same). `## Attacks` in this Brief is `None`: rule text and a file list, no outside input. `npm test` 52 / 52, security scan clean. No test, assertion, `verify.json` or `security-scan: allow` line removed, weakened or added.

Not checked: how much the rule changes the code agents write; that was not measured. The rule is instruction text: the review is what enforces it, and the agent that wrote the code also reviews it.

Verdict: Ship.
