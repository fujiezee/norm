// Imported first by the CLI entry points so installs and shells that still use
// the names from before 0.27.11 keep working.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

// Former env var names still apply when the NORM_* name is unset.
export function adoptLegacyEnv(env = process.env) {
  for (const key of Object.keys(env)) {
    if (!key.startsWith('DUAER_')) continue
    const next = 'NORM_' + key.slice('DUAER_'.length)
    if (env[next] === undefined) env[next] = env[key]
  }
}

// What older versions wrote to the former home folder. Other apps keep files there too
// (such as secrets), so nothing else may be moved.
const HOME_ENTRIES = ['live', 'tools', 'update-check.json', 'cli-tools-check.json']

// These entries move to ~/.norm. Entries ~/.norm already has win; the former one is
// removed only once it is empty.
export function migrateLegacyHome(home = homedir(), env = process.env) {
  // NODE_TEST_CONTEXT: CLIs spawned by `node --test` must not move the developer's real home.
  if (env.NORM_HOME || env.NODE_TEST_CONTEXT) return
  const from = join(home, '.duaer')
  const to = join(home, '.norm')
  if (!existsSync(from)) return
  for (const name of HOME_ENTRIES) {
    if (!existsSync(join(from, name)) || existsSync(join(to, name))) continue
    mkdirSync(to, { recursive: true })
    renameSync(join(from, name), join(to, name))
  }
  if (readdirSync(from).length === 0) rmSync(from, { recursive: true })
}

const OLD_ADAPTERS = [
  '.cursor/rules/duaer-spec.mdc',
  '.claude/rules/duaer-spec.md',
  '.windsurf/rules/duaer-spec.md',
  '.devin/rules/duaer-spec.md',
  '.clinerules/duaer-spec.md',
  '.continue/rules/duaer-spec.md',
]
const OLD_SKILL_DIRS = ['.cursor/skills', '.claude/skills', '.agents/skills']
const HOOK_CONFIGS = ['.claude/settings.json', '.cursor/hooks.json', '.codex/hooks.json']

/**
 * Move a product repo installed before 0.27.11 onto the current names:
 * state folder → .norm/, guide → NORM.md, init marker → norm-init.json,
 * hook commands → .norm/hooks/…, and drop the old adapters that
 * `update` re-installs under norm-* names. Returns what it did.
 */
export function migrateLegacyRepo(target, home = homedir()) {
  const done = []
  const mv = (from, to) => {
    if (existsSync(join(target, from)) && !existsSync(join(target, to))) {
      renameSync(join(target, from), join(target, to))
      done.push(`${from} → ${to}`)
    }
  }
  // The former home folder is shared with other apps: migrateLegacyHome handles it
  if (resolve(target) !== resolve(home)) mv('.duaer', '.norm')
  mv('DUADER.md', 'NORM.md')
  mv('.norm/duaer-init.json', '.norm/norm-init.json')

  for (const rel of OLD_ADAPTERS) {
    if (existsSync(join(target, rel))) {
      rmSync(join(target, rel))
      done.push(`removed ${rel}`)
    }
  }
  for (const rel of OLD_SKILL_DIRS) {
    const dir = join(target, rel)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) {
      if (!name.startsWith('duaer-')) continue
      rmSync(join(dir, name), { recursive: true, force: true })
      done.push(`removed ${rel}/${name}`)
    }
  }
  for (const rel of HOOK_CONFIGS) {
    const file = join(target, rel)
    if (!existsSync(file)) continue
    const text = readFileSync(file, 'utf8')
    const next = text.split('.duaer/hooks/').join('.norm/hooks/')
    if (next !== text) {
      writeFileSync(file, next)
      done.push(`${rel}: hooks → .norm/hooks/`)
    }
  }
  return done
}
