#!/usr/bin/env node
/**
 * Findings gate. When the Brief has findings.json (security findings from a
 * pentest or a person), an accepted stamp only counts when every finding has a
 * test that passes on the job's commit and fails on the code before the job.
 * Shared by `norm check` / stop hooks via review-gate.mjs jobGate.
 *
 *   node .norm/hooks/findings-gate.mjs   # prove the active job's findings
 *
 * { "findings": [
 *   { "id": "F-001", "title": "...", "severity": "high",
 *     "tests": ["test/download.test.mjs"],
 *     "command": ["node", "--test", "test/download.test.mjs"] },
 *   { "id": "F-002", "title": "...", "severity": "low",
 *     "dismissed": "why it is not a real problem" } ] }
 *
 * Both runs use a temporary checkout, so the pass also shows that the test can
 * run there. The gate cannot tell why a test failed before the fix; the review
 * reads that. Stop hooks only read the stored result, as in verify-gate.mjs.
 *
 * No dependencies: this file is copied into product repos by `norm init`.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { INTEGRATION_BRANCHES, baseRef } from "./security-gate.mjs";
import { activeFeatureDir, cleanHead } from "./verify-gate.mjs";

export const FINDINGS_FILE = "findings.json";
const RESULT_FILE = "findings-gate.json";
const TIMEOUT_MS = 300_000;
const TAIL_CHARS = 1000;
// Installed packages are not in git; the temporary checkouts borrow them.
const DEPENDENCY_DIRS = ["node_modules", ".venv", "venv", "vendor"];

function git(repoRoot, args) {
  return spawnSync("git", ["-C", repoRoot, "-c", "core.hooksPath=/dev/null", ...args], { encoding: "utf8" });
}

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isTextList = (v) => Array.isArray(v) && v.length > 0 && v.every(isText);
const isRepoFile = (p) => {
  const clean = path.posix.normalize(p);
  return !path.isAbsolute(p) && !/^(?:\.\.|\.git|\.norm)(?:\/|$)/.test(clean) && clean !== "." && !/^[:-]/.test(p);
};

/** @returns {{ findings: object[], error?: string }} */
export function parseFindings(text) {
  let list;
  try {
    list = JSON.parse(text)?.findings;
  } catch {
    return { findings: [], error: "not valid JSON" };
  }
  if (!Array.isArray(list) || !list.length) return { findings: [], error: 'needs a non-empty "findings" list' };
  const ids = new Set();
  const commands = new Set();
  for (const f of list) {
    if (!isText(f?.id) || !isText(f.title)) return { findings: [], error: "every finding needs an id and a title" };
    if (ids.has(f.id)) return { findings: [], error: `${f.id} is listed twice` };
    ids.add(f.id);
    if (f.dismissed !== undefined) {
      if (!isText(f.dismissed)) return { findings: [], error: `${f.id}: dismissed needs a reason` };
      continue;
    }
    if (!isTextList(f.tests) || !f.tests.every(isRepoFile)) {
      return { findings: [], error: `${f.id} has no test ("tests": repo-relative files outside .norm)` };
    }
    if (!isTextList(f.command)) return { findings: [], error: `${f.id} has no test command ("command": an argument list)` };
    // One command for two findings: the first one's failure would hide that the second has no test.
    const command = JSON.stringify(f.command);
    if (commands.has(command)) return { findings: [], error: `${f.id} shares its command with another finding` };
    commands.add(command);
  }
  return { findings: list };
}

/**
 * Run every command in a temporary checkout of `ref`, with the test files as
 * they are in `head`.
 * @returns {{ error?: string, runs: Map<string, { exitCode: number|null, tail: string }> }} exitCode null = could not run or timed out
 */
function runAt(repoRoot, ref, head, findings) {
  const runs = new Map();
  const parent = fs.mkdtempSync(path.join(tmpdir(), "norm-findings-"));
  const dir = path.join(parent, "checkout");
  const links = [];
  try {
    const added = git(repoRoot, ["worktree", "add", "--detach", "--quiet", dir, ref]);
    if (added.status !== 0) return { runs, error: added.stderr.trim() };
    const tests = [...new Set(findings.flatMap((f) => f.tests))];
    const copied = git(dir, ["checkout", head, "--", ...tests]);
    if (copied.status !== 0) return { runs, error: copied.stderr.trim() };
    for (const name of DEPENDENCY_DIRS) {
      const from = path.join(repoRoot, name);
      const to = path.join(dir, name);
      if (!fs.existsSync(from) || fs.existsSync(to)) continue;
      fs.symlinkSync(from, to, "junction");
      links.push(to);
    }
    for (const f of findings) {
      const r = spawnSync(f.command[0], f.command.slice(1), {
        cwd: dir,
        encoding: "utf8",
        timeout: TIMEOUT_MS,
        maxBuffer: 16 * 1024 * 1024,
      });
      const tail = `${r.stdout || ""}\n${r.stderr || ""}\n${r.error?.message || ""}`.trim().slice(-TAIL_CHARS);
      runs.set(f.id, { exitCode: r.error ? null : r.status, tail });
    }
    return { runs };
  } finally {
    // Links first, so removing the checkout can never reach the real packages.
    for (const link of links) fs.rmSync(link, { force: true });
    git(repoRoot, ["worktree", "remove", "--force", dir]);
    fs.rmSync(parent, { recursive: true, force: true });
    git(repoRoot, ["worktree", "prune"]);
  }
}

