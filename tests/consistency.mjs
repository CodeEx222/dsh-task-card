#!/usr/bin/env node
// S6: reference consistency + "format defined exactly once".
// Static checks over the skill package, examples and docs (no external deps).
//
// Run: node tests/consistency.mjs

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'packages/skill/skills/task-card');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const readAbs = (p) => readFileSync(p, 'utf8');

let pass = 0;
let fail = 0;
function ok(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`PASS ${name}`);
  } else {
    fail += 1;
    console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
}

const skillMd = readAbs(join(SKILL, 'SKILL.md'));
const refs = readdirSync(join(SKILL, 'references')).filter((f) => f.endsWith('.md'));
const templates = readdirSync(join(SKILL, 'templates')).filter((f) => f.endsWith('.md'));

/* 1. SKILL.md index table covers every reference; every template is mentioned */
for (const f of refs) {
  const inTable = new RegExp(`\\|\\s*\`${f.replace('.', '\\.')}\`\\s*\\|`).test(skillMd);
  ok(`index: references/${f} has an index-table row`, inTable);
}
for (const f of templates) {
  ok(`index: templates/${f} mentioned`, skillMd.includes(f));
}
ok('index: config.example.md listed', skillMd.includes('config.example.md'));

/* 2. SKILL.md points only at files that exist */
const referenced = [...skillMd.matchAll(/(?:references|templates)\/([A-Za-z0-9_.-]+\.md)/g)].map((m) => m[1]);
const existing = new Set([...refs, ...templates]);
const dangling = [...new Set(referenced)].filter((f) => !existing.has(f));
ok('index: no dangling reference', dangling.length === 0, dangling.join(','));

/* 3. Card template keys are all defined in the format contract key table */
const cardTemplate = readAbs(join(SKILL, 'templates/task.md'));
const fmBlock = /^---\r?\n([\s\S]*?)\r?\n---/.exec(cardTemplate);
ok('template: task.md has front-matter', Boolean(fmBlock));
const templateKeys = [...fmBlock[1].matchAll(/^([a-z][a-z0-9-]*):/gm)].map((m) => m[1]);
const contract = readAbs(join(SKILL, 'references/task-format.md'));
const undefinedKeys = templateKeys.filter((k) => !contract.includes(`\`${k}\``));
ok('template: every card front-matter key is defined in task-format.md', undefinedKeys.length === 0, undefinedKeys.join(','));
ok('template: template key set is non-empty', templateKeys.length >= 8, `keys=${templateKeys.length}`);

