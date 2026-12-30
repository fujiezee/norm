Round: 1
Commit: 467e2cd2dc4cc2ad4f5dea5f9e8855aeca06dbce

What this change does: The security gate stops reporting unchanged copies of itself from earlier releases, which older worktrees still hold after an update. Its rule list no longer matches itself, and the two contents already released are recognized by SHA-256. Load assumed: one scan per stop, some 30 worktrees.

Looks good. Ship.

Checked: Brief acceptance 1 (test with the released 0.27.17 file, seen failing before the fix; 0.27.18 checked by hand; both hashes match the files at the release tags), 2 (repo scan is clean with no self exception), 3 (labels print the same; existing tests assert them), 4 (`npm test` 52 / 52, scan clean). Attack from the Brief: a secret and a shell call appended to the current or the old copy are caught; the skip needs the exact bytes, not a name. The replaced test kept its secret case and gained more. The rewritten exec pattern gives the same results on the ten probe lines from job 330. The 0.27.17 and 0.27.18 gates also accept the new file. On the project that showed the problem the false hits are gone and the real ones remain.

Not checked: Windows line endings: a copy checked out with CRLF has another hash and would still be reported once.

Verdict: Ship.
