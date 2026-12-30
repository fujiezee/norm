import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const RULE = fs.readFileSync(path.join(ROOT, ".claude/rules/secure-coding.md"), "utf8").trim();
const body = (text) => text.replace(/^---\n[\s\S]*?\n---\n+/, "").trim();

test("init installs the same secure-coding rule for every editor, always on", () => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "norm-init-secure-"));
  try {
    const run = spawnSync(process.execPath, [path.join(ROOT, "bin/norm.mjs"), "init", dir, "--all"], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    for (const [file, always] of [
      [".claude/rules/secure-coding.md", null],
      [".cursor/rules/secure-coding.mdc", "alwaysApply: true"],
      [".windsurf/rules/secure-coding.md", "trigger: always_on"],
      [".devin/rules/secure-coding.md", "trigger: always_on"],
      [".clinerules/secure-coding.md", null],
      [".continue/rules/secure-coding.md", "alwaysApply: true"],
    ]) {
      const text = fs.readFileSync(path.join(dir, file), "utf8");
      assert.equal(body(text), RULE, file);
      if (always) assert.ok(text.includes(always), `${file} is always on`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
