#!/usr/bin/env node
// S5: decoupling self-check (design-v3 §3.5⑤ 三题自检).
// Runs on a throwaway copy of examples/ so repository data is never touched.
//
//   ① 删掉全部工作流定义，核心仍能跑
//   ② 新增 1 个工作流定义，核心 0 改动
//   ③ 工作流改名/升版不产生脏数据（旧实例不被改写、过期 fail-closed、重新钉版可恢复）
//
// Run: node tests/decouple.mjs

import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { advance, checkCard, instantiate, nextCandidates, reconcile, skillHashDir } from '../packages/skill/bin/instantiate-skeleton.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'task-card-decouple-'));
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
function expectThrow(name, fn, needle) {
  try {
    fn();
    ok(name, false, 'expected an error, got success');
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    ok(name, needle ? msg.includes(needle) : true, msg);
  }
}

/** Recursive file list (relative POSIX paths), sorted. Directories are excluded. */
function walkFiles(dir, base = dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const abs = join(dir, name);
    const st = statSync(abs);
    if (st.isDirectory()) walkFiles(abs, base, out);
    else if (st.isFile()) out.push(relative(base, abs).split('\\').join('/'));
  }
  return out.sort();
}
function fingerprint(dir) {
  const h = createHash('sha256');
  const files = walkFiles(dir);
  for (const rel of files) h.update(rel).update(readFileSync(join(dir, rel)));
  return { hash: h.digest('hex'), count: files.length };
}

const cardIds = ['login-page', 'db-survey', 'import-batch', 'docs-site', 'api-limit', 'deploy-check', 'perf-tune', 'report-gen', 'repo-init', 'ci-setup', 'design-r1', 'old-idea'];

// --- ① remove every workflow definition; core still runs -------------------
const t1 = join(TMP, 'no-workflow');
cpSync(join(ROOT, 'examples'), t1, { recursive: true });
rmSync(join(t1, 'workflows'), { recursive: true, force: true });
rmSync(join(t1, 'demo-tasks/.workflow-data'), { recursive: true, force: true });
let removedFlows = 0;
for (const rel of walkFiles(join(t1, 'demo-tasks'))) {
  if (rel.endsWith('flow.yaml')) {
    rmSync(join(t1, 'demo-tasks', rel), { force: true });
    removedFlows += 1;
  }
}
ok('① 前置：确实删除了工作流绑定（≥1 个 flow.yaml 与 .workflow-data）', removedFlows >= 2, `removed=${removedFlows}`);
ok(
  '① 删工作流定义：12 张卡仍可解析（2 legacy SKIP，其余 0 issue）',
  (() => {
    const rs = cardIds.map((id) => checkCard(join(t1, 'demo-tasks', id, 'task.md')));
    return rs.length === 12 && rs.filter((r) => r.legacy).length === 2 && rs.filter((r) => !r.legacy).every((r) => r.issues.length === 0);
  })(),
);
// "核心仍能跑"的更强口径：删掉数据层后核心函数仍可用；仅骨架实例化按预期不可用（fail-closed，属构造性预期）
expectThrow('① 无骨架时实例化按预期不可用（构造性预期，非核心依赖）', () =>
  instantiate({ skeletonPath: join(t1, 'demo-tasks/.workflow-data/workflow-a.skeleton.md'), skillDir: join(ROOT, 'examples/workflows/workflow-a') }), 'ENOENT');
const t1Card = checkCard(join(t1, 'demo-tasks/login-page/task.md'));
const t1Tasks = [
  { id: 'login-page', status: 'active', blockedBy: [], focus: '★' },
  { id: 'api-limit', status: 'active', blockedBy: ['login-page'] },
  { id: 'db-survey', status: 'done', blockedBy: [] },
];
const t1Candidates = nextCandidates(t1Tasks);
const t1Advance = advance({ current: 'S1', S1: { next: 'S2' }, S2: { next: 'end' } }, [], { type: 'complete', node: 'S1' });
const t1Reconcile = reconcile({ current: 'S2', S1: {}, S2: {} }, ['S1'], { S2: 'artifact' });
ok(
  '① 无工作流时 check/候选/推进/对账全部可用（核心 0 依赖工作流数据）',
  t1Card.issues.length === 0 &&
    JSON.stringify(t1Candidates) === JSON.stringify(['login-page']) &&
    t1Advance.current === 'S2' &&
    t1Reconcile.some((a) => a.rule === 'R2'),
);

