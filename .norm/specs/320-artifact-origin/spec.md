# Feature Specification: Deliverable pages on their own origin

## Goal

Deliverable HTML (agent-built pages, possibly with third-party scripts) can
no longer call the Norm FDE desk API (user ask, 2026-12-02: item 3 of 4).

## Scope

- On start the desk opens a second loopback listener on a free port that
  serves only `GET /api/artifact/*` and `/api/result/*`; everything else 404.
- On :8787 those two routes answer 302 to the same path on the deliverable
  port, so every existing link (chat, deliverables page, preview buttons)
  keeps working unchanged.
- Desk `/api/*` returns 403 for an `Origin` on the deliverable port.
- The deliverable listener applies the same loopback `Host` / `Origin` check.

Decided (2026-12-02): separate origin, the option recommended over a same-port
sandbox (breaks module scripts or leaks reads) and over skipping. Port is
OS-assigned to avoid clashes; :8787 stays the desk.

Out of scope: architecture HTML (`/api/architecture/*`, generated locally by
Archify) and the Norm-built deliverables summary page stay on the desk origin.

## Acceptance

1. `GET :8787/api/artifact/...` → 302 to the deliverable port, same path.
2. The deliverable port serves artifact/result routes and 404s `/api/config`.
3. A desk API call with `Origin` on the deliverable port → 403.
4. A real browser loads a deliverable page with a module script and a fetch
   of its own file through the 8787 link; its POST to the desk API fails.
5. `npm test`, `npm run test:live`, `npm run security` pass. Merged to
   `develop`, not pushed.
