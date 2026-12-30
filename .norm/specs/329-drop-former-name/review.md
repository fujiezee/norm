Round: 2
Commit: 2a1a6868972dd168513782094359eb2b7804bb26

Reviewed by the agent that wrote the change.

What this change does: It removes the former product name from everything Norm
ships: README, CHANGELOG, ADRs, one skill, extension metadata and CLI messages.
Only comments and two messages changed in program files. A new test fails when
the name comes back.

Round 1 found that the replacement had written `npx norm` and `norm@latest` in
the CHANGELOG. Those point at another person's npm package. They now name
`@fujiezee/norm`. One entry that no longer made sense was shortened.

All three acceptance items are met. Migration strings in
`bin/legacy-names.mjs` are unchanged and its tests pass.

For the human to see: old CHANGELOG entries now show current command names, so
they no longer match what those old versions accepted. This follows the request.

Verdict: Ship.
