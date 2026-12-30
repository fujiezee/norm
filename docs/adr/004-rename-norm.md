# ADR 004: Name the product Norm

## Status

Accepted

## Context

The product is an AI development standard. The former name did not say that, and
its `-spec` suffix contradicted the pitch that users never operate Spec phases.
The npm name `norm` is taken.

## Decision

1. Brand **Norm**; npm package `@fujiezee/norm` (npm refused `ainorm` as too close to `unorm`); CLI `norm`.
2. Installed layout: `.norm/`, `NORM.md`, `norm-*` skills, `norm.md` /
   `norm.mdc` rules, `NORM_*` env vars, `~/.norm` home.
3. Compatibility (`bin/legacy-names.mjs`):
   - No bin aliases for the former names: they would clash with a global install of the former package (`EEXIST`). That deprecated package tells users to remove it first.
   - Former env var names fill unset `NORM_*` names.
   - The first CLI run moves the former home folder to `~/.norm` when `~/.norm` is absent.
   - `norm init` / `update` move a repo's state folder, guide, init marker,
     and hook commands to the new names and remove the old adapters.
4. The GitHub repository moves to `fujiezee/norm`
   (GitHub redirects old repo links). The intro site moves to
   `https://fujiezee.github.io/norm/`; the old Pages URL does not redirect.

## Consequences

- Existing installs upgrade with one `npx @fujiezee/norm update`.
- Desk UI preferences kept in browser storage under old key names reset once.
- Past Briefs keep the old names. Everything shipped to users, past CHANGELOG
  entries included, uses the current ones; only the migration code in
  `bin/legacy-names.mjs` still has to match the former names.
