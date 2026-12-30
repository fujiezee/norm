# Testing expectations (project contract)

Agents **must** read this file before marking work verified or accepting a job.
This file is the **Norm** repo contract. Adopters replace command examples
with their product scripts; keep the level model and risk rules unless an ADR
documents a change.

## Levels

| Level | What | Typical commands (this repo) | Default owner |
|---|---|---|---|
| **L0** | Lint / typecheck / static | `node --check bin/norm.mjs` `node --check .norm/hooks/*.mjs` | After every implementation pass |
| **L1** | Unit tests for changed modules | `npm test` when unit files exist under `test/` | Default for code changes |
| **L2** | Integration / product acceptance at changed boundaries | project acceptance or integration suite | When boundaries or core paths change |
| **L3** | Automated E2E / protocol smoke for user-visible paths | project E2E suite (this repo has no UI; the intro site is checked in a real browser at 375px and 1280px) | When user-visible paths change |
| **L4** | Manual account / device path when automation cannot cover auth or real data | documented steps in the Brief | When UI/auth and no automated substitute |
| **SEC** | Secret scan (API keys, tokens, JWTs, private keys, URL passwords, hardcoded secrets, committed `.env`) + risky code (JS/TS and Python: shell strings, eval, HTML sinks, SQL from strings, unsafe deserialization, TLS off) on the lines the job added | **`node .norm/hooks/security-gate.mjs`** (whole repo: `--all`; this repo: `npm run security`, and CI also runs semgrep and gitleaks) | Every code change (seconds); enforced by the accept gates |

IDE Browser / MCP exploration is **optional discovery**. It does **not** replace
L3 when an automated suite covers the touched path.

## Risk table (what to run)

| Change touch | Minimum before accept / merge to `develop` |
|---|---|
| Docs / comments only | None (note in Brief) |
| Internal code, same behavior | L0 + L1 for affected packages |
| API / data / core path | L0 + L1 + L2 (or documented equivalent) |
| User-visible or protocol-visible UI/UX | L0 + L3 + update E2E catalog; with `ui-ux-pro-max` installed, its pre-delivery checks (`UI checks:` in `review.md`) |
| Auth / payments / irreversible ops | Above + L4 if L3 cannot cover |
| Spawns processes, builds file paths from input, adds or changes an HTTP route, or handles credentials | Above + SEC + `security-review` of the diff; new trust boundary gets a test |

Prefer **targeted subsets** over full monorepo suites. Do not skip a required
level without an explicit waiver in the feature docs (`tasks.md` or Spec).

## Opt-in (still need an explicit ask or Spec note)

Mark these in the project table when they are expensive:

- Full-repo E2E (vs subset)
- Remote CI-only jobs the agent would trigger manually
- Live paid LLM / third-party smoke
- Production / staging account checks beyond local

Absence from this opt-in list means the agent **runs** the level when the risk
table requires it — the human does **not** have to re-request ordinary
verification.

## Definition of Done (agent-owned work)

Before `delivery.json` `accepted` and before merging the request branch into
local **`develop`**:

1. [ ] Required levels from the risk table have been **executed** (or waived in writing)
2. [ ] Failures fixed or the job left `open` with a clear remaining note
3. [ ] User/protocol-visible changes: E2E catalog scenario added/updated
4. [ ] Handoff mentions what was run (commands + result)

## Phase hooks (Norm)

| Phase | Verification action |
|---|---|
| `specify` | Independent Test + acceptance scenarios; name expected levels |
| `plan` | Fill **Testing** with concrete commands / levels |
| `tasks` | **Default:** verification tasks per story (not optional) |
| `implement` | Run relevant checks as tasks complete |
| `converge` | Refuse `accepted` without verification evidence or waiver |

## Waivers

A waiver must state: which level, why it cannot run now, and the follow-up.
“Too slow” alone is not enough if a subset command exists.

## Verify gate (`verify.json`)

Every repo keeps a short contract at `.norm/memory/verify.json`:

```json
{ "commands": ["npm test"], "timeoutSec": 600 }
```

An accepted stamp only counts when those commands pass on the current commit.
`norm check` or `node .norm/hooks/verify-gate.mjs` runs them in the checkout and
stores the result in the Brief (`verify-gate.json`, keyed by commit and command
list); stop hooks only read it, because hosts kill slow hooks. `norm check`
never reads that file and always runs the commands again: the agent can write
it, so the stop hook's read is a nudge and `norm check` is the verdict.
Outside a git checkout there is no commit to key a result by: `norm check`
judges a fresh run, and stop hooks skip the gate. Uncommitted
changes outside `.norm/` must be committed first. A failure, a missing or
invalid contract, or no run on this commit keeps the job open. The commands
committed on the integration branch win, so a job branch cannot weaken them;
the job's own file counts only when the integration branch has none. Docs-only
repos use `{ "waiver": "docs-only" }`. `npx @fujiezee/norm update` does not
overwrite an existing `verify.json`.

## Security (SEC)

`node .norm/hooks/security-gate.mjs` must print clean before the accept
stamp. It reads only lines the job added (from the merge base with
`develop` / `main` / `master`, plus uncommitted and untracked files), so old
code never blocks. `norm check` and the stop hooks reopen a stamp with a
hit. A reviewed, trusted line carries a
`security-scan: allow <reason>` comment on it or the line above (semgrep in
this repo: `nosemgrep: <rule> -- <reason>`). The reason is required, and every
allowed line is listed for a human (`norm security`, `norm check`).
`"security": false` in `.norm/memory/verify.json` turns the gate off only when
committed on the integration branch; a job branch cannot waive its own gate.

Accepted risk: the verify gate and `norm handoff --run` run commands from the
repo's own `.norm/memory/verify.json` / `.norm/handoff.json` through a shell.
That is the same trust as npm scripts: whoever can edit the repo can run code.

Accepted risk: the agent runs as the same OS user, so any file it can write
(`verify-gate.json`, `review.md`, `delivery.json`) can be forged; signing
would not help, because it can read the key. What it cannot fake: `norm check`
re-running the verify commands, CI on a pushed branch (PR mode), and a human
reading `review.md`.

Dependency audit (`npm audit --audit-level=high`) joins SEC when the package
gains its first dependency; today it has none and no lockfile.

## Security findings (`findings.json`)

A Brief that fixes findings from a pentest, a scanner or a person lists them in
`findings.json` (format: header of `.norm/hooks/findings-gate.mjs`). The
accepted stamp then only counts when each finding's test passes on the job's
commit and fails on the code before the job. The gate runs both in temporary
checkouts; `norm check` always runs them again, stop hooks read the stored
result. Installed packages (`node_modules`, `.venv`, `venv`, `vendor` at the
repo root) are linked in; a test that needs other uncommitted files or a build
step must create them in its own command. Outside a git checkout there is no
earlier code, so the gate is skipped.

What it cannot judge: why the test failed before the fix, and whether a finding
was left out. The review checks both, and `norm check` lists every dismissed
finding for a human.

## Adopter profiles

Thick product examples (e.g. `examples/dianwu-flow/testing.md`) may add L5+
layers (Playwright CI, live LLM, expert review). Those extend this contract;
they do not replace it.
