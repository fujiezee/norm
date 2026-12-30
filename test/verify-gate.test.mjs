import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { verifyStatus } from "../.norm/hooks/verify-gate.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "bin", "norm.mjs");
const REVIEW_HOOK = path.join(ROOT, ".norm", "hooks", "review-gate.mjs");
const VERIFY_CLI = path.join(ROOT, ".norm", "hooks", "verify-gate.mjs");
const JOB = "001-demo";

function git(dir, ...args) {
  const r = spawnSync("git", ["-C", dir, "-c", "user.email=t@e", "-c", "user.name=t", ...args], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

/** develop commits verify.json; the job branch holds an accepted, reviewed job. */
function jobRepo(verify) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-verify-"));
  const feature = path.join(dir, ".norm", "specs", JOB);
  fs.mkdirSync(path.join(dir, ".norm", "memory"), { recursive: true });
  if (verify) fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), JSON.stringify(verify));
  fs.writeFileSync(path.join(dir, "app.js"), "export const a = 1;\n");
  git(dir, "init", "-q", "-b", "develop");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  git(dir, "switch", "-qc", "feat/demo");
  fs.mkdirSync(feature, { recursive: true });
  fs.writeFileSync(path.join(feature, "spec.md"), "# Demo\n");
  fs.writeFileSync(path.join(feature, "tasks.md"), "- [x] T001 done\n");
  fs.writeFileSync(path.join(feature, "delivery.json"), '{"status":"accepted"}\n');
  fs.writeFileSync(path.join(dir, ".norm", "active-job.json"), `{"feature":"${JOB}","branch":"feat/demo"}\n`);
  fs.writeFileSync(path.join(dir, "app.js"), "export const a = 2;\n");
  git(dir, "commit", "-qam", "job");
  const head = git(dir, "rev-parse", "HEAD");
  fs.writeFileSync(path.join(feature, "review.md"), `Round: 1\nCommit: ${head}\nVerdict: Ship.\n`);
  return { dir, feature };
}

const hook = (dir) =>
  spawnSync(process.execPath, [REVIEW_HOOK, "claude"], {
    input: "{}",
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  });

test("verify gate: hook reads, CLI runs, result is per commit", () => {
  const { dir, feature } = jobRepo({ commands: ["node -e \"process.exit(require('fs').existsSync('ok') ? 0 : 3)\""] });
  try {
    assert.equal(verifyStatus(feature, dir).result, "pending", "hooks never run commands");
    assert.match(JSON.parse(hook(dir).stdout).reason, /not run on this commit[\s\S]*verify-gate\.mjs/);

    let r = spawnSync(process.execPath, [VERIFY_CLI], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /exited 3/);
    assert.equal(verifyStatus(feature, dir).result, "fail", "stored failure is read back");

    fs.writeFileSync(path.join(dir, "ok"), "");
    assert.equal(verifyStatus(feature, dir).result, "dirty");
    git(dir, "add", "ok");
    git(dir, "commit", "-qm", "fix");
    fs.writeFileSync(path.join(feature, "review.md"), `Round: 2\nCommit: ${git(dir, "rev-parse", "HEAD")}\nVerdict: Ship.\n`);
    r = spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout);
    assert.equal(hook(dir).stdout, "", "norm check stored the pass for this commit");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("verify gate: develop's commands win over the job branch", () => {
  const { dir, feature } = jobRepo({ commands: ["false"] });
  try {
    fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), '{"commands":["true"]}');
    git(dir, "commit", "-qam", "job weakens tests");
    assert.equal(verifyStatus(feature, dir, { run: true }).result, "fail");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("verify gate: missing contract blocks; the job may add one when develop has none", () => {
  const { dir, feature } = jobRepo(null);
  try {
    assert.equal(verifyStatus(feature, dir).result, "missing");
    fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), '{"commands":["true"]}');
    assert.equal(verifyStatus(feature, dir, { run: true }).result, "pass");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("verify gate: a merged job is not re-demanded on develop", () => {
  const { dir, feature } = jobRepo({ commands: ["true"] });
  try {
    assert.equal(verifyStatus(feature, dir, { run: true, branch: "feat/demo" }).result, "pass");
    git(dir, "switch", "-q", "develop");
    git(dir, "merge", "-q", "--no-ff", "-m", "merge", "feat/demo");
    assert.equal(verifyStatus(feature, dir, { branch: "feat/demo" }).result, "merged", "merge commit was never run");
    assert.equal(hook(dir).stdout, "", "stop hook in the primary checkout stays quiet");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("init ignores gate result caches once", () => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-ignore-"));
  try {
    git(dir, "init", "-q", "-b", "develop");
    for (let i = 0; i < 2; i++) {
      const r = spawnSync(process.execPath, [CLI, "init", dir], { encoding: "utf8" });
      assert.equal(r.status, 0, r.stderr);
    }
    const lines = fs.readFileSync(path.join(dir, ".gitignore"), "utf8").split("\n");
    for (const line of [".worktree/", ".norm/specs/*/verify-gate.json", ".norm/specs/*/findings-gate.json", ".norm/specs/*/pr-gate.json"]) {
      assert.equal(lines.filter((l) => l === line).length, 1, line);
    }
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "init");
    fs.mkdirSync(path.join(dir, ".norm", "specs", JOB), { recursive: true });
    fs.writeFileSync(path.join(dir, ".norm", "specs", JOB, "verify-gate.json"), "{}\n");
    fs.writeFileSync(path.join(dir, ".norm", "specs", JOB, "pr-gate.json"), "{}\n");
    assert.equal(git(dir, "status", "--porcelain"), "");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("verify gate: a forged pass fools only the hook, never norm check", () => {
  const { dir, feature } = jobRepo({ commands: ["false"] });
  try {
    const head = git(dir, "rev-parse", "HEAD");
    fs.writeFileSync(
      path.join(feature, "verify-gate.json"),
      JSON.stringify({ key: `${head}\nfalse`, result: "pass" }),
    );
    assert.equal(verifyStatus(feature, dir).result, "pass", "hooks read the stored result");
    const r = spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /verify failed: false exited 1/);
    assert.equal(verifyStatus(feature, dir).result, "fail", "norm check overwrote the forged pass");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("verify gate outside a git checkout: norm check judges a fresh run, hooks skip", () => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-nogit-"));
  const feature = path.join(dir, ".norm", "specs", JOB);
  try {
    fs.mkdirSync(path.join(dir, ".norm", "memory"), { recursive: true });
    fs.mkdirSync(feature, { recursive: true });
    fs.writeFileSync(path.join(feature, "spec.md"), "# Demo\n");
    fs.writeFileSync(path.join(feature, "tasks.md"), "- [x] T001 done\n");
    fs.writeFileSync(path.join(feature, "delivery.json"), '{"status":"accepted"}\n');
    fs.writeFileSync(path.join(feature, "review.md"), "Round: 1\nVerdict: Ship.\n");
    fs.writeFileSync(path.join(dir, ".norm", "active-job.json"), `{"feature":"${JOB}"}\n`);
    const check = () => spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });

    fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), '{"commands":["true"]}');
    assert.equal(check().status, 0, "passing commands accept");
    assert.equal(hook(dir).stdout, "", "hook does not block");

    fs.writeFileSync(path.join(dir, ".norm", "memory", "verify.json"), '{"commands":["false"]}');
    const r = check();
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /verify failed: false exited 1/);
    assert.equal(hook(dir).stdout, "", "hooks cannot verify without git; norm check is the verdict");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
