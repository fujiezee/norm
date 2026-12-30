#!/usr/bin/env node
/**
 * Security gate. An accepted stamp only counts when the lines the job added
 * carry no committed secret or risky code pattern. Old code the job did not
 * touch never blocks. Shared by `norm check` / stop hooks (via review-gate.mjs
 * jobGate).
 *
 *   node .norm/hooks/security-gate.mjs         # lines this job added
 *   node .norm/hooks/security-gate.mjs --all   # every line in the repo
 *
 * A reviewed line passes with `security-scan: allow <reason>` on it or on the
 * line above; the reason is required, and every such line is listed for a
 * human. `"security": false` in `.norm/memory/verify.json` turns the gate off
 * only when committed on the integration branch, so a job cannot waive itself.
 *
 * No dependencies: this file is copied into product repos by `norm init`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Used when the job branch is not one of these; the diff starts at their merge base.
export const INTEGRATION_BRANCHES = ["develop", "main", "master"];
// Released copies of this file whose rule list matches itself (0.27.13-0.27.17,
// 0.27.18); worktrees made before an update still hold them. Exact bytes only:
// an edited copy is scanned. Labels below are split so that no release needs this again.
const OLD_COPIES = new Set([
  "772a1e629d1c29da7c7e702e71a2635daa5c9a92158a1d3a95b436b2a20192dd",
  "cace2f35ef3f1bf29781a842e728e79cef839ed72f7c8659dbee8c6bd7725979",
]);

const SECRET_RULES = [
  ["private key", /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["LLM API key", /\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ["Stripe live key", /\b[rs]k_live_[0-9A-Za-z]{20,}/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["JWT", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  // Placeholders (password, changeme, xxx, ***, <pw>, ${PW}, %s) are not secrets.
  [
    "password in URL",
    /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/"'`]+:(?!(?:password|pass|pwd|secret|changeme|x+|\*+)@)(?![<$%{])[^\s:@/"'`]{3,}@/i,
  ],
  // Needs a letter and a digit, 12+ chars, no spaces: real keys, not UI labels.
  [
    "hardcoded secret",
    /\b(?:password|passwd|pwd|secret|api_?key|access_?token|auth_?token|client_?secret)["']?\s*[:=]\s*["'](?=[^"'\s]*\d)(?=[^"'\s]*[A-Za-z])[^"'\s]{12,}["']/i,
  ],
];

const JS_RULES = [
  ["shell" + ": true", /\bshell:\s*true\b/],
  // A method call counts only on a child_process name: regex.exec() and db.exec() are fine.
  [
    "exec / execSync" + " (shell)",
    /(?:(?<![.\w])|\b(?:child_process|childProcess|cp)\.|\brequire\(\s*["'](?:node:)?child_process["']\s*\)\.)(?:exec|execSync)\s*\(/,
  ],
  // A whole plain string literal is fine; a variable, template or "a" + b is not.
  [
    "shell -c with a built command",
    /["'](?:[\w/]*\/)?(?:ba|da|z)?sh["']\s*,\s*\[\s*["']-l?c["']\s*,(?!\s*(?:"[^"]*"|'[^']*')\s*[,\]])(?=\s*\S)/,
  ],
  ["eval", /(?<![.\w])eval\s*\(/],
  ["new Function", /\bnew Function\s*\(/],
  // A plain string literal ("" or "<br>") is fine; anything built is not.
  ["HTML sink (innerHTML / outerHTML)", /\.(?:inner|outer)HTML\s*\+?=(?!\s*["'][^"'$]*["']\s*;?\s*$)/],
  ["HTML sink", /\.insertAdjacentHTML\s*\(|\bdocument\.write(?:ln)?\s*\(|\bdangerouslySetInnerHTML\b/],
  ["SQL built from a string", /\.(?:query|execute|raw|unsafe)\s*\(\s*(?:`[^`]*\$\{|["'][^"']*["']\s*\+)/],
  ["TLS check off", /\brejectUnauthorized\s*:\s*false\b|\bNODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0\b/],
];

const PY_RULES = [
  ["shell=True", /\bshell\s*=\s*True\b/],
  ["os.system / os.popen", /\bos\.(?:system|popen)\s*\(/],
  ["eval / exec", /(?<![.\w])(?:eval|exec)\s*\(/],
  ["unsafe deserialization", /\b(?:pickle|cPickle|marshal|dill)\.loads?\s*\(|\byaml\.(?:unsafe_)?load(?:_all)?\s*\((?![^)]*SafeLoader)/],
  ["SQL built from a string", /\.execute(?:many)?\s*\(\s*(?:f["']|["'][^"']*["']\s*(?:%|\+|\.format\b))/],
  ["TLS check off", /\bverify\s*=\s*False\b/],
];

// Local env files hold secrets; frameworks commit .env.development etc. on
// purpose, and the secret rules still read those line by line.
const ENV_FILE = /^\.env(?:\.[\w.-]*)?\.local$|^\.env$/;

const CODE_RULES = {
  ".js": JS_RULES,
  ".mjs": JS_RULES,
  ".cjs": JS_RULES,
  ".jsx": JS_RULES,
  ".ts": JS_RULES,
  ".tsx": JS_RULES,
  ".py": PY_RULES,
};

const ALLOW = /security-scan:\s*allow\s+(\S.*)/;

function git(repoRoot, args) {
  return spawnSync("git", ["-C", repoRoot, "-c", "core.quotePath=false", ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

/** verify.json as committed at `ref`: the job's own edits cannot switch the gate off. */
function committedVerify(repoRoot, ref) {
  const r = git(repoRoot, ["show", `${ref}:.norm/memory/verify.json`]);
  try {
    return r.status === 0 ? JSON.parse(r.stdout) : null;
  } catch {
    return null;
  }
}

