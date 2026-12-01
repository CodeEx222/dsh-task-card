#!/usr/bin/env node
// Regression tests for the v4.2.1 rules:
//   - entry-first / flow.yaml binding
//   - stage evidence (default WARN, --strict FAIL)
//   - third-party local state files are allowed (not task state)
// Zero dependencies. Run: node tests/entry-evidence.mjs

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkCardReport } from '../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-entry-evidence-'));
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

function writeCard(dir, { flow = null, evidence = null, taskPlan = false } = {}) {
  const taskDir = join(dir, 'tasks', 'demo');
  mkdirSync(taskDir, { recursive: true });
  const evidenceBlock = evidence
    ? `\n## 验证记录\n\n${evidence}\n`
    : '';
  const text = `---
id: demo
title: 演示卡
status: active
created: 2026-11-17
updated: 2026-11-17
steps:
  entry: S1
  current: S3
  S1: {from: task, required: true, next: S2}
  S2: {from: demo-skill, required: true, next: S3}
  S3: {from: task, required: true, next: end}
---

# 演示卡

## 目标与验收
- [x] A1 演示验收

## 已验证事实
- 2026-11-17 演示事实

## 关键决策
- 2026-11-17 | D1 演示决策

## 步骤清单
- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾

## 下一步
收尾

## Resume 指针
- 做到哪：S3
- 入口：收尾
- 暂停原因：无（进行中）

## 执行史
- 2026-11-17 10:00 | 演示 | 成功 | 演示 | —
${evidenceBlock}`;
  const cardPath = join(taskDir, 'task.md');
  writeFileSync(cardPath, text, 'utf8');
  if (evidence && evidence.includes('out/report.html')) {
    mkdirSync(join(taskDir, 'out'), { recursive: true });
    writeFileSync(join(taskDir, 'out', 'report.html'), 'ok\n', 'utf8');
  }
  if (flow !== null) writeFileSync(join(taskDir, 'flow.yaml'), flow, 'utf8');
  if (taskPlan) writeFileSync(join(taskDir, 'task_plan.md'), '# old local state\n', 'utf8');
  return cardPath;
}

function hasWarning(r, needle) {
  return (r.warnings ?? []).some((w) => w.includes(needle));
}

function hasIssue(r, needle) {
  return (r.issues ?? []).some((i) => i.includes(needle));
}

const VALID_FLOW = 'workflow: demo\nkind: skill\nref: demo-skill\ncurrent_stage: S3\n';

try {
  {
    const d = join(TMP, 'valid-no-evidence');
    const p = writeCard(d, { flow: VALID_FLOW });
    const r = checkCardReport(p);
    ok('flow.yaml 合法：无结构 issue', r.issues.length === 0, r.issues.join('; '));
    ok('阶段步骤无证据：默认 WARN', hasWarning(r, '阶段步骤 S2') && hasWarning(r, '没有可核对证据'));
    const s = checkCardReport(p, { strict: true });
    ok('阶段步骤无证据：--strict FAIL', hasIssue(s, '阶段步骤 S2'));
  }

  {
    const d = join(TMP, 'valid-with-evidence');
    const p = writeCard(d, {
      flow: VALID_FLOW,
      evidence: '- [S2] 产物：out/report.html | 命令：node check.js | exit=0 | 验证人：tester',
    });
    const r = checkCardReport(p);
    ok('阶段步骤有证据：不再报无证据', !hasWarning(r, '阶段步骤 S2'));
    ok('阶段步骤有证据：无 issue', r.issues.length === 0, r.issues.join('; '));
  }

  {
    const d = join(TMP, 'placeholder-evidence');
    const p = writeCard(d, {
      flow: VALID_FLOW,
      evidence: '- [S2] 产物：<path> | 命令：<cmd> | exit=<code> | 验证人：<name>',
    });
    const r = checkCardReport(p);
    ok('占位符不算证据：仍 WARN', hasWarning(r, '阶段步骤 S2'));
  }

  {
    const d = join(TMP, 'missing-artifact');
    const p = writeCard(d, {
      flow: VALID_FLOW,
      evidence: '- [S2] 产物：out/missing.html | 命令：node check.js | exit=0 | 验证人：tester',
    });
    const r = checkCardReport(p);
    ok('证据产物不存在：WARN', hasWarning(r, '证据产物不存在'));
  }

  {
    const d = join(TMP, 'dangling-stage');
    const p = writeCard(d, {
      flow: 'workflow: demo\nkind: skill\nref: demo-skill\ncurrent_stage: S99\n',
    });
    const r = checkCardReport(p);
    ok('current_stage 悬空：FAIL', hasIssue(r, 'current_stage S99 is not a step'));
  }

  {
    const d = join(TMP, 'legacy-label');
    const p = writeCard(d, {
      flow: 'workflow: demo\nkind: skill\nref: demo-skill\ncurrent_stage: 阶段 5\n',
    });
    const r = checkCardReport(p);
    ok('current_stage 旧标签：WARN 不 FAIL', hasWarning(r, 'legacy label') && !hasIssue(r, 'legacy label'));
  }

  {
    const d = join(TMP, 'missing-flow-keys');
    const p = writeCard(d, {
      flow: 'current_stage: S3\n',
    });
    const r = checkCardReport(p);
    ok('flow.yaml 缺 workflow/kind/ref：FAIL', hasIssue(r, 'flow.yaml missing workflow') && hasIssue(r, 'flow.yaml missing kind') && hasIssue(r, 'flow.yaml missing ref'));
  }

  {
    const d = join(TMP, 'task-plan-allowed');
    const p = writeCard(d, { flow: VALID_FLOW, taskPlan: true });
    const r = checkCardReport(p);
    ok('第三方 task_plan.md 不再误报为两套状态', !hasIssue(r, 'task_plan') && !hasIssue(r, 'two state'));
    ok('task_plan 与阶段证据 WARN 共存：结构 issue 为 0', r.issues.length === 0, r.issues.join('; '));
  }

  {
    const d = join(TMP, 'no-flow');
    const p = writeCard(d, { flow: null });
    const r = checkCardReport(p);
    ok('无 flow.yaml 也查阶段证据（v4.3：不再以 flow.yaml 为前提）', hasWarning(r, '阶段步骤 S2'));
  }

  {
    const d = join(TMP, 'no-flow-task-plan');
    const p = writeCard(d, { flow: null, taskPlan: true });
    const r = checkCardReport(p);
    ok('无 flow.yaml + task_plan：默认模式允许', r.issues.length === 0, r.issues.join('; '));
  }
} finally {
  rmSync(TMP, { recursive: true, force: true });
}

console.log(`entry-evidence: PASS ${pass} | FAIL ${fail}`);
if (fail > 0) process.exit(1);