/* 4. Format defined exactly once: only task-format.md carries the key/schema tables */
const keyTableFiles = [];
for (const f of readdirSync(join(SKILL, 'references'))) {
  const t = readAbs(join(SKILL, 'references', f));
  if (/\|\s*键\s*\|\s*必填\s*\|/.test(t) || /###\s*3\.1\s*顶层键/.test(t)) keyTableFiles.push(f);
}
ok('single source: only task-format.md defines the key tables', keyTableFiles.length === 1 && keyTableFiles[0] === 'task-format.md', keyTableFiles.join(','));

/* 5. Package README lists the same reference set as the directory */
const pkgReadme = read('packages/skill/README.md');
const missingInReadme = refs.filter((f) => !pkgReadme.includes(f) && !pkgReadme.includes(f.replace(/\.md$/, '')));
ok('readme: package README covers every reference', missingInReadme.length === 0, missingInReadme.join(','));

/* 6. Examples README documents real, existing artefacts */
const exReadme = read('examples/README.md');
const expectedArtefacts = [
  'task-card.config.yml',
  'TASKS.md',
  'TASKFINISH.md',
  'workflow-a.skeleton.md',
  'workflow-a/SKILL.md',
  'workflow-b.yaml',
  'workflow-b.md',
  'import-batch.instance.md',
  'import-batch.params.json',
  'import-batch.decisions.json',
];
const missingDocs = expectedArtefacts.filter((f) => !exReadme.includes(f));
ok('examples: README documents every artefact', missingDocs.length === 0, missingDocs.join(','));
const missingFiles = expectedArtefacts.filter(
  (f) => !existsSync(join(ROOT, 'examples', 'demo-tasks', f)) && !existsSync(join(ROOT, 'examples', f)) && !existsSync(join(ROOT, 'examples/workflows', f)) && !existsSync(join(ROOT, 'examples/expected', f)) && !existsSync(join(ROOT, 'examples/demo-tasks/.workflow-data', f)),
);
ok('examples: every documented artefact exists', missingFiles.length === 0, missingFiles.join(','));

/* 7. Contract/skill/doc cross-references stay consistent (counts we promise) */
// 只数「## 1. 硬不变量」这一节。整份文件数会混进任务执行循环等处的编号加粗行（实测 19 处），
// 硬不变量被删到只剩几条也照样通过；这里要求编号恰好是 1–10 连续，少一条、多一条、跳号都报。
const invariantsSection = (skillMd.split(/^## 1\. 硬不变量[^\n]*$/m)[1] || '').split(/^## /m)[0];
const invariantIds = [...invariantsSection.matchAll(/^(\d+)\.\s+\*\*/gm)].map((m) => Number(m[1]));
ok('skill: exactly 10 numbered hard invariants (1-10) in section "## 1. 硬不变量"', invariantIds.join(',') === '1,2,3,4,5,6,7,8,9,10', `ids=${invariantIds.join(',') || '(none)'}`);
ok('skill: thin entry (< 120 lines)', skillMd.split(/\r?\n/).length < 120, `lines=${skillMd.split(/\r?\n/).length}`);
ok('skill: references count matches contract (6)', refs.length === 6, `refs=${refs.length}`);

/* 8. Docs that describe counts agree with the skill and the actual test counts */
const acceptance = read('tests/ACCEPTANCE.md');
const plan = read('docs/design/implementation-plan-v3.md');
const testsReadme = read('tests/README.md');
ok('acceptance: pins expected counts', acceptance.includes('139 PASS') && acceptance.includes('55 PASS') && acceptance.includes('13 PASS') && acceptance.includes('35 PASS'));
ok('acceptance: has exit-criteria table (rows 1-8 pinned)', /退出判据/.test(acceptance) && /\| 8 \|/.test(acceptance) && /commit hash/.test(acceptance));
ok('tests README: reflects current counts', testsReadme.includes('164 项') && testsReadme.includes('55 项') && testsReadme.includes('13 项') && testsReadme.includes('42 项') && testsReadme.includes('168 项'));
// skill 包的说明也写着 skill-eval 的项数：独立复审发现它停在 54（实际早已 82），就是因为没有断言盯着。
ok('skill README: reflects skill-eval count', read('packages/skill/README.md').includes('168 项'));
// flow.yaml 的写入时机（契约 v4.4，卡 tasks/flow-yaml-write-timing/）：五处文档口径必须一致。
// 此前五处说法不一（开卡阶段不写 / 实例化前写 / 实例化完成后写 / 实例化后项目侧写），改完靠这条钉住，防止又改回某一处。
ok('flow.yaml 写入时机：五处文档口径一致（开卡不写、实例化完成之后写）', [
  'packages/skill/skills/task-card/SKILL.md',
  'packages/skill/skills/task-card/references/task-format.md',
  'packages/skill/skills/task-card/references/workflows.md',
  'packages/skill/skills/task-card/integrations/state-patch.md',
  'docs/design/design-v3.md',
].every((file) => read(file).includes('实例化完成之后')));
ok('plan: mentions 8 hard invariants', plan.includes('8 硬不变量'));
ok('plan: mentions 9 actions', plan.includes('9 动作表'));
ok('plan: M1.7 mentions measured count', plan.includes('实测 139 项'));

/* 9. Project-side workflows (self-hosting maintenance procedure) */
const maintainSkill = read('workflows/framework-maintain/SKILL.md');
ok('workflows: framework-maintain defines the 7 fixed steps', (maintainSkill.match(/^### S[1-7] /gm) || []).length === 7);
ok('workflows: framework-maintain has the issue-card template', existsSync(join(ROOT, 'workflows/framework-maintain/templates/issue-card.md')));
ok('agents: self-host rule points to the maintenance skill', read('AGENTS.md').includes('workflows/framework-maintain/SKILL.md'));
ok('workflows: local skill installer exists', existsSync(join(ROOT, 'scripts/install-local-skills.mjs')));
ok('workflows: framework-maintain has skill front-matter (name/description)', /^---[\s\S]*?name:\s*framework-maintain[\s\S]*?description:/m.test(maintainSkill));

console.log(`\nPASS ${pass} | FAIL ${fail}`);
if (fail) process.exit(1);