function prove(repoRoot, head, findings) {
  const after = runAt(repoRoot, head, head, findings);
  if (after.error) return { result: "fail", reason: `cannot check out the job: ${after.error}` };
  for (const f of findings) {
    const r = after.runs.get(f.id);
    if (r.exitCode !== 0) {
      return { result: "fail", reason: `${f.id}: its test does not pass in a clean checkout of the fix`, tail: r.tail };
    }
  }
  const before = runAt(repoRoot, baseRef(repoRoot), head, findings);
  if (before.error) return { result: "fail", reason: `cannot check out the code before the job: ${before.error}` };
  for (const f of findings) {
    const r = before.runs.get(f.id);
    if (r.exitCode === 0) {
      return { result: "fail", reason: `${f.id}: its test also passes before the fix, so it does not show the problem` };
    }
    if (r.exitCode === null) {
      return { result: "fail", reason: `${f.id}: its test could not finish before the fix`, tail: r.tail };
    }
  }
  return { result: "pass", before: Object.fromEntries([...before.runs].map(([id, r]) => [id, r.tail])) };
}

/**
 * none = no findings.json; skip = not a git checkout, so there is no "before";
 * merged = off the job's branch (as verify-gate); pending = not run on this commit yet.
 * @returns {{ result: "none"|"skip"|"merged"|"invalid"|"dirty"|"pending"|"pass"|"fail", reason?: string, tail?: string, before?: Record<string, string>, dismissed: object[] }}
 */
export function findingsStatus(featureDir, repoRoot, { run = false, branch = "" } = {}) {
  const source = path.join(featureDir, FINDINGS_FILE);
  if (!fs.existsSync(source)) return { result: "none", dismissed: [] };
  const text = fs.readFileSync(source, "utf8");
  const { findings, error } = parseFindings(text);
  const dismissed = findings.filter((f) => f.dismissed);
  if (error) return { result: "invalid", reason: `${FINDINGS_FILE}: ${error}`, dismissed };
  const current = git(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  if (current.status !== 0) return { result: "skip", dismissed };
  const name = current.stdout.trim();
  if (branch ? name !== branch : INTEGRATION_BRANCHES.includes(name)) return { result: "merged", dismissed };
  const open = findings.filter((f) => !f.dismissed);
  if (!open.length) return { result: "pass", dismissed };
  const head = cleanHead(repoRoot);
  if (!head) return { result: "dirty", reason: "uncommitted changes (commit, then prove the findings)", dismissed };
  const key = `${head}\n${text}`;
  const file = path.join(featureDir, RESULT_FILE);
  if (!run) {
    let stored = null;
    try {
      stored = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      // not run yet
    }
    if (stored?.key !== key) return { result: "pending", reason: "findings not proven on this commit", dismissed };
    return { result: stored.result === "pass" ? "pass" : "fail", reason: stored.reason, tail: stored.tail, dismissed };
  }
  const out = prove(repoRoot, head, open);
  try {
    fs.writeFileSync(file, `${JSON.stringify({ key, ...out }, null, 2)}\n`);
  } catch {
    // result only
  }
  return { ...out, dismissed };
}

export function findingsPasses(status) {
  return ["none", "skip", "merged", "pass"].includes(status.result);
}

/** One line per dismissed finding, for a human to confirm. */
export function dismissedLines(status) {
  return status.dismissed.map((f) => `dismissed finding (human check): ${f.id} ${f.title} — ${f.dismissed}`);
}

export function findingsInstructions(status) {
  return [
    `Norm findings gate: delivery.json says accepted, but ${status.reason}.`,
    ...(status.tail ? [`Output tail:\n${status.tail}`] : []),
    'Set delivery.json status to "open". Every finding needs a test that fails on the code before the fix because of the problem, and passes after it.',
    "Commit, then run `node .norm/hooks/findings-gate.mjs` (or `norm check`); it runs both and stores the result for this commit.",
    'Only a finding that is not a real problem may carry "dismissed": "<reason>" instead; each one is listed for a human, so name it in the handoff.',
  ].join("\n");
}

// realpath: a symlinked or space-containing path must still run.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repoRoot = process.cwd();
  const { featureDir, branch } = activeFeatureDir(repoRoot);
  if (!featureDir) {
    console.log("findings: no active job (.norm/active-job.json)");
    process.exitCode = 1;
  } else {
    const status = findingsStatus(featureDir, repoRoot, { run: true, branch });
    for (const line of dismissedLines(status)) console.log(line);
    // Shown so the reviewer can see why each test failed before the fix.
    for (const [id, tail] of Object.entries(status.before || {})) console.log(`${id} before the fix:\n${tail}\n`);
    console.log(findingsPasses(status) ? `findings: ${status.result}` : findingsInstructions(status));
    process.exitCode = findingsPasses(status) ? 0 : 1;
  }
}
