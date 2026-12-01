Round: 2
Commit: 69f5d8d5b586a0ef4696e48830b6356f03de1260

What this change does: The security gate learns more secret formats (Stripe, Google, JWT, passwords in URLs, hardcoded secret values, every private key header), flags committed `.env` and `.env*.local` files, and adds JS/TS rules (HTML sinks, SQL from strings, TLS off) and Python rules (unsafe deserialization, SQL from strings, `verify=False`). Norm's own ten `innerHTML` sites were checked and carry allow reasons. Round 2 re-checks round 1's fixes. Load assumed: one developer; rules run on the lines a job adds.

Round 1 item 1 is fixed: only `.env`, `.env.local` and `.env.<name>.local` are flagged; `.env.development` and friends are read line by line by the secret rules instead, and an allow comment on line 1 is honored and listed. Item 2 is fixed: the TLS rule matches only an assignment to `0`, and `delete process.env.NODE_TLS_REJECT_UNAUTHORIZED` passes. Both are in the rule-table test, which fails with the old rules.

Looks good. Ship.

Checked: `npm test` 314 / 314, `npm run test:live` pass, `norm security --all` clean; every rule has a hit and a look-alike case; the env rule shares the allow / `allowed` path with line rules.

Verdict: Ship.

Not checked: rule precision on large real-world repos (only this repo and the test table).
