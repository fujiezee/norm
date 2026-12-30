# Secure coding: defend while you write

For code that takes outside input (model output included) or touches login,
permissions, money, secrets or personal data:

1. **Before the first line of code**, think as the attacker and write
   `## Attacks` in the Brief, one line each: attack → defense → test. Only
   attacks that fit this change. Nothing applies: `None: <why>`.
2. **Build each defense with the feature**, in the same step, never as a TODO
   or a later hardening task.
3. **Test it with hostile input** against local code, never a live system:
   refused, nothing changed, and normal input still works.

If the safe way changes what the human asked for, say so before building it.