/** Where the job's changes start: merge base with the integration branch, or HEAD when on it. */
export function baseRef(repoRoot) {
  const head = git(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout.trim();
  if (INTEGRATION_BRANCHES.includes(head)) return "HEAD";
  for (const branch of INTEGRATION_BRANCHES) {
    const r = git(repoRoot, ["merge-base", "HEAD", `refs/heads/${branch}`]);
    if (r.status === 0) return r.stdout.trim();
  }
  return "HEAD";
}

/** Parse `git diff -U0` into file → set of added line numbers. */
export function parseAddedLines(diff) {
  const out = new Map();
  let lines = null;
  let next = 0;
  for (const line of String(diff).split("\n")) {
    if (line.startsWith("+++ ")) {
      const name = line.slice(4).replace(/\t$/, "");
      lines = name === "/dev/null" ? null : new Set();
      if (lines) out.set(name.replace(/^b\//, ""), lines);
      continue;
    }
    const hunk = /^@@ -\S+ \+(\d+)/.exec(line);
    if (hunk) {
      next = Number(hunk[1]);
      continue;
    }
    if (lines && line.startsWith("+")) lines.add(next++);
  }
  return out;
}

/** file → added line numbers (null = every line). null when not a git checkout. */
function addedLines(repoRoot, base) {
  const diff = git(repoRoot, [
    "diff", "-U0", "--no-color", "--no-ext-diff",
    // User config (diff.mnemonicPrefix, diff.noprefix) must not change the header shape.
    "--src-prefix=a/", "--dst-prefix=b/",
    base, "--",
  ]);
  if (diff.status !== 0) return null;
  const added = parseAddedLines(diff.stdout);
  for (const name of untracked(repoRoot)) added.set(name, null);
  return added;
}

function untracked(repoRoot) {
  const r = git(repoRoot, ["ls-files", "-z", "--others", "--exclude-standard"]);
  return r.status === 0 ? r.stdout.split("\0").filter(Boolean) : [];
}

function allLines(repoRoot) {
  const r = git(repoRoot, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  if (r.status !== 0) return null;
  return new Map(r.stdout.split("\0").filter(Boolean).map((name) => [name, null]));
}

/** @param {Map<string, Set<number>|null>} files */
export function scanFiles(repoRoot, files) {
  const findings = [];
  const allowed = [];
  for (const [rel, only] of files) {
    let buf;
    try {
      buf = fs.readFileSync(path.join(repoRoot, rel));
    } catch {
      continue; // deleted in the working tree
    }
    if (buf.includes(0)) continue; // binary
    if (path.basename(rel) === "security-gate.mjs" && OLD_COPIES.has(createHash("sha256").update(buf).digest("hex"))) continue;
    const lines = buf.toString("utf8").split("\n");
    if (ENV_FILE.test(path.basename(rel)) && (!only || only.size)) {
      const hit = { file: rel, line: 1, rule: "env file committed (add it to .gitignore)" };
      const allow = ALLOW.exec(lines[0]);
      if (allow) allowed.push({ ...hit, reason: allow[1].trim() });
      else findings.push(hit);
    }
    const rules = [...SECRET_RULES, ...(CODE_RULES[path.extname(rel).toLowerCase()] || [])];
    lines.forEach((text, i) => {
      if (only && !only.has(i + 1)) return;
      const allow = ALLOW.exec(text) || ALLOW.exec(lines[i - 1] || "");
      for (const [rule, re] of rules) {
        if (!re.test(text)) continue;
        const hit = { file: rel, line: i + 1, rule };
        if (allow) allowed.push({ ...hit, reason: allow[1].trim() });
        else findings.push(hit);
      }
    });
  }
  return { findings, allowed };
}

/**
 * @returns {{ result: "pass"|"fail"|"off"|"skip", findings: Hit[], allowed: Array<Hit & {reason: string}> }}
 * Hit = {file, line, rule}. allowed = hits kept by an allow comment; a human should look.
 * skip = not a git checkout, so there is no job diff to read.
 */
export function securityStatus(repoRoot, { all = false } = {}) {
  const base = baseRef(repoRoot);
  if (committedVerify(repoRoot, base)?.security === false) {
    return { result: "off", findings: [], allowed: [] };
  }
  const files = all ? allLines(repoRoot) : addedLines(repoRoot, base);
  if (!files) return { result: "skip", findings: [], allowed: [] };
  const { findings, allowed } = scanFiles(repoRoot, files);
  return { result: findings.length ? "fail" : "pass", findings, allowed };
}

/** One line per allowed hit, for a human to confirm. */
export function allowedLines(status) {
  return (status.allowed || []).map((a) => `allowed (human check): ${a.file}:${a.line}  ${a.rule} — ${a.reason}`);
}

export function securityPasses(status) {
  return status.result !== "fail";
}

export function securityReason(status) {
  return `security: ${status.findings.length} risky line(s) added (${status.findings[0]?.file}:${status.findings[0]?.line} ${status.findings[0]?.rule})`;
}

export function securityInstructions(status) {
  return [
    "Norm security gate: delivery.json says accepted, but the job adds risky lines:",
    ...status.findings.map((f) => `  ${f.file}:${f.line}  ${f.rule}`),
    `1. Set delivery.json status to "open" and add each line as a "- [ ]" task in tasks.md.`,
    "2. Fix it: remove the secret (and rotate it), pass arguments as an array instead of a shell string, drop eval.",
    "3. Only when the input is trusted or checked, keep the line and add `security-scan: allow <reason>` on it or the line above. The reason is required; every allowed line is listed for a human, so name it in the handoff.",
    "4. Run `node .norm/hooks/security-gate.mjs` until it prints clean, then review and stamp again.",
  ].join("\n");
}

/** Print findings and a one-line verdict; returns the process exit code. */
export function runSecurityCli(repoRoot, { all = false } = {}) {
  const status = securityStatus(repoRoot, { all });
  for (const f of status.findings) console.log(`${f.file}:${f.line}  ${f.rule}`);
  for (const line of allowedLines(status)) console.log(line);
  console.log(
    {
      pass: "security: clean",
      fail: `security: ${status.findings.length} finding(s)`,
      off: 'security: off (verify.json "security": false on the integration branch)',
      skip: "security: not a git checkout, nothing to scan",
    }[status.result],
  );
  return status.result === "fail" ? 1 : 0;
}

// realpath: a symlinked or space-containing path must still run the scan.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runSecurityCli(process.cwd(), { all: process.argv.includes("--all") });
}
