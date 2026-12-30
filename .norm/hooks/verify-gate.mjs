#!/usr/bin/env node
/**
 * Verify gate. An accepted stamp only counts when the commands in
 * `.norm/memory/verify.json` passed on the current commit. Shared by
 * `norm check` / stop hooks via review-gate.mjs jobGate.
 *
 *   node .norm/hooks/verify-gate.mjs   # run the commands for the active job
 *
 * Stop hooks never run commands (hosts kill slow hooks); they read the result
 * this CLI or `norm check` stored in the Brief as verify-gate.json, keyed by
 * commit and command list. `norm check` and this CLI always run the commands
 * and never read that file: the agent can write it, so only a fresh run is a
 * verdict.
 *
 * The command list committed on the integration branch wins, so a job cannot
 * weaken its own tests; the job's own verify.json counts only when that branch
 * has none yet.
 *
 * No dependencies: this file is copied into product repos by `norm init`.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { INTEGRATION_BRANCHES, baseRef } from "./security-gate.mjs";

export const VERIFY_REL = ".norm/memory/verify.json";
export const DOCS_WAIVER = "docs-only";
const RESULT_FILE = "verify-gate.json";
const MAX_COMMANDS = 8;
const MAX_COMMAND_LEN = 240;
const DEFAULT_TIMEOUT_SEC = 600;
const MAX_TIMEOUT_SEC = 1800;
const TAIL_CHARS = 2000;

function git(repoRoot, args) {
  return spawnSync("git", ["-C", repoRoot, ...args], { encoding: "utf8" });
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** @returns {{kind: "commands", commands: string[], timeoutSec: number} | {kind: "waiver"} | {kind: "missing"|"invalid"}} */
export function parseVerifyContract(value) {
  if (value === null) return { kind: "missing" };
  if (typeof value !== "object" || Array.isArray(value)) return { kind: "invalid" };
  const commands = Array.isArray(value.commands)
    ? value.commands.map((c) => String(c ?? "").trim()).filter(Boolean)
    : [];
  if (
    commands.length > MAX_COMMANDS ||
    commands.some((c) => c.length > MAX_COMMAND_LEN || /[\r\n]/.test(c))
  ) {
    return { kind: "invalid" };
  }
  if (commands.length) {
    const n = Number(value.timeoutSec);
    const timeoutSec = Number.isFinite(n) && n > 0 ? Math.min(MAX_TIMEOUT_SEC, Math.floor(n)) : DEFAULT_TIMEOUT_SEC;
    return { kind: "commands", commands, timeoutSec };
  }
  if (value.waiver === DOCS_WAIVER) return { kind: "waiver" };
  return { kind: value.waiver == null ? "missing" : "invalid" };
}

/** Integration branch commands win; the job's own file counts only when that branch has none. */
export function resolveVerifyContract(repoRoot) {
  const shown = git(repoRoot, ["show", `${baseRef(repoRoot)}:${VERIFY_REL}`]);
  let committed = null;
  try {
    committed = shown.status === 0 ? JSON.parse(shown.stdout) : null;
  } catch {
    // unreadable on the base: fall back to the job's file
  }
  const base = parseVerifyContract(committed);
  if (base.kind === "commands") return base;
  return parseVerifyContract(readJson(path.join(repoRoot, VERIFY_REL)));
}

/** HEAD sha, or "" when there are uncommitted changes outside .norm (the result would not match a commit). */
export function cleanHead(repoRoot) {
  const status = git(repoRoot, ["status", "--porcelain", "--", ".", ":(exclude).norm"]);
  if (status.status !== 0 || status.stdout.trim()) return "";
  return git(repoRoot, ["rev-parse", "HEAD"]).stdout.trim();
}

export function runVerifyCommands(repoRoot, commands, timeoutSec) {
  const results = [];
  for (const command of commands) {
    const r = spawnSync(command, {
      cwd: repoRoot,
      // security-scan: allow commands come from the repo's own verify.json (npm-scripts trust)
      shell: true,
      encoding: "utf8",
      timeout: timeoutSec * 1000,
      maxBuffer: 16 * 1024 * 1024,
    });
    const timedOut = r.error?.code === "ETIMEDOUT";
    const exitCode = timedOut ? 124 : (r.status ?? 1);
    const tail = `${r.stdout || ""}\n${r.stderr || ""}`.trim().slice(-TAIL_CHARS);
    results.push({ command, exitCode, tail, ...(timedOut ? { timedOut: true } : {}) });
    if (exitCode !== 0) break;
  }
  return results;
}

