#!/usr/bin/env node
// Local task-card gate. No network, no GitHub.
//
// Usage:
//   node scripts/check-changed.mjs                  # working tree vs HEAD
//   node scripts/check-changed.mjs --staged         # staged only (pre-commit)
//   node scripts/check-changed.mjs --base <ref>     # <ref>...HEAD
//   node scripts/check-changed.mjs --all            # all task cards (maintenance)
//
// Only task cards under the configured tasksDir are checked, with `check --strict`.
// A changed `flow.yaml` maps to its sibling `task.md`.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from '../packages/skill/bin/instantiate-skeleton.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECKER = join(ROOT, 'packages', 'skill', 'bin', 'instantiate-skeleton.mjs');

const args = process.argv.slice(2);
const staged = args.includes('--staged');
const all = args.includes('--all');
const baseIndex = args.indexOf('--base');
const base = baseIndex >= 0 ? args[baseIndex + 1] : null;
if (baseIndex >= 0 && !base) {
  console.error('--base requires a ref, e.g. --base origin/main');
  process.exit(2);
}

const { config } = resolveConfig(ROOT);
const tasksDir = String(config.tasksDir || 'tasks').replace(/\\/g, '/').replace(/\/$/, '');

function gitNames() {
  try {
    const diffArgs = ['diff', '--name-only', '--diff-filter=ACMRD'];
    if (staged) diffArgs.push('--cached');
    else if (base) diffArgs.push(`${base}...HEAD`);
    else diffArgs.push('HEAD');
    const out = execFileSync('git', diffArgs, { cwd: ROOT, encoding: 'utf8' });
    return out.split(/\r?\n/).filter(Boolean);
  } catch (e) {
    console.error(`git diff failed: ${e.message}`);
    process.exit(2);
  }
}

function cardPathFor(file) {
  const norm = file.replace(/\\/g, '/');
  if (!norm.startsWith(`${tasksDir}/`)) return null;
  if (norm.endsWith('/task.md')) return norm;
  if (norm.endsWith('/flow.yaml')) return `${norm.slice(0, -'flow.yaml'.length)}task.md`;
  return null;
}

function walkCards(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkCards(p));
    else if (entry.name === 'task.md') out.push(p);
  }
  return out;
}

let cards;
if (all) {
  cards = walkCards(join(ROOT, tasksDir)).map((p) => p.replace(/\\/g, '/'));
} else {
  const files = gitNames();
  cards = [...new Set(files.map(cardPathFor).filter(Boolean))]
    .filter((p) => existsSync(join(ROOT, p)));
}

if (!cards.length) {
  console.log(`No changed task cards under ${tasksDir}/; skip.`);
  process.exit(0);
}

console.log(`Checking ${cards.length} task card(s): ${cards.join(', ')}`);
const result = spawnSync(process.execPath, [CHECKER, 'check', '--strict', ...cards], {
  cwd: ROOT,
  stdio: 'inherit',
});
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
