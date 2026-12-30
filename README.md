<p align="center">
  <img src="docs/assets/norm.svg" alt="Norm" width="150" />
</p>

# Norm

**Norm** turns AI coding agents into **digital employees** that deliver
**satisfactory work**: you speak in normal language; the employee turns that
into a checkable Brief (goal / boundary / acceptance), implements only that
scope, and only claims done when acceptance is met.

The product pitch is **norms → satisfactory delivery** — not teaching humans
to operate Spec phases, slash commands, or a professional delivery process.

You do **not** need to understand that process. After a one-time install, talk
in **Cursor** or **Claude Code** in plain language; the employee runs the
workflow.

## One-time install

```bash
npx @fujiezee/norm init --here
```

## Update

**Global CLI** (when `norm` is installed globally):

```bash
npm i -g @fujiezee/norm@latest   # works on any build (incl. older CLIs without self-update)
norm self-update            # same as above once CLI ≥ 0.13
```

The CLI also prints a one-line hint when a newer npm release exists
(cache ≤24h; disable with `NORM_NO_UPDATE_CHECK=1`).

**Product repo adapters** (after `init`):

```bash
npx @fujiezee/norm update
```

Then use **Cursor** or **Claude Code** — describe what you want in plain
language. You do not need to learn Spec phases or slash commands.

`init` / `update` also write optional adapters for other editors (see
[`ADOPT.md`](ADOPT.md)).

Chinese guide: [`README.zh-CN.md`](README.zh-CN.md)

## What you get

After install, these are the capabilities you actually use:

### In your editor: a digital employee that delivers

- **You talk; it runs the process.** No slash commands, no “you must run Spec phases.”
- **Clarify before coding.** It turns your ask into: what to build, what not to build, how we know it’s done.
- **Secure while coding.** Before writing code it lists how the change could be attacked, then builds each defense and its attack test together with the feature. The gates below are the second line, not the first.
- **Done means accepted.** It only claims finished when acceptance checks out — not when code merely exists.
- **Reviewed before done.** It codes the Ponytail way (smallest complete change) and runs a Ponytail review of its own diff before accept. If it skips that, `norm check` keeps the job open, and in Claude Code a stop hook sends it back.
- **Optional PR mode.** Turn on `.norm/memory/pr.json` and every job merges through a GitHub PR: CI failures go back to the employee, and the PR auto-merges when green.
- **Supported in Cursor and Claude Code.** Install once, then speak there — no professional Spec workflow required. (Optional adapters for other editors: [`ADOPT.md`](ADOPT.md).)

### Gates before “done”

A job stamped accepted only counts when these pass, in order. `norm check` /
`norm job` and the stop hooks that `norm init` merges into
`.claude/settings.json` and `.cursor/hooks.json` all hold the line, so the
gates work whenever Claude Code or Cursor runs the Norm rules.

1. **Security.** The lines the job added carry no committed secret or risky
   code (`node .norm/hooks/security-gate.mjs`; whole repo: `norm security
   --all`). A checked line may stay with `security-scan: allow <reason>`;
   every such line is listed for a human. Only a commit on the integration
   branch can turn the gate off.
2. **Tests.** The commands in `.norm/memory/verify.json` pass on the current
   commit. `norm check` or `node .norm/hooks/verify-gate.mjs` runs them and
   stores the result; stop hooks read it. `norm check` always runs them again
   and never trusts the stored result. The commands committed on the
   integration branch win, so a job cannot weaken them. Docs-only repos set
   `{ "waiver": "docs-only" }` explicitly.
3. **Security findings (only when a job has them).** Hand over a pentest or
   scanner report and the employee lists each finding in the Brief's
   `findings.json` with its own test. Norm runs that test on the code before
   the fix (it must fail) and after it (it must pass). A finding dismissed as
   not real needs a reason and is listed for a human.
4. **Code review.** Employees code the Ponytail way (smallest complete
   change). Before accept they run `ponytail-review` on the job diff and save
   `review.md` in the Brief. Only `Verdict: Ship.` for the current code
   passes; Must fix items go back as tasks, at most 2 rounds. `norm init`
   installs the Ponytail skills for Claude Code, Cursor and Codex. Norm adds
   checks to the review, below the upstream text: tests removed or weakened,
   placeholders, tests that cannot fail, acceptance edited to fit the work,
   new security allow-lines or `verify.json` changes are Must fix; every
   acceptance item of the Brief is checked; and an edge-case pass runs.
5. **PR mode (opt-in).** With `.norm/memory/pr.json` set to
   `{ "enabled": true, "base": "develop" }`, a job merges through a GitHub PR
   instead of a local merge: push → `gh pr create` → CI → failures and
   Request changes go back to the employee as tasks (at most 3 CI rounds) →
   auto-merge when green. A job counts as accepted only when its PR is
   merged. Needs `gh` logged in. Turning it on authorizes pushing the request
   branch and merging its PR.

Hosting a static site: [`docs/agent/deploy-github.md`](docs/agent/deploy-github.md)
(GitHub Pages via `gh` + Actions).

### Repo habits (for humans and employees)

- **Clear branches:** `main` for production, `develop` for day-to-day, short `feat`/`fix` branches merge back to `develop`.
- **Isolated changes:** each request uses its own worktree; after merge, clean up and hand local services back to the primary checkout.

The sections below are **how to run it**; this section is **what it can do**.

## What the employee does (by itself)

1. Turns your ask into a Brief with **checkable acceptance**  
2. Implements within that Brief  
3. Verifies against acceptance (and project testing rules)  
4. Runs a Ponytail review of its diff; fixes Must fix items (at most 2 rounds)  
5. In PR mode: opens a PR, fixes CI failures (at most 3 rounds), auto-merges when green  
6. Stamps accept only when the result should satisfy you — one handoff line  

Step skills and CLI checks exist for agents and power users — not as the
everyday human UI.

Worktree id ≠ Brief folder name — use `.worktree/feat-<name>/`, Brief under `.norm/specs/<nnn-slug>/` inside that worktree.

## Branches (mandatory)

| Branch | Role |
|---|---|
| `main` | Production / online |
| `develop` | Day-to-day integration |
| `feat/<name>` | Features → `develop` |
| `fix/<name>` | Fixes → `develop` (hotfix via `main`) |

Go-live and flows by issue type:
[`docs/agent/branching-and-release.md`](docs/agent/branching-and-release.md).

**After merge:** `norm handoff [--run]` restarts local services on `develop`
(configure commands in `.norm/handoff.json`).

## Optional

### UI design

For jobs that change how something looks or is used, the employee uses the
open-source [`ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
skill when it is installed:

- It reads `design-system/<slug>/MASTER.md`. For a new page or product
  without one, it shows you a proposed design system first and saves it only
  after you confirm.
- Before review it runs the skill's checks (accessibility, touch and
  interaction, performance) and lists them in `review.md`. This is not a gate.

Install it once per machine (needs Python 3); Norm does not bundle it:

```text
/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
/plugin install ui-ux-pro-max@ui-ux-pro-max-skill
```

Or copy its `.claude/skills/ui-ux-pro-max` folder to `~/.claude/skills/`
(link it into `~/.agents/skills/` for Codex). `norm check --workplace` notes
a front-end repo where it is missing.

### Method only

```bash
npx @fujiezee/norm init --here --method
```

Details: [`ADOPT.md`](ADOPT.md) · Method: [`NORM.md`](NORM.md) · Ops: [`AGENTS.md`](AGENTS.md)

When agent ops and method conflict, **agent ops win**.
