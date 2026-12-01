#!/usr/bin/env node
/**
 * Repo-local security scan: committed secrets + risky code patterns.
 * Usage: node scripts/security-scan.mjs [repoRoot]
 * Suppress one hit with a `security-scan: allow <reason>` comment on the line
 * or the line above it.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SECRET_RULES = [
  ["private key", /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["LLM API key", /\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
];

const CODE_RULES = [
  ["shell: true", /\bshell:\s*true\b/],
  ["exec / execSync (shell)", /(?<![.\w])exec(?:Sync)?\s*\(/],
  ["shell -c with template string", /["'](?:ba)?sh["']\s*,\s*\[\s*["']-l?c["']\s*,\s*`/],
  ["eval", /(?<![.\w])eval\s*\(/],
  ["new Function", /\bnew Function\s*\(/],
];

const CODE_EXT = new Set([".js", ".mjs", ".cjs", ".ts"]);
const ALLOW = /security-scan:\s*allow\b/;

function trackedFiles(root) {
  const r = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ls-files failed: ${r.stderr}`);
  return r.stdout.split("\0").filter(Boolean);
}

export function scan(root) {
  const findings = [];
  for (const rel of trackedFiles(root)) {
    if (rel === "scripts/security-scan.mjs") continue; // its rules match themselves
    const full = path.join(root, rel);
    let text;
    try {
      const buf = fs.readFileSync(full);
      if (buf.includes(0)) continue; // binary
      text = buf.toString("utf8");
    } catch {
      continue; // deleted in the working tree
    }
    const rules = CODE_EXT.has(path.extname(rel))
      ? [...SECRET_RULES, ...CODE_RULES]
      : SECRET_RULES;
    const lines = text.split("\n");
    lines.forEach((line, i) => {
      if (ALLOW.test(line) || ALLOW.test(lines[i - 1] || "")) return;
      for (const [name, re] of rules) {
        if (re.test(line)) findings.push({ file: rel, line: i + 1, rule: name });
      }
    });
  }
  return findings;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const findings = scan(path.resolve(process.argv[2] || "."));
  for (const f of findings) console.log(`${f.file}:${f.line}  ${f.rule}`);
  console.log(
    findings.length
      ? `security-scan: ${findings.length} finding(s)`
      : "security-scan: clean",
  );
  process.exit(findings.length ? 1 : 0);
}
