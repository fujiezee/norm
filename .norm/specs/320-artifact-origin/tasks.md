# Tasks: 320-artifact-origin

- [x] T1 Deliverable listener on a free loopback port; only artifact/result GET
- [x] T2 :8787 redirects artifact/result GET/HEAD to the deliverable port
- [x] T3 Desk API rejects Origin on the deliverable port
- [x] T4 L3 smoke: redirect, 404 for other routes, 403 for deliverable-origin API call
- [x] T5 Real-browser check: module script + own fetch load; POST to desk API blocked
- [x] T6 Docs: testing.md, live-desk doc, CHANGELOG
- [x] T7 Review Ship, stamp, merge to `develop`
