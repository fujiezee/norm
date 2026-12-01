# Tasks: 320-artifact-origin

- [ ] T1 Deliverable listener on a free loopback port; only artifact/result GET
- [ ] T2 :8787 redirects artifact/result GET/HEAD to the deliverable port
- [ ] T3 Desk API rejects Origin on the deliverable port
- [ ] T4 L3 smoke: redirect, 404 for other routes, 403 for deliverable-origin API call
- [ ] T5 Real-browser check: module script + own fetch load; POST to desk API blocked
- [ ] T6 Docs: testing.md, live-desk doc, CHANGELOG
- [ ] T7 Review Ship, stamp, merge to `develop`
