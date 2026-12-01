# Tasks: 319-security-rules

- [x] T1 Secret rules: Stripe, Google, JWT, URL password, hardcoded secret, all private keys
- [x] T2 `.env` file rule (examples excluded)
- [x] T3 JS/TS rules: HTML sinks, SQL strings, TLS off
- [x] T4 Python rules: unsafe deserialization, SQL strings, verify=False
- [x] T5 Review Norm's 10 innerHTML sites (escaping verified, chat markdown probed) and add allow reasons
- [x] T6 Rule table test (hit + look-alike per rule)
- [x] T7 Docs: testing.md, CHANGELOG
- [x] T8 Review Ship, stamp, merge to `develop`
- [x] R1 Review round 1: env rule flags only .env and .local variants, honors allow; TLS rule matches only =0
