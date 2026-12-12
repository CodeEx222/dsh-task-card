#!/usr/bin/env node
// `step` 写卡命令的正反例测试（task-format.md §3.9）。
// 零依赖；每个用例在自己的临时卡目录里跑，断言"卡上真的写对了"与"写坏时原文件不动"。
//
// Run: node tests/step-command.mjs

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyStep, buildContext, checkCardReport } from '../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-step-'));
let pass = 0;
let fail = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`PASS ${name}`);
  } else {
    fail += 1;
    failures.push(name);
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function expectThrow(name, fn, includes) {
  try {
    fn();
    fail += 1;
    failures.push(name);
    console.log(`FAIL ${name} — expected an error, got success`);
  } catch (e) {
    const hit = !includes || String(e.message).includes(includes);
    ok(name, hit, e.message);
  }
}

const BASE = (id, { status = 'active', steps, boxes, blocked = '' } = {}) => `---
id: ${id}
title: "测试卡 ${id}"
status: ${status}
category: fix
${blocked}created: 2026-12-01
updated: 2026-12-01
steps:
${steps}
---

# 测试卡 ${id}

## 目标与验收

一句话目标：测试。

- [ ] A1 测试

## 已验证事实

- 2026-12-01 测试

## 关键决策

- 2026-12-01 | D1 测试

## 步骤清单

${boxes}

## 下一步

S1

## Resume 指针

- 做到哪：S1
- 预读：无预读文档
- 入口：S1
- 暂停原因：无（进行中）

## 执行史

- 2026-12-01 10:00 | 开卡 | 成功 | — | —
`;

let seq = 0;
function makeCard({ status = 'active', steps, boxes, blocked = '', raw = null, nl = '\n' } = {}) {
  seq += 1;
  const id = `demo-${seq}`;
  const dir = join(TMP, id);
  mkdirSync(dir);
  const text = raw ?? BASE(id, { status, steps, boxes, blocked });
  const withNl = nl === '\r\n' ? text.replace(/\n/g, '\r\n') : text;
  const file = join(dir, 'task.md');
  writeFileSync(file, withNl, 'utf8');
  return { id, dir, file };
}

const TWO = {
  steps: '  entry: S1\n  current: S1\n  S1: {from: task, required: true, next: S2}\n  S2: {from: task, required: true, next: end}',
  boxes: '- [ ] S1 第一步\n- [ ] S2 第二步',
};

/* 1. 正常推进：勾选、current、执行史、updated 一次写全 */
{
  const { file } = makeCard(TWO);
  const r = applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' });
  const text = readFileSync(file, 'utf8');
  ok('done: returns next current', r.current === 'S2', JSON.stringify(r));
  ok('done: checkbox ticked', /- \[x\] S1/.test(text));
  ok('done: current advanced', /current: S2/.test(text));
  ok('done: updated refreshed', /updated: 2026-12-12/.test(text));
  ok('done: history appended once', (text.match(/步骤 S1 完成/g) ?? []).length === 1);
  ok('done: check passes', checkCardReport(file).issues.length === 0, JSON.stringify(checkCardReport(file).issues));
}

/* 2. 非当前步骤不能直接完成 */
{
  const { file } = makeCard(TWO);
  expectThrow('done: non-current rejected', () => applyStep(file, { action: 'done', node: 'S2', at: '2026-12-12 16:00' }), 'not current');
  ok('done: rejected leaves file unchanged', /current: S1/.test(readFileSync(file, 'utf8')));
}

/* 3. 已勾步骤不能重复完成 */
{
  const { file } = makeCard({
    steps: '  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: task, required: true, next: end}',
    boxes: '- [x] S1 第一步\n- [ ] S2 第二步',
  });
  expectThrow('done: already checked rejected', () => applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' }));
}

/* 4. from 非 task 的步骤必须有证据（gate-rules §2b） */
{
  const { file } = makeCard({
    steps: '  entry: S1\n  current: S1\n  S1: {from: framework-maintain, required: true, next: end}',
    boxes: '- [ ] S1 skill:framework-maintain 步骤',
  });
  expectThrow('done: non-task step without evidence rejected', () => applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' }), '--evidence is required');
  expectThrow('done: evidence without a noun rejected', () => applyStep(file, { action: 'done', node: 'S1', evidence: '做完了', at: '2026-12-12 16:00' }), 'must name');
  const r = applyStep(file, { action: 'done', node: 'S1', evidence: '命令：node tests/run.mjs | exit=0', at: '2026-12-12 16:00' });
  const text = readFileSync(file, 'utf8');
  ok('done: evidence recorded', /\[S1\] 命令：node tests\/run\.mjs \| exit=0/.test(text));
  ok('done: non-task step passes with evidence', r.current === 'end' && checkCardReport(file).issues.length === 0);
}

/* 5. 开工门：blocked/paused 卡不能直接推进 */
{
  const { file } = makeCard({ ...TWO, status: 'blocked', blocked: 'blocked-by: [other-card]\n' });
  expectThrow('done: blocked card rejected', () => applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' }), 'status is blocked');
}

/* 6. 状态转移：blocked → active，Resume 暂停原因同步 */
{
  const { file } = makeCard({ ...TWO, status: 'blocked', blocked: 'blocked-by: [other-card]\n' });
  const r = applyStep(file, { action: 'status', status: 'active', reason: '依赖已完成，用户批准开工', at: '2026-12-12 16:05' });
  const text = readFileSync(file, 'utf8');
  ok('status: blocked→active written', /^status: active$/m.test(text) && r.current === 'S1');
  ok('status: Resume pause reason cleared', /暂停原因：无（进行中）/.test(text));
  ok('status: history marks transition', /状态 blocked→active/.test(text));
}

/* 7. blocked 必须有依赖或原因；done 必须走关单门禁 */
{
  const { file } = makeCard(TWO);
  expectThrow('status: blocked without dependency or reason rejected', () => applyStep(file, { action: 'status', status: 'blocked', at: '2026-12-12 16:00' }), 'requires blocked-by or --reason');
  expectThrow('status: done rejected', () => applyStep(file, { action: 'status', status: 'done', at: '2026-12-12 16:00' }), 'close gate');
}

/* 8. 步骤级阻塞与解除 */
{
  const { file } = makeCard(TWO);
  applyStep(file, { action: 'block', node: 'S1', reason: '等接口文档', at: '2026-12-12 16:00' });
  let text = readFileSync(file, 'utf8');
  ok('block: node gets block key', /S1: \{from: task, required: true, next: S2, block: "等接口文档"\}/.test(text));
  ok('block: check passes', checkCardReport(file).issues.length === 0, JSON.stringify(checkCardReport(file).issues));
  applyStep(file, { action: 'unblock', node: 'S1', reason: '接口文档到了', at: '2026-12-12 16:01' });
  text = readFileSync(file, 'utf8');
  ok('unblock: block key removed', /S1: \{from: task, required: true, next: S2\}/.test(text));
  ok('unblock: history appended', /步骤 S1 解除阻塞/.test(text));
}

/* 9. dry-run 不落盘 */
{
  const { file } = makeCard(TWO);
  const before = readFileSync(file, 'utf8');
  const r = applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00', dryRun: true });
  ok('dry-run: file untouched', readFileSync(file, 'utf8') === before);
  ok('dry-run: preview text has tick', /- \[x\] S1/.test(r.text));
}

/* 10. CRLF 文件保持 CRLF */
{
  const { file } = makeCard({ ...TWO, nl: '\r\n' });
  applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' });
  const buf = readFileSync(file, 'utf8');
  ok('crlf: line endings preserved', buf.includes('\r\n') && !/[^\r]\n/.test(buf));
  ok('crlf: check still passes', checkCardReport(file).issues.length === 0);
}

/* 11. 写后结构不合法时拒绝，原文件不动 */
{
  const broken = BASE('demo-broken', {
    steps: '  entry: S1\n  current: S1\n  S1: {from: task, required: true, next: S2}\n  S2: {from: task, required: true, next: end}',
    boxes: '- [ ] S1 第一步', // 故意漏掉 S2 的 checkbox
  });
  const { file } = makeCard({ raw: broken });
  const before = readFileSync(file, 'utf8');
  expectThrow('invalid write rejected', () => applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' }), 'refused');
  ok('invalid write: original unchanged', readFileSync(file, 'utf8') === before);
}

/* 12. 全部完成：current=end、剩余 0 */
{
  const { file } = makeCard({
    steps: '  entry: S1\n  current: S1\n  S1: {from: task, required: true, next: end}',
    boxes: '- [ ] S1 唯一一步',
  });
  const r = applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' });
  ok('finish: current end', r.current === 'end');
  ok('finish: remaining zero', r.remaining === 0);
  ok('finish: check passes', checkCardReport(file).issues.length === 0);
}

/* 13. start：只移动 current，不勾选 */
{
  const { file } = makeCard({
    steps: '  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: task, required: true, next: end}',
    boxes: '- [ ] S1 第一步\n- [ ] S2 第二步',
  });
  applyStep(file, { action: 'start', node: 'S1', at: '2026-12-12 16:00' });
  const text = readFileSync(file, 'utf8');
  ok('start: current moved', /current: S1/.test(text) && /- \[ \] S1/.test(text));
  ok('start: history appended', /开始步骤 S1/.test(text));
}

/* 14. 阶段步骤收据：执行史 5 段 */
{
  const { file } = makeCard(TWO);
  applyStep(file, { action: 'done', node: 'S1', at: '2026-12-12 16:00' });
  const line = readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.includes('步骤 S1 完成'));
  ok('history: five segments', (line.match(/\|/g) ?? []).length === 4, line);
}
{
  const { file } = makeCard(TWO);
  applyStep(file, { action: 'done', node: 'S1', evidence: '命令：npm test | exit=0', at: '2026-12-12 16:00' });
  const line = readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.includes('步骤 S1 完成'));
  ok('history: pipe in evidence stays five segments', (line.match(/\|/g) ?? []).length === 4, line);
  ok('history: pipe in evidence becomes full-width', line.includes('｜ exit=0'), line);
}

/* 15. check：blocked 但已开工 / 完成记录与 current 不一致（只告警） */
{
  const { file } = makeCard({
    ...TWO,
    status: 'blocked',
    blocked: 'blocked-by: [dep-a]\n',
  });
  const text = readFileSync(file, 'utf8').replace(
    '- 2026-12-01 10:00 | 开卡 | 成功 | — | —',
    '- 2026-12-01 10:00 | 开卡 | 成功 | — | —\n- 2026-12-12 16:10 | 开始步骤 S1 | 用户说继续 | — | —',
  );
  writeFileSync(file, text, 'utf8');
  const r = checkCardReport(file);
  ok('check: blocked but started warns', r.ok && r.warnings.some((w) => w.includes('可能已开工')), JSON.stringify(r.warnings));
}
{
  const { file } = makeCard({
    steps: '  entry: S1\n  current: S3\n  S1: {from: task, required: true, next: S2}\n  S2: {from: task, required: true, next: S3}\n  S3: {from: task, required: true, next: end}',
    boxes: '- [x] S1 第一步\n- [x] S2 第二步\n- [ ] S3 第三步',
  });
  const text = readFileSync(file, 'utf8').replace(
    '- 2026-12-01 10:00 | 开卡 | 成功 | — | —',
    '- 2026-12-01 10:00 | 开卡 | 成功 | — | —\n- 2026-12-12 16:10 | 步骤 S1 完成 | advance S1 → S2 | — | —',
  );
  writeFileSync(file, text, 'utf8');
  const r = checkCardReport(file);
  ok('check: half-written step warns', r.ok && r.warnings.some((w) => w.includes('只写了一半')), JSON.stringify(r.warnings));
}

/* 16. context：blocked 卡的「可解阻塞 / 仍阻塞」（读总账与归档，只读） */
{
  const proj = join(TMP, 'proj');
  mkdirSync(join(proj, 'tasks', 'blocked-card'), { recursive: true });
  writeFileSync(join(proj, 'task-card.config.yml'), 'tasksDir: tasks\n', 'utf8');
  writeFileSync(
    join(proj, 'tasks', 'TASKS.md'),
    '# 任务总账\n\n| id | 标题 | 状态 | 焦点 | blocked-by |\n|----|------|------|:---:|-----------|\n| dep-b | 还没做完 | active | | — |\n',
    'utf8',
  );
  writeFileSync(
    join(proj, 'tasks', 'TASKFINISH.md'),
    '# 任务终态归档表\n\n| id | 标题 | 完成日 | 路径 | 产物去向 |\n|----|------|--------|------|---------|\n| dep-a | 已完成 | 2026-12-01 | tasks/dep-a/ | — |\n',
    'utf8',
  );
  const card = join(proj, 'tasks', 'blocked-card', 'task.md');
  const body = (deps) => `---
id: blocked-card
title: "阻塞卡"
status: blocked
category: fix
blocked-by: [${deps}]
created: 2026-12-01
updated: 2026-12-10
steps:
  entry: S1
  current: S1
  S1: {from: task, required: true, next: end}
---

# 阻塞卡

## 目标与验收

一句话目标：测试。

- [ ] A1 测试

## 已验证事实

- 2026-12-01 测试

## 关键决策

- 2026-12-01 | D1 测试

## 步骤清单

- [ ] S1 一步

## 下一步

S1

## Resume 指针

- 做到哪：S1
- 预读：无预读文档
- 入口：S1
- 暂停原因：等依赖

## 执行史

- 2026-12-10 10:00 | 状态 active→blocked | 等依赖 | — | —
`;
  writeFileSync(card, body('dep-a'), 'utf8');
  const ctx1 = buildContext(card, {}).join('\n');
  ok('context: blocked resolved hint', ctx1.includes('可解阻塞：依赖已全部完成'), ctx1);
  writeFileSync(card, body('dep-b'), 'utf8');
  const ctx2 = buildContext(card, {}).join('\n');
  ok('context: blocked pending hint', ctx2.includes('仍阻塞：等待 dep-b（active）'), ctx2);
}

rmSync(TMP, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) {
  console.log(`failures: ${failures.join('; ')}`);
  process.exit(1);
}
