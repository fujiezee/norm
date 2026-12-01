import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  parseReview,
  reviewPasses,
  reviewStatus,
} from "../.norm/hooks/review-gate.mjs";
import { reviewInstructions } from "../.norm/hooks/review-gate.mjs";
import { verifyStatus } from "../.norm/hooks/verify-gate.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "bin", "norm.mjs");
const HOOK = path.join(ROOT, ".norm", "hooks", "review-gate.mjs");
const JOB = "001-demo";

function git(dir, ...args) {
  const r = spawnSync(
    "git",
    ["-C", dir, "-c", "user.email=t@example.com", "-c", "user.name=t", ...args],
    { encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

/** Git repo with one accepted job; returns { dir, feature, head }. */
function acceptedRepo() {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-review-"));
  const feature = path.join(dir, ".norm", "specs", JOB);
  fs.mkdirSync(feature, { recursive: true });
  fs.writeFileSync(path.join(feature, "spec.md"), "# Demo\n");
  fs.writeFileSync(path.join(feature, "tasks.md"), "- [x] T001 done\n");
  fs.writeFileSync(path.join(feature, "delivery.json"), '{"status":"accepted"}\n');
  fs.writeFileSync(path.join(dir, ".norm", "active-job.json"), `{"feature":"${JOB}"}\n`);
  fs.writeFileSync(path.join(dir, "app.js"), "export const a = 1;\n");
  fs.mkdirSync(path.join(dir, ".norm", "memory"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), '{"commands":["true"]}\n');
  git(dir, "init", "-q", "-b", "develop");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  git(dir, "switch", "-qc", "feat/demo");
  verifyStatus(feature, dir, { run: true });
  return { dir, feature, head: git(dir, "rev-parse", "HEAD") };
}

function writeReview(feature, body) {
  fs.writeFileSync(path.join(feature, "review.md"), body);
}

function runHook(host, dir, input = {}) {
  return spawnSync(process.execPath, [HOOK, host], {
    input: JSON.stringify(input),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: host === "claude" ? dir : "" },
    cwd: dir,
  });
}

test("parseReview reads verdict, round and commit", () => {
  assert.deepEqual(
    parseReview("Round: 2\nCommit: abc1234\n...\nVerdict: fix 1 and 3 first."),
    { ship: false, verdict: "fix 1 and 3 first.", round: 2, commit: "abc1234" },
  );
  assert.equal(parseReview("**Verdict:** Ship.").ship, true);
  assert.equal(parseReview("What this change does: x\n\nLooks good. Ship.").ship, true);
  assert.equal(parseReview("no verdict here").ship, false);
});

test("reviewStatus: missing, fix, stuck, pass, stale, waived", () => {
  const { dir, feature, head } = acceptedRepo();
  try {
    assert.equal(reviewStatus(feature, dir).result, "missing");
    writeReview(feature, `Round: 1\nCommit: ${head}\nVerdict: fix 1 first.\n`);
    assert.equal(reviewStatus(feature, dir).result, "fix");
    writeReview(feature, `Round: 2\nCommit: ${head}\nVerdict: fix 1 first.\n`);
    assert.equal(reviewStatus(feature, dir).result, "stuck");
    writeReview(feature, `Round: 2\nCommit: ${head}\nVerdict: Ship.\n`);
    assert.equal(reviewStatus(feature, dir).result, "pass");
    // Brief edits do not make the review stale; code edits do.
    fs.writeFileSync(path.join(feature, "tasks.md"), "- [x] T001 done\n- [x] T002\n");
    assert.equal(reviewStatus(feature, dir).result, "pass");
    fs.writeFileSync(path.join(dir, "app.js"), "export const a = 2;\n");
    assert.equal(reviewStatus(feature, dir).result, "stale");
    fs.writeFileSync(path.join(dir, "app.js"), "export const a = 1;\n");
    fs.writeFileSync(path.join(dir, "new.js"), "x\n");
    assert.equal(reviewStatus(feature, dir).result, "stale");
    fs.rmSync(path.join(dir, "new.js"));
    writeReview(feature, "Verdict: Ship.\n");
    assert.equal(reviewStatus(feature, dir).result, "stale", "no Commit line in a git repo");
    fs.rmSync(path.join(feature, "review.md"));
    fs.mkdirSync(path.join(dir, ".norm", "memory"), { recursive: true });
    fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), '{"waiver":"docs-only"}');
    assert.equal(reviewStatus(feature, dir).result, "missing", "job branch cannot waive over develop's commands");
    git(dir, "switch", "-q", "develop");
    git(dir, "commit", "-qam", "docs-only repo");
    assert.ok(reviewPasses(reviewStatus(feature, dir)), "waiver committed on develop counts");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("norm check / job treat accepted without a passing review as not accepted", () => {
  const { dir, feature, head } = acceptedRepo();
  try {
    let r = spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /no review\.md/);
    r = spawnSync(process.execPath, [CLI, "job", dir], { encoding: "utf8" });
    assert.match(r.stdout, /not done/);
    writeReview(feature, `Round: 1\nCommit: ${head}\nVerdict: Ship.\n`);
    r = spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout);
    r = spawnSync(process.execPath, [CLI, "job", dir], { encoding: "utf8" });
    assert.match(r.stdout, /accepted/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("stop hooks block only a claimed accept that fails review", () => {
  const { dir, feature, head } = acceptedRepo();
  try {
    let r = runHook("claude", dir);
    assert.equal(r.status, 0);
    const out = JSON.parse(r.stdout);
    assert.equal(out.decision, "block");
    assert.match(out.reason, /ponytail-review/);
    assert.equal(runHook("claude", dir, { stop_hook_active: true }).stdout, "");

    r = runHook("cursor", dir, { workspace_roots: [dir], loop_count: 0 });
    assert.match(JSON.parse(r.stdout).followup_message, /review\.md/);
    assert.equal(runHook("cursor", dir, { workspace_roots: [dir], loop_count: 2 }).stdout, "");

    writeReview(feature, `Round: 1\nCommit: ${head}\nVerdict: Ship.\n`);
    assert.equal(runHook("claude", dir).stdout, "");

    fs.writeFileSync(path.join(feature, "delivery.json"), '{"status":"open"}\n');
    fs.rmSync(path.join(feature, "review.md"));
    assert.equal(runHook("claude", dir).stdout, "", "not claimed accepted");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("stop hook checks jobs inside .worktree checkouts", () => {
  const { dir } = acceptedRepo();
  const project = fs.mkdtempSync(path.join(tmpdir(), "norm-review-proj-"));
  try {
    fs.mkdirSync(path.join(project, ".worktree"));
    fs.renameSync(dir, path.join(project, ".worktree", "feat-demo"));
    const out = JSON.parse(runHook("claude", project).stdout);
    assert.equal(out.decision, "block");
  } finally {
    fs.rmSync(project, { recursive: true, force: true });
  }
});

test("init installs Ponytail skills on every host and merges stop hooks", () => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-init-review-"));
  try {
    fs.mkdirSync(path.join(dir, ".claude"));
    const mine = { hooks: { Stop: [{ hooks: [{ type: "command", command: "echo mine" }] }] } };
    fs.writeFileSync(path.join(dir, ".claude", "settings.json"), JSON.stringify(mine));
    for (const cmd of ["init", "update"]) {
      const r = spawnSync(process.execPath, [CLI, cmd, dir, "--method"], { encoding: "utf8" });
      assert.equal(r.status, 0, r.stderr || r.stdout);
    }
    for (const host of [".claude", ".cursor", ".agents"]) {
      for (const name of ["ponytail", "ponytail-review"]) {
        assert.ok(fs.existsSync(path.join(dir, host, "skills", name, "SKILL.md")), `${host}/${name}`);
      }
    }
    assert.ok(fs.existsSync(path.join(dir, ".norm", "hooks", "review-gate.mjs")));
    const claude = JSON.parse(fs.readFileSync(path.join(dir, ".claude", "settings.json"), "utf8"));
    const cmds = claude.hooks.Stop.flatMap((h) => h.hooks.map((x) => x.command));
    assert.equal(cmds[0], "echo mine");
    assert.equal(cmds.filter((c) => c.includes("review-gate.mjs")).length, 1);
    const cursor = JSON.parse(fs.readFileSync(path.join(dir, ".cursor", "hooks.json"), "utf8"));
    assert.equal(cursor.hooks.stop.length, 1);
    assert.match(cursor.hooks.stop[0].command, /review-gate\.mjs cursor/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a stale review after Ship starts a new round cycle", () => {
  assert.match(reviewInstructions("/b", { result: "stale", round: 2, verdict: "Ship." }), /Round: 1/);
  assert.match(reviewInstructions("/b", { result: "fix", round: 1, verdict: "fix 1" }), /Round: 2/);
});

test("stop hook finds FDE-dispatched jobs (active-job.json specDir)", () => {
  const { dir } = acceptedRepo();
  try {
    fs.writeFileSync(
      path.join(dir, ".norm", "active-job.json"),
      JSON.stringify({ specDir: `.norm/specs/${JOB}`, source: "live-dispatch" }),
    );
    assert.equal(JSON.parse(runHook("claude", dir).stdout).decision, "block");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("after merge the base branch holds other jobs' code: review stays current there", () => {
  const { dir, feature, head } = acceptedRepo();
  try {
    writeReview(feature, `Round: 1\nCommit: ${head}\nVerdict: Ship.\n`);
    // Another job lands on develop after this one was reviewed.
    git(dir, "switch", "-q", "develop");
    fs.writeFileSync(path.join(dir, "other.js"), "x\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "other job");
    assert.equal(reviewStatus(feature, dir, { branch: "feat/demo" }).result, "pass", "on develop, not the job branch");
    assert.equal(reviewStatus(feature, dir).result, "pass", "no job branch known: develop is skipped");
    git(dir, "switch", "-qc", "feat/next");
    assert.equal(reviewStatus(feature, dir).result, "stale", "no job branch known: feature branch is checked");
    git(dir, "switch", "-q", "feat/demo");
    git(dir, "merge", "-q", "develop");
    assert.equal(reviewStatus(feature, dir, { branch: "feat/demo" }).result, "stale", "on the job branch");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
