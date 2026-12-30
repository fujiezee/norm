# Secure coding: defend while you write

Applies whenever code takes input it does not control (request, form, file
name, upload, URL, webhook, message, environment of another user, model
output), or touches login, permissions, money, secrets or personal data.

**Before the first line of code**, think as the attacker: what do I control,
where does it end up, what do I gain? Write the answer in the Brief under
`## Attacks`, one line each: attack → defense → test. Only attacks that fit
this change, no generic list. Nothing applies: one line, `None: <why>`.

**While coding**, the defense is part of the feature, in the same step. Never
leave it as a TODO or a later hardening task. Use the framework's own
protection before writing one. Defaults:

| Outside input reaches | Attack | Default defense |
|---|---|---|
| A shell or process | Command injection | Argument list, no shell; allowlist the program; `--` before values |
| A database query | SQL / NoSQL injection | Bound parameters; allowlist column and sort names; check that a value is a string, not an object |
| A file path | Path traversal | Own generated name, or resolve the real path and check it is inside the folder |
| A URL the server requests | SSRF | Allowlist hosts; otherwise block private and metadata addresses after DNS and on every redirect |
| A page | XSS | Framework escaping; no raw HTML; allow only `https:` / `http:` links |
| An id or a route | Reading or changing other people's data | Check on the server, on every call, that this user may use this object; deny by default |
| A state change with cookies | CSRF | SameSite cookies plus the framework's token or an Origin check |
| An object copied into a model | Setting `role`, `price`, `ownerId` | Pick the allowed fields by name |
| Money, stock, coupons, one-time codes | Double use, negative or huge amounts | Server computes the price; range check; one transaction or a unique key |
| Login, reset, codes, costly calls | Guessing, flooding | Rate limit; same answer for unknown users; random tokens that expire |
| An upload or a parser | Oversized or disguised files | Limit size and count; check the content; store outside the web root |
| A model prompt or an agent tool | Prompt injection | Model output is outside input; least privilege for tools; a human confirms risky actions |
| Logs, errors, API answers | Leaking secrets or personal data | Return chosen fields only; no stack trace to users; no secrets in logs |

- Check on the server; a check in the browser is only convenience.
- Validate at the edge, and defend again where the value is used.
- When a check fails or errors, refuse.
- Passwords, crypto, sessions and tokens: a proven library, never your own.

**Test the attack with the feature:** send the hostile input to local code and
assert that it is refused and nothing changed. Include one normal input, so
the defense does not break real users. Never test against a live system.

If the safe way changes what the human asked for, say so before building it.