// --- ② add a brand-new workflow definition; core files untouched ----------
const coreBefore = fingerprint(join(ROOT, 'packages'));
ok('② 前置：核心文件集非空（防止恒真）', coreBefore.count >= 3, `count=${coreBefore.count}`);

const t2 = join(TMP, 'new-workflow');
cpSync(join(ROOT, 'examples'), t2, { recursive: true });
const wcSkillDir = join(t2, 'workflows/workflow-c');
mkdirSync(wcSkillDir, { recursive: true });
writeFileSync(join(wcSkillDir, 'SKILL.md'), '---\nname: workflow-c\ndescription: 新增示例流程\n---\n\n1. 只有一步：完成即可。\n', 'utf8');
const wcHash = skillHashDir(wcSkillDir);
const wcSkeleton = join(t2, 'demo-tasks/.workflow-data/workflow-c.skeleton.md');
writeFileSync(
  wcSkeleton,
  `---\nkind: skeleton\nsource: {skill: workflow-c, hash: ${wcHash.slice(0, 12)}}\nworkflow: workflow-c\nsteps:\n  entry: S1\n  S1: {required: true, next: end}\n---\n\n# workflow-c 骨架\n\n## 步骤清单（模板）\n\n- [ ] S1 新流程步骤\n`,
  'utf8',
);
const c1 = instantiate({ skeletonPath: wcSkeleton, skillDir: wcSkillDir });
ok('② 新增工作流：实例化成功且来源可追溯', c1.yaml.includes(`source: workflow-c@${wcHash.slice(0, 12)}`) && c1.boxes.length === 1);
const coreAfter = fingerprint(join(ROOT, 'packages'));
ok('② 核心 0 改动（packages/ 递归指纹 + 文件数一致）', coreBefore.hash === coreAfter.hash && coreBefore.count === coreAfter.count, `${coreBefore.count} vs ${coreAfter.count}`);
ok('② 加入新工作流后原有 12 张卡仍全部可解析', cardIds.map((id) => checkCard(join(t2, 'demo-tasks', id, 'task.md'))).filter((r) => !r.legacy).every((r) => r.issues.length === 0));

// --- ③ rename / version bump: no dirty data -------------------------------
const oldCardPath = join(t2, 'demo-tasks/import-batch/task.md');
const oldCardBefore = readFileSync(oldCardPath);
const renamedSkeleton = join(t2, 'demo-tasks/.workflow-data/workflow-c2.skeleton.md');
writeFileSync(renamedSkeleton, readFileSync(wcSkeleton, 'utf8').replace('workflow: workflow-c', 'workflow: workflow-c2'), 'utf8');
const c2 = instantiate({ skeletonPath: renamedSkeleton, skillDir: wcSkillDir });
ok('③ 改名：新实例写新名字，来源仍钉同一 skill 版本', c2.yaml.includes('workflow-c2@'));

writeFileSync(join(wcSkillDir, 'SKILL.md'), `${readFileSync(join(wcSkillDir, 'SKILL.md'), 'utf8')}\n1. 版本 2：新增一步说明。\n`, 'utf8');
const wcHash2 = skillHashDir(wcSkillDir);
expectThrow('③ 升版：旧骨架（旧钉版）实例化被 fail-closed 拒绝', () => instantiate({ skeletonPath: wcSkeleton, skillDir: wcSkillDir }), 'stale skeleton');
const v2Skeleton = wcSkeleton.replace('.skeleton.md', '.v2.skeleton.md');
writeFileSync(v2Skeleton, readFileSync(wcSkeleton, 'utf8').replace(wcHash.slice(0, 12), wcHash2.slice(0, 12)), 'utf8');
const repinned = instantiate({ skeletonPath: v2Skeleton, skillDir: wcSkillDir });
ok('③ 重新钉版后可继续实例化', repinned.yaml.includes(`workflow-c@${wcHash2.slice(0, 12)}`));
ok('③ 旧卡文件未被改写（字节一致）', Buffer.compare(readFileSync(oldCardPath), oldCardBefore) === 0);
const coreAfter3 = fingerprint(join(ROOT, 'packages'));
ok('③ 改名/升版未改动核心（递归指纹一致）', coreAfter3.hash === coreBefore.hash && coreAfter3.count === coreBefore.count);

rmSync(TMP, { recursive: true, force: true });

console.log(`\nPASS ${pass} | FAIL ${fail}`);
if (fail) process.exit(1);
