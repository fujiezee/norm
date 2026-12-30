import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseAddedLines, securityStatus } from "../.norm/hooks/security-gate.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "bin", "norm.mjs");
const HOOK = path.join(ROOT, ".norm", "hooks", "security-gate.mjs");

// Planted values are split so this file does not trip the gate itself.
const AWS = "AKIA" + "ABCDEFGHIJKLMNOP";
const PY_SHELL = "subprocess.run(cmd, shell" + "=True)";
const ALLOW = "# security-scan" + ": allow cmd is a constant";

function git(dir, ...args) {
  const r = spawnSync(
    "git",
    ["-C", dir, "-c", "user.email=t@example.com", "-c", "user.name=t", ...args],
    { encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

function write(dir, rel, text) {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
}

/** develop holds an old hit in legacy.py; the job runs on feat/demo. */
function jobRepo() {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-security-"));
  write(dir, "legacy.py", `import subprocess\n${PY_SHELL}\n`);
  git(dir, "init", "-q", "-b", "develop");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  git(dir, "switch", "-qc", "feat/demo");
  return dir;
}

const hits = (status) => status.findings.map((f) => `${f.file}:${f.line}:${f.rule}`).sort();

test("security gate flags only lines the job added", () => {
  const dir = jobRepo();
  try {
    assert.equal(securityStatus(dir).result, "pass", "old hit on develop does not block");

    // Touching the old file without adding a risky line still passes.
    write(dir, "legacy.py", `import subprocess\n${PY_SHELL}\nprint("ok")\n`);
    git(dir, "commit", "-qam", "touch legacy");
    write(dir, "run.py", `import subprocess\n${PY_SHELL}\n`); // untracked
    write(dir, "notes.md", `key ${AWS}\n`);
    git(dir, "add", "notes.md"); // staged, not committed

    const status = securityStatus(dir);
    assert.equal(status.result, "fail");
    assert.deepEqual(hits(status), ["notes.md:1:AWS access key", "run.py:2:shell=True"]);

    write(dir, "run.py", `import subprocess\n${ALLOW}\n${PY_SHELL}\n`);
    fs.rmSync(path.join(dir, "notes.md"));
    git(dir, "rm", "-q", "--cached", "notes.md");
    assert.equal(securityStatus(dir).result, "pass", "allow comment on the line above");

    assert.deepEqual(hits(securityStatus(dir, { all: true })), ["legacy.py:2:shell=True"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("security gate ignores user diff prefix config", () => {
  const dir = jobRepo();
  try {
    write(dir, "a b/app.py", `${PY_SHELL}\n`);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "job");
    for (const [key, value] of [["diff.mnemonicPrefix", "true"], ["diff.noprefix", "true"]]) {
      git(dir, "config", key, value);
      assert.deepEqual(hits(securityStatus(dir)), ["a b/app.py:1:shell=True"], key);
      git(dir, "config", "--unset", key);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("only a committed off switch on the integration branch turns the gate off", () => {
  const dir = jobRepo();
  const off = '{"commands":["true"],"security":false}\n';
  try {
    write(dir, "run.py", `${PY_SHELL}\n`);
    write(dir, ".norm/memory/verify.json", off);
    assert.equal(securityStatus(dir).result, "fail", "uncommitted job edit cannot waive");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "job turns gate off");
    assert.equal(securityStatus(dir).result, "fail", "committed on the job branch cannot waive");

    git(dir, "switch", "-q", "develop");
    write(dir, ".norm/memory/verify.json", off);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "human turns gate off");
    git(dir, "switch", "-qc", "feat/next");
    write(dir, "run.py", `${PY_SHELL}\n`);
    assert.equal(securityStatus(dir).result, "off");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("allow needs a reason and is listed for a human", () => {
  const dir = jobRepo();
  try {
    write(dir, "run.py", `# security-scan` + `: allow\n${PY_SHELL}\n`);
    assert.equal(securityStatus(dir).result, "fail", "allow without a reason does not count");
    write(dir, "run.py", `${ALLOW}\n${PY_SHELL}\n`);
    const status = securityStatus(dir);
    assert.equal(status.result, "pass");
    assert.deepEqual(status.allowed, [
      { file: "run.py", line: 2, rule: "shell=True", reason: "cmd is a constant" },
    ]);
    const r = spawnSync(process.execPath, [CLI, "security", dir], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /allowed \(human check\): run\.py:2 {2}shell=True — cmd is a constant/);
    const check = spawnSync(process.execPath, [CLI, "check", dir, "--delivery"], { encoding: "utf8" });
    assert.match(check.stdout, /warn allowed \(human check\): run\.py:2/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("norm check treats an accepted job with a risky added line as not accepted", () => {
  const dir = jobRepo();
  try {
    const feature = path.join(dir, ".norm", "specs", "001-demo");
    write(dir, ".norm/active-job.json", '{"feature":"001-demo","branch":"feat/demo"}\n');
    write(feature, "spec.md", "# Demo\n");
    write(feature, "tasks.md", "- [x] T001 done\n");
    write(feature, "delivery.json", '{"status":"accepted"}\n');
    write(dir, "app.js", `spawn(cmd, { shell` + `: true });\n`);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "job");
    write(feature, "review.md", `Round: 1\nCommit: ${git(dir, "rev-parse", "HEAD")}\nVerdict: Ship.\n`);

    const r = spawnSync(process.execPath, [CLI, "check", dir, "--delivery", "--strict"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /security: 1 risky line\(s\) added \(app\.js:1 shell:\s*true\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the gate's own copies pass, current or older; edited copies are caught", () => {
  const dir = jobRepo();
  const rel = ".norm/hooks/security-gate.mjs";
  const rules = () => securityStatus(dir).findings.map((f) => f.rule).sort();
  try {
    // As in a worktree made before `norm update`: an older release's file.
    for (const copy of [HOOK, path.join(ROOT, "test/fixtures/security-gate-0.27.17.txt")]) {
      const text = fs.readFileSync(copy, "utf8");
      write(dir, rel, text);
      assert.deepEqual(rules(), [], `${copy} unchanged`);
      write(dir, rel, `${text}// ${AWS}\nspawn(cmd, { shell` + `: true });\n`);
      const got = rules();
      assert.ok(got.includes("AWS access key") && got.includes("shell" + ": true"), `${copy} edited: ${got}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("parseAddedLines reads -U0 hunks and skips deleted files", () => {
  const diff = [
    "diff --git a/x.js b/x.js",
    "--- a/x.js",
    "+++ b/x.js",
    "@@ -2 +2,2 @@",
    "-old",
    "+new a",
    "+new b",
    "@@ -9,0 +11 @@",
    "+tail",
    "diff --git a/gone.js b/gone.js",
    "--- a/gone.js",
    "+++ /dev/null",
    "@@ -1 +0,0 @@",
    "-bye",
  ].join("\n");
  const added = parseAddedLines(diff);
  assert.deepEqual([...added.keys()], ["x.js"]);
  assert.deepEqual([...added.get("x.js")], [2, 3, 11]);
});

test("hook CLI runs from a spaced, symlinked path", () => {
  const dir = jobRepo();
  // mkdtemp on macOS sits under /var -> /private/var; the space covers URL encoding.
  const hookDir = path.join(fs.mkdtempSync(path.join(tmpdir(), "norm-sechook-")), "a b");
  try {
    fs.mkdirSync(hookDir);
    const hook = path.join(hookDir, "security-gate.mjs");
    fs.copyFileSync(HOOK, hook);
    write(dir, "run.py", `${PY_SHELL}\n`);
    const r = spawnSync(process.execPath, [hook], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /run\.py:1 {2}shell=True/);
  } finally {
    fs.rmSync(path.dirname(hookDir), { recursive: true, force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("this repo has no risky lines", () => {
  assert.deepEqual(securityStatus(ROOT, { all: true }).findings, []);
});

test("rule table: each pattern hits, look-alikes do not", () => {
  // Split with + so this file does not trip the gate itself.
  const J = (s) => s.replaceAll("|", "");
  const SHELL_EXEC = "exec / execSync" + " (shell)";
  const cases = [
    ["a.js", J("el.inner|HTML = `<b>${name}</b>`;"), "HTML sink (innerHTML / outerHTML)"],
    ["a.js", J('el.inner|HTML = "";'), null],
    ["a.js", J("node.insertAdjacent|HTML('beforeend', html);"), "HTML sink"],
    ["a.js", J("db.query(`SELECT * FROM t WHERE id = $|{id}`);"), "SQL built from a string"],
    ["a.js", J('db.query("SELECT * FROM t WHERE id = $1", [id]);'), null],
    ["a.js", J("https.get(u, { rejectUnauthorized|: false });"), "TLS check off"],
    ["a.js", J('process.env.NODE_TLS_REJECT_|UNAUTHORIZED = "0";'), "TLS check off"],
    ["a.js", J("delete process.env.NODE_TLS_REJECT_|UNAUTHORIZED;"), null],
    ["a.js", J("cp.ex|ec(input);"), SHELL_EXEC],
    ["a.js", J("child_process.ex|ecSync(`ls ${dir}`);"), SHELL_EXEC],
    ["a.js", J('require("node:child_process").ex|ec(input);'), SHELL_EXEC],
    ["a.js", "const m = /x/.exec(input) || regex.exec(input);", null],
    ["a.js", 'db.exec("PRAGMA foreign_keys = ON");', null],
    ["a.js", 'cp.execFile("git", ["status"]);', null],
    ["a.js", J('spawn("sh", ["-|c", cmd]);'), "shell -c with a built command"],
    ["a.js", J("spawn('/bin/bash', ['-l|c', `ls ${dir}`]);"), "shell -c with a built command"],
    ["a.js", J('spawn("sh", ["-|c", `ls`]);'), "shell -c with a built command"],
    ["a.js", J('spawn("sh", ["-|c", "ls " + dir]);'), "shell -c with a built command"],
    ["a.js", J(`spawn("sh", ["-|c", "echo 'hi'"]);`), null],
    ["a.js", J(`spawn("sh", ["-|c", 'ls "$1"', "sh", dir]);`), null],
    ["a.py", J("data = pickle.lo|ads(blob)"), "unsafe deserialization"],
    ["a.py", J("cfg = yaml.lo|ad(f)"), "unsafe deserialization"],
    ["a.py", J("cfg = yaml.lo|ad(f, Loader=yaml.SafeLoader)"), null],
    ["a.py", J('cur.execute(f"SELECT * FROM t WHERE id = {i|d}")'), "SQL built from a string"],
    ["a.py", J('cur.execute("SELECT * FROM t WHERE id = %s", (id,))'), null],
    ["a.py", J("requests.get(u, verify|=False)"), "TLS check off"],
    ["c.md", J("key sk_li|ve_" + "a1B2c3D4e5F6g7H8i9J0k1L2"), "Stripe live key"],
    ["c.md", J("AI|za" + "SyA1234567890abcdefghijklmnopqrstuv"), "Google API key"],
    ["c.md", J("DATABASE_URL=postgres://app:" + "s3cr3tPass@db:5432/app"), "password in URL"],
    ["c.md", J("postgres://user:" + "password@localhost/app"), null],
    ["c.md", J("postgres://user:${|PW}@localhost/app"), null],
    ["c.json", J('"api_k|ey": "' + "abc123def456ghi789" + '"'), "hardcoded secret"],
    ["c.json", J('"pass|word": "Enter your password"'), null],
    ["c.md", J("-----BEGIN PGP PRIVATE KEY BL|OCK-----"), "private key"],
  ];
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-security-rules-"));
  try {
    git(dir, "init", "-q", "-b", "develop");
    cases.forEach(([file, line, expected], i) => {
      const rel = `case${i}/${file}`;
      write(dir, rel, `${line}\n`);
      const got = securityStatus(dir, { all: true }).findings.filter((f) => f.file === rel).map((f) => f.rule);
      assert.deepEqual(got, expected ? [expected] : [], `${rel}: ${line}`);
    });
    for (const name of [".env", ".env.local", ".env.development.local", ".env.development", ".env.example"]) {
      write(dir, `env/${name}`, "A=1\n");
    }
    write(dir, "env2/.env", "# security-scan" + ": allow public defaults only\nA=1\n");
    const status = securityStatus(dir, { all: true });
    const env = status.findings.filter((f) => f.file.startsWith("env")).map((f) => f.file).sort();
    assert.deepEqual(env, ["env/.env", "env/.env.development.local", "env/.env.local"]);
    assert.ok(status.allowed.some((a) => a.file === "env2/.env"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
