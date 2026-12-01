import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const installer = join(repoRoot, 'packages', 'skill', 'bin', 'install-skill.mjs');
const sourcePatch = join(repoRoot, 'packages', 'skill', 'skills', 'task-card', 'integrations', 'state-patch.md');
let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; console.log('PASS ' + name); } else { fail += 1; console.log('FAIL ' + name); }
}
const project = mkdtempSync(join(tmpdir(), 'task-card-patch-test-'));
try {
  const first = spawnSync(process.execPath, [installer, '--target', 'agents', '--project', project, '--force'], { encoding: 'utf8' });
  check('首次安装返回 0', first.status === 0);
  check('skill 目录已安装', existsSync(join(project, '.agents', 'skills', 'task-card', 'SKILL.md')));
  check('skill 副本带 bin/instantiate-skeleton.mjs', existsSync(join(project, '.agents', 'skills', 'task-card', 'bin', 'instantiate-skeleton.mjs')));
  const patchPath = join(project, '.agents', 'integrations', 'task-card.md');
  check('补丁副本已安装', existsSync(patchPath));
  const patchText = readFileSync(patchPath, 'utf8');
  check('installed-with 已注入', /^installed-with:\s*dsh-task-card-skill@/m.test(patchText));
  check('补丁副本比规范源多 installed-with 行', patchText.length > readFileSync(sourcePatch, 'utf8').length);
  const second = spawnSync(process.execPath, [installer, '--target', 'agents', '--project', project], { encoding: 'utf8' });
  check('无 --force 重复安装被跳过（exit!=0）', second.status !== 0);
  const third = spawnSync(process.execPath, [installer, '--target', 'agents', '--project', project, '--force'], { encoding: 'utf8' });
  check('--force 可覆盖', third.status === 0);
} finally {
  rmSync(project, { recursive: true, force: true });
}
console.log('integration-patch: PASS ' + pass + ' | FAIL ' + fail);
if (fail > 0) process.exit(1);
