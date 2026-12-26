import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "norm.mjs");
const NOTE = /note {2}front-end repo: ui-ux-pro-max skill not installed/;

function addSkill(base) {
  const dir = path.join(base, ".claude", "skills", "ui-ux-pro-max");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "SKILL.md"), "---\nname: ui-ux-pro-max\n---\n");
}

function workplace(repo, home) {
  return spawnSync(process.execPath, [CLI, "check", repo, "--workplace"], {
    encoding: "utf8",
    env: { ...process.env, HOME: home, NORM_NO_UPDATE_CHECK: "1" },
  });
}

test("workplace check: front-end repos without ui-ux-pro-max get a note that never fails the check", () => {
  const root = mkdtempSync(path.join(tmpdir(), "norm-ui-note-"));
  const repo = path.join(root, "repo");
  const home = path.join(root, "home");
  try {
    mkdirSync(repo);
    mkdirSync(home);
    writeFileSync(path.join(repo, "package.json"), '{"name":"api","dependencies":{"express":"^4"}}');
    writeFileSync(path.join(repo, "package.json"), "null");
    assert.equal(workplace(repo, home).stderr, "", "a package.json holding null does not crash the check");
    writeFileSync(path.join(repo, "package.json"), '{"name":"api","dependencies":{"express":"^4"}}');
    const plain = workplace(repo, home);
    assert.doesNotMatch(plain.stdout, NOTE, "no note for a repo without a front-end stack");

    writeFileSync(path.join(repo, "package.json"), '{"name":"web","dependencies":{"react":"^19"}}');
    const missing = workplace(repo, home);
    assert.match(missing.stdout, NOTE);
    assert.equal(missing.status, plain.status, "the note does not change the exit code");

    addSkill(home);
    assert.doesNotMatch(workplace(repo, home).stdout, NOTE, "global install counts");

    rmSync(path.join(home, ".claude"), { recursive: true });
    addSkill(repo);
    assert.doesNotMatch(workplace(repo, home).stdout, NOTE, "project install counts");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
