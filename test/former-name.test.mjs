import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// The migration code must match the former names; past Briefs are history.
const allowed = (file) =>
  file === "bin/legacy-names.mjs" || file.startsWith("test/") || file.startsWith(".norm/specs/");

test("files do not mention the former product name", () => {
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter((file) => file && !allowed(file));
  assert.ok(files.includes("README.md"));
  const hits = files.filter((file) => /dua(?:d)?er/i.test(file + readFileSync(path.join(root, file), "latin1")));
  assert.deepEqual(hits, []);
});