/**
 * @returns {{ result: "pass"|"waived"|"merged"|"skip"|"missing"|"invalid"|"dirty"|"pending"|"fail", failed?: {command: string, exitCode: number, tail: string} }}
 * pending = not run on this commit yet; with `run` the commands run now.
 * merged = reading only, off the job's branch: once merged, the base holds
 * other jobs' commits too, so there is no job commit to compare (as review-gate).
 */
export function verifyStatus(featureDir, repoRoot, { run = false, branch = "" } = {}) {
  const contract = resolveVerifyContract(repoRoot);
  if (contract.kind === "waiver") return { result: "waived" };
  if (contract.kind !== "commands") return { result: contract.kind };
  if (git(repoRoot, ["rev-parse", "--is-inside-work-tree"]).status !== 0) {
    // No commits to key a stored result by: the CLI judges a fresh run, hooks skip (as security-gate).
    if (!run) return { result: "skip" };
    const failed = runVerifyCommands(repoRoot, contract.commands, contract.timeoutSec).find((r) => r.exitCode !== 0);
    return failed ? { result: "fail", failed } : { result: "pass" };
  }
  if (!run) {
    const current = git(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout.trim();
    if (branch ? current !== branch : INTEGRATION_BRANCHES.includes(current)) return { result: "merged" };
  }
  const head = cleanHead(repoRoot);
  if (!head) return { result: "dirty" };
  const key = `${head}\n${contract.commands.join("\n")}`;
  const file = path.join(featureDir, RESULT_FILE);
  if (!run) {
    // Hooks only read: the agent can write this file, so it is a nudge, not the verdict.
    const stored = readJson(file);
    if (stored?.key !== key) return { result: "pending" };
    return stored.result === "pass" ? { result: "pass" } : { result: "fail", failed: stored.failed };
  }
  // run (norm check, the CLI): never trust the stored result; it may be forged.
  const results = runVerifyCommands(repoRoot, contract.commands, contract.timeoutSec);
  const failed = results.find((r) => r.exitCode !== 0);
  const out = { key, result: failed ? "fail" : "pass", ranAt: new Date().toISOString(), ...(failed ? { failed } : {}) };
  try {
    fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
  } catch {
    // result only
  }
  return failed ? { result: "fail", failed } : { result: "pass" };
}

export function verifyPasses(status) {
  return ["pass", "waived", "merged", "skip"].includes(status.result);
}

export function verifyReason(status) {
  switch (status.result) {
    case "missing":
      return `no ${VERIFY_REL}`;
    case "invalid":
      return `${VERIFY_REL} is invalid`;
    case "dirty":
      return "uncommitted changes (commit, then verify)";
    case "pending":
      return "verify commands not run on this commit";
    case "fail":
      return `verify failed: ${status.failed?.command} exited ${status.failed?.exitCode}`;
    default:
      return "";
  }
}

export function verifyInstructions(status) {
  const lines = [`Norm verify gate: delivery.json says accepted, but ${verifyReason(status)}.`];
  if (status.result === "missing" || status.result === "invalid") {
    lines.push(
      `Write ${VERIFY_REL} as { "commands": ["<real test command>"] } (e.g. npm test).`,
      `Only a docs-only job with nothing to run may use { "waiver": "docs-only" }.`,
    );
  } else if (status.result === "fail") {
    lines.push(`Output tail:\n${status.failed?.tail || "(none)"}`, "Fix the code until the command exits 0. Do not weaken the commands.");
  }
  lines.push(
    "Set delivery.json status to \"open\" until it passes. Commit, then run `node .norm/hooks/verify-gate.mjs` (or `norm check`); it stores the result for this commit.",
    `The commands committed on the integration branch are the ones that count; ask the human to change them there if they are wrong for this repo.`,
  );
  return lines.join("\n");
}

export function activeFeatureDir(repoRoot) {
  const active = readJson(path.join(repoRoot, ".norm", "active-job.json"));
  return {
    featureDir: active?.feature ? path.join(repoRoot, ".norm", "specs", String(active.feature)) : "",
    branch: String(active?.branch || ""),
  };
}

// realpath: a symlinked or space-containing path must still run.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repoRoot = process.cwd();
  const { featureDir } = activeFeatureDir(repoRoot);
  if (!featureDir) {
    console.log("verify: no active job (.norm/active-job.json)");
    process.exitCode = 1;
  } else {
    const status = verifyStatus(featureDir, repoRoot, { run: true });
    console.log(verifyPasses(status) ? `verify: ${status.result}` : verifyInstructions(status));
    process.exitCode = verifyPasses(status) ? 0 : 1;
  }
}
