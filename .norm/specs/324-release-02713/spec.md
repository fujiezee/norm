# Feature Specification: Release 0.27.13

## Goal

Ship 0.27.13 (user ask, 2026-12-02: "发布"): security gate, verify gate,
removal of the Norm FDE web desk.

## Acceptance

1. `package.json` is `0.27.13`; CHANGELOG has a `0.27.13` section and an
   empty Unreleased section.
2. `develop` is pushed and promoted to `main`; tag `v0.27.13` is on `main`;
   the GitHub Release is published.
3. npm `@fujiezee/norm` latest is `0.27.13`.
4. CI on `main` is green.
