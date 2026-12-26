# E2E test plan (template)

Each adopting project should maintain its own E2E scenario catalog. This file is
a **template** for that catalog — not a product suite.

When a change is user-visible or protocol-visible, add or update a scenario
before or alongside the change, **and** run the risk-required verification from
[`.norm/memory/testing.md`](../../.norm/memory/testing.md) (see
[R3](workflow.md#r3--verification--e2e-coverage)).
The catalog is not a substitute for executing checks.

## Scenario template

```text
ID:          E2E-NNN
Title:       Short name
Preconditions:
Steps:
Expected:
Specs:       Links to specs / Norm feature dirs
Status:      planned | automated | manual
```

## Catalog

This repository’s own product surface (CLI + docs). Adopters replace or extend
the table for their app.

| ID | Title | Status |
|---|---|---|
| E2E-001 | After `norm init`, banner says talk to agent — no slash ops | manual |
| E2E-223 | `norm init` installs the method skeleton and an empty `.norm/specs/`; the package file list omits Norm Brief history and `active-job.json` | `npm test` |
| E2E-224 | Accepted job with failing or unrun `verify.json` commands on the current commit stays unaccepted in `norm check` and is blocked by the stop hook; `norm check` runs them and passes once green; a job branch cannot weaken develop's commands | `npm test` |
| E2E-225 | Security gate: risky lines the job added block `accepted`; `security-scan: allow <reason>` keeps a line and lists it; only a develop commit turns the gate off | `npm test` |
| E2E-226 | `norm live` explains the web desk was removed and exits 1 | manual |
| E2E-227 | `norm check --workplace` notes a front-end repo without the `ui-ux-pro-max` skill (project or global) and keeps the exit code; no note for a non-UI repo | `npm test` |
| E2E-002 | README: install once, then plain-language asks | manual |
| E2E-003 | Always-on rule requires autonomous job loop without user slash | manual |
| E2E-004 | Default `coach`: unfinished job — agent must not claim done | manual |
| E2E-005 | Converge stamps `accepted`; agent reports ready for review | manual |
| E2E-025 | Deploy-needed jobs use `gh` + Actions (not third-party host CLIs by default) | manual |
| E2E-026 | English docs contain no CJK; Chinese docs may include English | manual |
| E2E-030 | CLI notifies when npm has newer `@fujiezee/norm`; `npm i -g @fujiezee/norm@latest` / `norm self-update` upgrades global CLI | manual / curl |
| E2E-129 | Public intro site at `site/` on GitHub Pages (brand, pitch, gates, install) | open Pages URL + manual |
| E2E-130 | Intro Pages hero is large-scale (brand-first, cinematic atmosphere) | open Pages URL + manual |
| E2E-131 | Intro Pages layout: shared wrap, readable steps, no clipped hero | open Pages URL + manual |
| E2E-222 | Empty acceptance decomposes from goal sentences; checklists do not pad filler atomic-step tasks | `npm test` |

| E2E-163 | Task breakdown: acceptance splits into one atomic checkbox per line, semicolon, or sentence; progress monitorable via `- [ ]`/`- [x]` | `npm test` |
| E2E-007 | Request worktrees use `.worktree/<id>`; `.worktree/` gitignored | manual |
| E2E-008 | Docs require main+develop+feat+fix and typed go-live flows | manual |
| E2E-009 | After merge, handoff restarts services on develop (`norm handoff`) | manual |
| E2E-010 | `npx @fujiezee/norm update` refreshes an existing install | manual |
| E2E-011 | Installed docs (`NORM.md`, `docs/agent/`) document `update` | manual |
| E2E-012 | `README.zh-CN.md` covers install, update, branch model | manual |
| E2E-013 | Worktree id ≠ Brief `<nnn-slug>`; path is `.worktree/feat-…/.norm/specs/…` | manual |
| E2E-014 | Init installs Cursor + Claude hosts (`CLAUDE.md`, `.claude/skills`, including `ponytail` and `ponytail-review`) | manual |
| E2E-015 | Init installs Codex skills under `.agents/skills/` | manual |
| E2E-016 | Init installs Copilot/Windsurf/Cline/Continue/Gemini/Aider adapters | manual |
| E2E-017 | `.norm/memory/testing.md` defines levels + risk table + DoD | manual |
| E2E-018 | AGENTS requires risk-based verification (no blanket E2E ban) | manual |
| E2E-019 | `norm-tasks` defaults to verification tasks; converge needs evidence | manual |
| E2E-020 | Accept may stamp `delivery.json.verification` | manual |

## Traceability

| Scenario | Spec / feature | Notes |
|---|---|---|
| E2E-001 | init banner | No human phase ops |
| E2E-002 | README | Ask, don’t operate |
| E2E-003 | `norm.mdc` | Autonomous |
| E2E-004 | policy coach | Handoff etiquette |
| E2E-005 | `delivery.json` | Accept stamp |
| E2E-006 | `norm-do` | Internal playbook |
| E2E-007 | `.worktree/` + `.gitignore` | Mandatory isolation |
| E2E-008 | `branching-and-release.md` | Branch + release matrix |
| E2E-009 | `.norm/handoff.json` / `norm handoff` | Service handoff |
| E2E-010 | `norm update` | One-line refresh |
| E2E-011 | NORM + agent docs | Update path in installed guides |
| E2E-012 | `README.zh-CN.md` | Chinese guide |
| E2E-013 | AGENTS / branching naming | Avoid double `<nnn-slug>` |
| E2E-014 | Claude + Cursor install | Dual host |
| E2E-015 | Codex `.agents/skills` | Triple host |
| E2E-016 | Extra host adapters | Copilot+Windsurf+Cline+… |
| E2E-017 | `testing.md` | Verification contract |
| E2E-018 | AGENTS §3 / workflow R3 | Risk-based run |
| E2E-019 | `norm-tasks` / `norm-converge` | Default verify |
| E2E-020 | `delivery.json` | Verification evidence |
| E2E-025 | `023-gh-deploy-docs-lang` | `gh` + Actions deploy |
| E2E-026 | `023-gh-deploy-docs-lang` | EN docs language purity |
| E2E-030 | `029-self-update` | CLI update check + `self-update` |
| E2E-163 | `203-atomic-monitorable-tasks` | atomic verifiable tasks; checkbox progress |
| E2E-222 | `292-atomic-clause-split` | sentence split and goal fallback |
| E2E-223 | `296-init-omit-progress` | init method skeleton; empty specs; package omits Brief history |

