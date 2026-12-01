Round: 1
Commit: 7bfd91b3100d0df7901e48937f26990391feb725

What this change does: The security gate learns more secret formats (Stripe, Google, JWT, passwords in URLs, hardcoded secret values, every private key header), flags committed `.env` files, and adds JS/TS rules (HTML sinks, SQL from strings, TLS off) and Python rules (unsafe deserialization, SQL from strings, `verify=False`). Norm's own ten `innerHTML` sites were checked and carry allow reasons. Load assumed: one developer; rules run on the lines a job adds.

**Must fix**

1. **Framework env files block delivery with no way out** (`.norm/hooks/security-gate.mjs`, `ENV_FILE`)
   - **What this is:** Any added `.env.<name>` file other than example / sample / template / dist is a finding.
   - **Problem:** Vite and Next.js commit `.env.development` and `.env.production` on purpose (public defaults). A job that adds one is blocked, and the env-file finding skips the allow check, so even `# security-scan: allow public defaults` on line 1 does not help.
   - **Fix:** Flag only `.env` and `.local` variants (`.env.local`, `.env.development.local`), which those frameworks say must stay out of git; the secret rules still scan every other env file line by line. Honor an allow comment on line 1.
   - **If we skip it:** Normal front-end jobs get stuck on a rule they cannot satisfy.

**Should fix**

2. **Any mention of NODE_TLS_REJECT_UNAUTHORIZED is a hit** (`JS_RULES`, "TLS check off")
   - **What this is:** The rule matches the variable name alone.
   - **Problem:** `delete process.env.NODE_TLS_REJECT_UNAUTHORIZED` or setting it to `"1"` turns checks back on, and still counts as a finding.
   - **Fix:** Match only an assignment to 0: `/NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0\b/`.
   - **If we skip it:** Safe code needs an allow comment, which trains people to allow without looking.

Checked: every new rule against a hit and a look-alike (test table); Norm repo has no new secret false positives; the ten `innerHTML` sites (escape-first renderers probed with attribute and tag injection, `javascript:` links not linked); placeholder handling in URL passwords; the gate file still skips itself only when unchanged.

Verdict: fix 1 first.

Not checked: rule precision on large real-world repos (only this repo and the test table).
