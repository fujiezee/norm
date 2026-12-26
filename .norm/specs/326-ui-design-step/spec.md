# Feature Specification: UI design step with the ui-ux-pro-max skill

## Goal

Make UI design part of the job loop (user ask, 2026-12-26) using the
open-source `ui-ux-pro-max` skill (nextlevelbuilder/ui-ux-pro-max-skill, MIT).

Decisions (user, 2026-12-26):
- The skill is installed globally per machine, not bundled with Norm or
  copied into product repos (3.4 MB, updated almost daily).
- A new design system is shown to the human and persisted only after they
  confirm.

## Scope

- `norm-do`, for jobs that change how something looks, moves or is
  interacted with:
  - Understand: read `design-system/<slug>/MASTER.md` (page file overrides);
    new page or product without one: generate a proposal, show it, persist
    only after the human confirms; never `--force`. This wait applies even
    when acceptance is otherwise clear.
  - Work: follow the design system and the skill's stack guidance.
  - Accept: run the skill's pre-delivery checks and record a `UI checks:`
    section in `review.md`. Not an enforced gate (unmeasured LLM checklist).
  - Skill missing: say so once and go on without it.
- `norm check --workplace`: a repo with a front-end stack and no
  `ui-ux-pro-max` skill (project or global) gets a `note` line; it never
  counts as missing.
- Docs: README EN/ZH install steps, `testing.md` UI row, CHANGELOG.

Out of scope: bundling the skill, a hard UI gate, the skill's premium tier.

Done outside the repo (this machine): skill copied from commit
2f9be02dc029aad58f3d3acb3538c7e2c3ec7846 to `~/.claude/skills/ui-ux-pro-max`
(tests excluded; `INSTALLED.txt` records source), linked from
`~/.agents/skills` and `~/.copilot/skills`. Scripts read before install:
stdlib only, no subprocess or network; writes only under `--output-dir` /
temp for `--persist` / `--preview`, existing files skipped without `--force`.

## Acceptance

1. `norm-do` (all hosts, mirrored) carries the three UI steps and the
   confirm-before-persist rule.
2. `norm check --workplace` prints the note for a React repo without the
   skill, no note when the skill is in `~/.claude/skills` or the project, and
   no note for a non-UI repo; exit code unchanged.
3. README EN/ZH say how to install it; CHANGELOG Unreleased entry.
4. `npm test` passes; review Ship; merged to `develop`, not pushed.
