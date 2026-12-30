import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { findingsStatus, parseFindings } from "../.norm/hooks/findings-gate.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "bin", "norm.mjs");
const REVIEW_HOOK = path.join(ROOT, ".norm", "hooks", "review-gate.mjs");
const FINDINGS_CLI = path.join(ROOT, ".norm", "hooks", "findings-gate.mjs");
const JOB = "001-traversal";
const BRANCH = "fix/traversal";

const VULNERABLE = `import path from "node:path";
export const resolveDownload = (name) => path.join("/srv/files", name);
`;
const FIXED = `import path from "node:path";
export function resolveDownload(name) {
  const file = path.join("/srv/files", name);
  if (!file.startsWith("/srv/files/")) throw new Error("outside the folder");
  return file;
}
`;
const REGRESSION = `import assert from "node:assert/strict";
import { resolveDownload } from "../download.mjs";
assert.equal(resolveDownload("a.txt"), "/srv/files/a.txt");
assert.throws(() => resolveDownload("../../etc/passwd"), /outside the folder/);
`;
const FINDING = {
  id: "F-001",
  title: "Path traversal in download",
  severity: "high",
  tests: ["test/download.mjs"],
  command: ["node", "test/download.mjs"],
};

function git(dir, ...args) {
  const r = spawnSync("git", ["-C", dir, "-c", "user.email=t@e", "-c", "user.name=t", ...args], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

function write(dir, rel, text) {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
}

/** develop has the vulnerable code; the job branch claims accepted. */
function jobRepo(t, findings = [FINDING]) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-finding-job-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const feature = path.join(dir, ".norm", "specs", JOB);
  write(dir, "download.mjs", VULNERABLE);
  write(dir, ".gitignore", "node_modules/\n");
  write(dir, ".norm/memory/verify.json", '{"commands":["true"]}\n');
  git(dir, "init", "-q", "-b", "develop");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  git(dir, "switch", "-qc", BRANCH);
  write(dir, ".norm/active-job.json", JSON.stringify({ feature: JOB, branch: BRANCH }));
  write(feature, "spec.md", "# Traversal\n");
  write(feature, "tasks.md", "- [x] T1 done\n");
  write(feature, "delivery.json", '{"status":"accepted"}\n');
  if (findings) write(feature, "findings.json", JSON.stringify({ findings }));
  return { dir, feature };
}

function commit(dir, feature) {
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "job");
  write(feature, "review.md", `Round: 1\nCommit: ${git(dir, "rev-parse", "HEAD")}\nVerdict: Ship.\n`);
}

const prove = (dir, feature) => findingsStatus(feature, dir, { run: true, branch: BRANCH });
const check = (dir) => spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });
const hook = (dir) =>
  spawnSync(process.execPath, [REVIEW_HOOK, "claude"], {
    input: "{}",
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  }).stdout;
const leftovers = () => fs.readdirSync(tmpdir()).filter((n) => n.startsWith("norm-findings-"));

test("findings gate: a sample finding goes from failing test to accepted", (t) => {
  const { dir, feature } = jobRepo(t);
  const before = leftovers();
  write(dir, "test/download.mjs", REGRESSION);
  commit(dir, feature);
  let r = check(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /F-001: its test does not pass/, "test written, not fixed yet");

  write(dir, "download.mjs", FIXED);
  commit(dir, feature);
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, ".norm/hooks/verify-gate.mjs")], { cwd: dir }).status, 0);
  assert.match(JSON.parse(hook(dir)).reason, /findings not proven on this commit/, "hooks never run it");
  r = spawnSync(process.execPath, [FINDINGS_CLI], { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /F-001 before the fix:[\s\S]*Missing expected exception/, "shows why it failed");
  r = check(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.equal(hook(dir), "");

  assert.deepEqual(leftovers(), before, "no temporary checkout left");
  assert.equal(git(dir, "worktree", "list").split("\n").length, 1);
  assert.equal(git(dir, "status", "--porcelain", "--", ".", ":(exclude).norm"), "");
  assert.equal(fs.readFileSync(path.join(dir, "download.mjs"), "utf8"), FIXED);

  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "stamp");
  git(dir, "switch", "-q", "develop");
  git(dir, "merge", "-q", "--no-ff", "-m", "merge", BRANCH);
  assert.equal(prove(dir, feature).result, "merged", "not demanded again on develop");
});

test("findings gate: a test that also passes before the fix proves nothing", (t) => {
  const { dir, feature } = jobRepo(t);
  write(dir, "download.mjs", FIXED);
  write(dir, "test/download.mjs", 'import "../download.mjs";\n');
  commit(dir, feature);
  // A forged pass fools only the hook.
  const text = fs.readFileSync(path.join(feature, "findings.json"), "utf8");
  write(feature, "findings-gate.json", JSON.stringify({ key: `${git(dir, "rev-parse", "HEAD")}\n${text}`, result: "pass" }));
  assert.equal(findingsStatus(feature, dir, { branch: BRANCH }).result, "pass");
  const r = check(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /F-001: its test also passes before the fix/);
  assert.equal(findingsStatus(feature, dir, { branch: BRANCH }).result, "fail", "the forged pass is overwritten");
});

test("findings gate: a command that cannot start is not a proof", (t) => {
  const { dir, feature } = jobRepo(t, [{ ...FINDING, command: ["norm-no-such-program"] }]);
  write(dir, "test/download.mjs", REGRESSION);
  write(dir, "download.mjs", FIXED);
  commit(dir, feature);
  assert.equal(prove(dir, feature).result, "fail");
});

test("findings gate: installed packages are borrowed and survive the cleanup", (t) => {
  const { dir, feature } = jobRepo(t);
  write(dir, "node_modules/dep/index.js", "module.exports = 1;\n");
  write(dir, "test/download.mjs", `import "dep";\n${REGRESSION}`);
  write(dir, "download.mjs", FIXED);
  commit(dir, feature);
  assert.equal(prove(dir, feature).result, "pass");
  assert.ok(fs.existsSync(path.join(dir, "node_modules/dep/index.js")));
});

test("findings gate: dismissed is listed for a human; no findings.json changes nothing", (t) => {
  const dismissed = jobRepo(t, [{ id: "F-002", title: "Version header", dismissed: "public on purpose" }]);
  commit(dismissed.dir, dismissed.feature);
  let r = check(dismissed.dir);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /warn dismissed finding \(human check\): F-002 Version header — public on purpose/);

  const none = jobRepo(t, null);
  commit(none.dir, none.feature);
  assert.equal(prove(none.dir, none.feature).result, "none");
  r = check(none.dir);
  assert.equal(r.status, 0, r.stdout);
});

test("findings.json: every way to skip the proof is refused", () => {
  const parse = (...findings) => parseFindings(JSON.stringify({ findings })).error;
  assert.equal(parse(FINDING), undefined);
  assert.match(parseFindings("{").error, /JSON/);
  assert.match(parse(), /non-empty/);
  assert.match(parse(null), /id and a title/);
  assert.match(parse(FINDING, FINDING), /listed twice/);
  assert.match(parse(FINDING, { ...FINDING, id: "F-002" }), /F-002 shares its command/);
  assert.match(parse({ ...FINDING, tests: [] }), /has no test/);
  assert.match(parse({ ...FINDING, command: "node test/download.mjs" }), /argument list/);
  assert.match(parse({ ...FINDING, dismissed: " " }), /needs a reason/);
  for (const bad of ["../x.mjs", "a/../../x.mjs", "/etc/x", ".norm/x.mjs", ":/", "."]) {
    assert.match(parse({ ...FINDING, tests: [bad] }), /has no test/, bad);
  }
});
