#!/usr/bin/env node
// Install the task-card skill into an agent's skill root.
//
// The skill ships inside this package under skills/task-card/. This script
// copies it to the directories that coding agents scan. It is intentionally
// dependency-free and only copies files (never edits user files).

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillSource = join(pkgRoot, 'skills', 'task-card');

const targets = {
  // DSH and OpenCode both scan `<project>/.agents/skills` and `~/.agents/skills`.
  agents: { project: '.agents/skills', user: '.agents/skills' },
  dsh: { project: '.dsh/skills', user: '.dsh/skills' },
  claude: { project: '.claude/skills', user: '.claude/skills' },
  codex: { project: '.codex/skills', user: '.codex/skills' },
};

function usage() {
  console.log(`Usage: dsh-task-card-skill [--target <agents|dsh|claude|codex|all>] [--project [dir]] [--force]

Copies the task-card skill into an agent's skill root.
  --target   which agent root to install into (default: agents)
  --project  install into <dir>/.<agent>/skills instead of the user home; also copies the integration patch to <dir>/.agents/integrations/task-card.md
  --force    overwrite an existing task-card skill directory
`);
}

const args = process.argv.slice(2);
let target = 'agents';
let project = null;
let force = false;

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--target') target = args[++i];
  else if (arg === '--project') project = resolve(args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : process.cwd());
  else if (arg === '--force') force = true;
  else if (arg === '--help' || arg === '-h') {
    usage();
    process.exit(0);
  } else {
    console.error(`Unknown argument: ${arg}`);
    usage();
    process.exit(2);
  }
}

const selected = target === 'all' ? Object.keys(targets) : [target];
if (selected.some((name) => !targets[name])) {
  console.error(`Unknown target: ${target}`);
  usage();
  process.exit(2);
}

const sourceSkill = readFileSync(join(skillSource, 'SKILL.md'), 'utf8');
const nameMatch = /^name:\s*(\S+)/m.exec(sourceSkill.replace(/^---[\s\S]*?---/, (block) => block));
if (!nameMatch || nameMatch[1] !== 'task-card') {
  console.error('Refusing to install: SKILL.md frontmatter name must be "task-card".');
  process.exit(1);
}

let installed = 0;
for (const name of selected) {
  const base = project ? join(project, targets[name].project) : join(homedir(), targets[name].user);
  const destination = join(base, 'task-card');
  if (existsSync(destination) && !force) {
    console.error(`Skip ${destination}: already exists (use --force to overwrite).`);
    continue;
  }
  mkdirSync(base, { recursive: true });
  cpSync(skillSource, destination, { recursive: true, force });
  // recovery.md 的机械入口是 <skill>/bin/instantiate-skeleton.mjs；把校验器随 skill 一起安装，
  // 否则只装 skill 的项目跑不到 check/context。bin 不在 skillHash 文件集内，不影响骨架钉版。
  mkdirSync(join(destination, 'bin'), { recursive: true });
  cpSync(join(pkgRoot, 'bin', 'instantiate-skeleton.mjs'), join(destination, 'bin', 'instantiate-skeleton.mjs'));
  console.log(`Installed task-card skill into ${destination}`);
  installed += 1;
}

if (installed === 0) process.exitCode = 1;

/* ---------- 可选：集成补丁复制到项目标准目录 ---------- */
// 补丁是给其他流程 skill 读的协议文档；只在 --project 模式写项目目录。
if (project) {
  const patchSource = join(skillSource, 'integrations', 'state-patch.md');
  if (!existsSync(patchSource)) {
    console.error(`Missing integration patch: ${patchSource}`);
    process.exitCode = 1;
  } else {
    const integrationDir = join(project, '.agents', 'integrations');
    const patchDest = join(integrationDir, 'task-card.md');
    if (existsSync(patchDest) && !force) {
      console.error(`Skip ${patchDest}: already exists (use --force to overwrite).`);
    } else {
      try {
        const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'));
        mkdirSync(integrationDir, { recursive: true });
        let patchText = readFileSync(patchSource, 'utf8');
        if (!/^installed-with:/m.test(patchText)) {
          patchText = patchText.replace(
            /^---\n([\s\S]*?)\n---\n/,
            (m, inner) => `---\n${inner}\ninstalled-with: dsh-task-card-skill@${pkg.version}\n---\n`,
          );
        }
        writeFileSync(patchDest, patchText, 'utf8');
        console.log(`Installed integration patch into ${patchDest}`);
      } catch (error) {
        console.error(`Failed to install integration patch: ${error.message}`);
        process.exitCode = 1;
      }
    }
  }
}
