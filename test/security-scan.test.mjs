import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { scan } from "../scripts/security-scan.mjs";

function repoWith(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "norm-secscan-"));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  spawnSync("git", ["init", "-q"], { cwd: root });
  return root;
}

// Planted values are split so this file does not trip the scan itself.
const AWS = "AKIA" + "ABCDEFGHIJKLMNOP";
const SHELL = "shell" + ": true";

test("security scan flags planted secret and shell-string spawn", () => {
  const root = repoWith({
    "config.md": `key ${AWS}\n`,
    "bin/run.mjs": `spawn(cmd, { ${SHELL} });\n`,
    "bin/ok.mjs": `// security-scan: allow trusted\nspawn(cmd, { ${SHELL} });\n`,
  });
  try {
    const rules = scan(root).map((f) => `${f.file}:${f.rule}`).sort();
    assert.deepEqual(rules, [`bin/run.mjs:${SHELL}`, "config.md:AWS access key"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("security scan is clean on this repo", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  assert.deepEqual(scan(root), []);
});

test("security scan CLI runs from a spaced, symlinked path", () => {
  // mkdtemp on macOS sits under /var -> /private/var; the space covers URL encoding.
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "norm-secscan-")), "a b");
  try {
    fs.mkdirSync(dir);
    const script = path.join(dir, "scan.mjs");
    fs.copyFileSync(fileURLToPath(new URL("../scripts/security-scan.mjs", import.meta.url)), script);
    const r = spawnSync(process.execPath, [script, path.join(dir, "missing")], { encoding: "utf8" });
    assert.notEqual(r.status, 0, "must not exit 0 without scanning");
  } finally {
    fs.rmSync(path.dirname(dir), { recursive: true, force: true });
  }
});
