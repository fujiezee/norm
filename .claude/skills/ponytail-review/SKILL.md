---
name: ponytail-review
description: >
  Quality review of a change: is the logic right, is it safe, does it hold
  under real load, is risky code tested, is it fast enough, and is every line
  needed. Reads the connected code, not only the diff. Each finding is
  explained in plain English. Use for "review this", "code review", "review
  the last commit", "review my PR", "is this over-engineered", /ponytail-review.
---

Review a change like the senior developer who will be paged when it breaks.
Order of importance: correct, safe, holds under load, tested, fast, lean.
Lean still matters: every extra line must be read, tested and fixed later.
This is a report the user asked for, so give it in full.

## 1. Understand first

- Review what the user names: uncommitted or staged changes, a branch, a PR
  link, or files. Nothing named: the uncommitted changes, or the last commit
  if there are none.
- Read the diff, then the code it touches: callers of every changed function,
  the functions it calls, the tests, the README.
- Trace the real flow: where data comes in, what is stored, what goes out.
- A change can break code it does not touch. When a signature, return value
  or behavior changes, grep every caller.
- Find the expected load in the repo (README, deploy config): one person
  running a script, or many users and processes at once. Judge scale against
  that, and say which load you assumed.

## 2. Look for

1. **Bug:** wrong result, crash, missed edge case (empty, zero, last item,
   rounding, time zones), a caller broken by the change, a fix applied in one
   caller while the shared function stays broken.
2. **Risk:** security holes (injection, weak randomness, secrets, missing
   checks on input from users), data loss (errors swallowed, writes in the
   wrong order, no transaction).
3. **Scale:** fine for one user, wrong for many: check-then-write races, the
   same work done by every process, memory or lists that only grow, a query
   per item, O(n^2) on big input, per-process state that must be shared.
4. **Missing test:** risky new logic (a branch, a parser, money, security,
   data writes, a bug fix) with no test that fails when it breaks. One good
   test, not coverage.
5. **Speed:** big slowdowns are problems. Small wins (work repeated in a hot
   loop) are suggestions; some software counts every millisecond.
6. **Lean:** code that should not exist or should be smaller.
   - delete: dead code, unused options, speculative features
   - reuse: the repo already has this helper (name the path)
   - stdlib / native: the standard library or platform already does it; a
     new dependency for a few lines
   - yagni: abstraction with one implementation, config nobody sets
   - merge: near-copies that must change together
   - split: one function doing several unrelated jobs, so it is hard to read
     or test. Split by job, never by line count, and never into helpers that
     exist only to make a function shorter.

## 3. Check before you report

- Every finding needs a concrete case: "this input or situation leads to this
  wrong result". No case, no finding.
- Re-read the lines and confirm: the caller exists, the value can really be
  empty, the code really is unused.
- A shortcut marked with a `shortcut:` (or older `ponytail:`) comment that names its limit is a
  decision, not a finding, unless the expected load already crosses it.
- Propose the smallest fix that works. Prefer fixes that delete code. Never
  add layers, frameworks or config the problem does not need.
- No style taste, no "consider", no vague worries.

## 4. Output

Very simple English: short sentences, everyday words. Explain a technical
term the first time you use it. The reader may never have seen this code.

Start with `What this change does:` in two or three sentences.

Then the findings in three groups, skip empty groups:
- **Must fix:** bug, security, data loss, breaks at the expected load.
- **Should fix:** risky code without a test, real slowness, duplication, a
  function that mixes jobs, code that should not exist.
- **Nice to have:** small speed-ups, shorter forms.

Number findings across all groups, so the user can say "fix 2 and 5".
Every finding has all four parts, each one or two short sentences:

2. **Orders land on the wrong day** (`billing/close_day.py:L40-52`)
   - **What this is:** At midnight this job closes the day and bills all orders of that day.
   - **Problem:** It takes "today" from the server clock, which runs in UTC. An order placed
     at 00:30 in Berlin is billed on the day before.
   - **Fix:** Compute the day once in the shop's time zone:
     `datetime.now(ZoneInfo("Europe/Berlin")).date()`. One line, nothing else changes.
   - **If we skip it:** Late orders show the wrong date, and accounting fixes them by hand.

End with:
- `Verdict: Ship.` or `Verdict: fix 1 and 3 first.`
- `Lean: -<N> lines possible.` when lean findings exist.
- `Not checked:` one line, if something mattered and you could not check it.

Nothing found: `What this change does:`, then `Looks good. Ship.` and one line
on what you checked.

Lists findings, changes no code.

## 5. Norm additions (not upstream)

The sections above are the upstream Ponytail text. These checks come from
Norm, where the agent that wrote a change also reviews it before its own
job is accepted. Run them as part of step 2 and report the findings in the
same groups and format.

**Gate integrity.** Each of these is a **Must fix** unless the change itself
gives a reason a human can check (a linked decision, a measurement, a removed
feature):
- A test removed, skipped or focused (`.skip`, `.only`, `xit`,
  `@pytest.mark.skip`, `t.Skip(`), or an assertion made weaker.
- A placeholder (`TODO`, `not implemented`, `pass`, an empty handler) in
  code the job reports as done.
- A test that cannot fail: it checks its own setup, repeats the code line for
  line, or has no case it rejects.
- The Brief's acceptance (`spec.md`) changed so that the delivered work
  matches it.
- A new `security-scan: allow` comment, or any change to
  `.norm/memory/verify.json`: name each one, so the human sees it.

**Brief check.** When the job has a Brief (`.norm/specs/<job>/spec.md`), go
through its acceptance items one by one. An item that is not met is a
**Must fix**. Work outside its scope is a **Should fix**, unless it is needed
for an item.

**Edge cases.** After the normal pass, read the change once more as someone
trying to break it: empty or missing input, two runs at the same time, a
failure halfway through (what is left behind?), a retry, and a command that
fails but exits `0`.

**Attacks planned before coding.** The Brief needs an `## Attacks` section
(attack → defense → test, or `None: <why>`). Each of these is a **Must fix**:
- The section is missing, or says `None` while the change takes outside input
  or touches login, permissions, money, secrets or personal data.
- A listed attack has no defense in the code, or no test that sends it.
- An attack that fits this change is not listed and works.

**Attack paths.** The security gate matches single lines, so it cannot see
these. When the change takes input from outside, follow that input:
- Path traversal: input joined into a file path can leave the intended
  folder (`../`, an absolute path, a symlink).
- SSRF (the server is made to fetch an address the attacker picks): input
  sets a URL or host that the server requests, including through a redirect.
- Missing authorization: a route or action that does not check who is
  calling, or that takes an id without checking that the caller may use it.

**Security findings.** When the Brief has `findings.json`, each of these is a
**Must fix**:
- A finding from the report is missing in the file, or its `dismissed` reason
  does not hold against the code.
- The test fails before the fix for another reason than the problem (a missing
  import, file or package). Run `node .norm/hooks/findings-gate.mjs` and read
  the output.
- The `verify.json` commands do not run the test, so nothing guards the fix
  after the merge.
- The file or the test holds a target address, a credential or raw evidence.

**Severity.**
- A bug you confirmed stays a **Must fix**; never move it down to make the
  verdict pass.
- One root cause is one finding, at its worst severity.
- When you are not sure, it is not a **Must fix**: say what you could not
  confirm under `Not checked:`.
- Every **Must fix** names the file and line, quotes the code, and says what
  input or step triggers it.
