# Feature Specification: Broader security gate rules

## Goal

The security gate catches the common secret formats and risky code it missed
(user ask, 2026-12-02: item 2 of 4).

## Scope

- Secrets (any file): Stripe live keys, Google API keys, JWTs, passwords in
  connection URLs (placeholders excluded), hardcoded `password` / `secret` /
  `api_key` / token values (12+ chars with a letter and a digit), all private
  key headers (incl. PGP, encrypted).
- Committed `.env` and `.local` env files (`.env.local`, `.env.*.local`);
  other env files are read line by line by the secret rules.
- JS/TS: built `innerHTML` / `outerHTML`, `insertAdjacentHTML`,
  `document.write`, `dangerouslySetInnerHTML`, SQL built from strings,
  TLS verification off.
- Python: `pickle` / `marshal` / `dill` loads, `yaml.load` without
  `SafeLoader`, SQL built from strings, `verify=False`.
- Norm's own hits reviewed one by one; safe ones get an allow reason.

Out of scope: other languages, data-flow analysis (still line patterns).

## Acceptance

1. Each new rule has a hitting and a look-alike case in a test table.
2. `npm run security` clean on this repo with every new allow reviewed.
3. `npm test`, `npm run test:live` pass. Merged to `develop`, not pushed.
