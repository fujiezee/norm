Round: 1
Commit: 34dae9be18e73ed6cfb9bb7c60269ece82b0d882

What this change does: Deliverable pages (`/api/artifact/*`, `/api/result/*`) now come from a second loopback port the OS picks when the Norm FDE desk starts. The desk answers those paths with a 302 to that port, and refuses any `/api/*` call whose `Origin` is that port, so scripts inside an agent-built page cannot change desk settings or dispatch work. Load assumed: one developer running the desk locally.

Looks good. Ship.

Checked: the deliverable listener serves only GET/HEAD on the two routes (everything else 404) and keeps the loopback `Host` / `Origin` check; the desk order is loopback check, then deliverable-origin block, then redirect, so a rebinding request is refused before it is redirected; a form POST from a deliverable carries its `Origin` and gets 403; `<img>`-style GETs carry no `Origin` and still reach desk GET routes, but every GET route is read-only or the same state sync the desk's own polling runs, and a cross-origin page cannot read the replies; all link builders (`live-preview.mjs`, result URLs, chat Markdown, `toDeskExternalHref`, open-external) produce :8787 paths, which the redirect covers, so none needed changes; the 503 while the second port is not bound yet. L3 smoke covers redirect, page fetch through the redirect, 404 for `/api/config` on the deliverable port, rebinding `Host` 403, and deliverable-origin 403; it fails with the change removed. Real Chrome: a module script, its import and a fetch of the page's own JSON load through the :8787 link; the page's POST to the desk API is refused. `npm test` 314 / 314, `npm run security` clean.

Verdict: Ship.

Not checked: Cursor IDE Browser (its proxy follows the 302 to the loopback port; not run). Unchanged by design: all deliverables share one origin, so one job's page can read another job's deliverable files, as before; the deliverable port changes on each desk restart, so a deliverable tab left open across a restart must be reopened from its :8787 link.
