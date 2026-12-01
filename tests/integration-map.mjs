#!/usr/bin/env node
// Regression tests for integration map / brief.
// Run: node tests/integration-map.mjs

import { buildIntegrationBrief, buildIntegrationSteps, parseIntegrationMap } from '../packages/skill/bin/instantiate-skeleton.mjs';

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

const VALID = `skill: demo-skill
workflow: feature
stages:
  - id: S10
    name: 阶段 5 审阅
    evidence:
      - type: file
        path: docs/review.html
      - type: command
        run: node check.js
        expect: exit=0
      - type: user
        note: 用户点头
  - id: S11
    name: 交付
    evidence:
      - type: file
        path: reports/delivery.md
`;

{
  const r = parseIntegrationMap(VALID);
  ok('合法映射：无 issue', r.issues.length === 0, r.issues.join('; '));
  ok('合法映射：skill/workflow', r.map?.skill === 'demo-skill' && r.map?.workflow === 'feature');
  ok('合法映射：两个阶段', r.map?.stages.length === 2);
  ok('合法映射：证据类型齐全', r.map?.stages[0].evidence.length === 3);
}

{
  const r = parseIntegrationMap('workflow: feature\nstages: []\n');
  ok('缺 skill：报错', r.issues.some((i) => i.includes('missing skill')));
  ok('空 stages：报错', r.issues.some((i) => i.includes('non-empty stages')));
}

{
  const r = parseIntegrationMap('skill: x\nstages:\n  - id: S1\n    name: a\n    evidence: [{type: file, path: a.md}]\n  - id: S1\n    name: b\n    evidence: [{type: file, path: b.md}]\n');
  ok('重复 stage id：报错', r.issues.some((i) => i.includes('duplicate: S1')));
}

{
  const r = parseIntegrationMap('skill: x\nstages:\n  - id: bad\n    name: a\n    evidence: [{type: file, path: a.md}]\n');
  ok('非法 stage id：报错', r.issues.some((i) => i.includes('must look like S')));
}

{
  const r = parseIntegrationMap('skill: x\nstages:\n  - id: S1\n    name: a\n    evidence: [{type: command}]\n');
  ok('缺 command.run：报错', r.issues.some((i) => i.includes('run required')));
}

{
  const r = parseIntegrationMap('skill: x\nstages:\n  - id: S1\n    name: a\n    evidence: [{type: wat}]\n');
  ok('非法 evidence.type：报错', r.issues.some((i) => i.includes('file|command|user')));
}

{
  const r = parseIntegrationMap('skill: x\nstages:\n  - id: S1\n    name: a\n    evidence: [{type: file, path: "<module>.md"}]\n');
  ok('占位符：给 WARN 不报错', r.issues.length === 0 && r.warnings.some((w) => w.includes('placeholder')));
}

{
  const r = parseIntegrationMap(VALID);
  const { steps, boxes } = buildIntegrationSteps(r.map);
  ok('步骤生成：S10.next=S11', steps.S10.next === 'S11');
  ok('步骤生成：S11.next=end', steps.S11.next === 'end');
  ok('步骤生成：from=skill', steps.S10.from === 'demo-skill');
  ok('步骤生成：checkbox 两条', boxes.length === 2 && boxes[0].startsWith('- [ ] S10'));
}

{
  const r = parseIntegrationMap(VALID);
  const brief = buildIntegrationBrief(r.map, {
    id: 'demo', title: '演示卡', path: 'tasks/demo/task.md', current: 'S10',
  });
  ok('brief：任务与卡', brief.includes('demo / 演示卡') && brief.includes('tasks/demo/task.md'));
  ok('brief：当前步骤证据', brief.includes('S10') && brief.includes('docs/review.html'));
  ok('brief：禁止写卡', brief.includes('不要写卡'));
  ok('brief：回执后所有者动作', brief.includes('回执后') && brief.includes('勾选当前阶段步骤') && brief.includes('不进入下一阶段'));
}

{
  const r = parseIntegrationMap(VALID);
  const brief = buildIntegrationBrief(r.map, {
    id: 'demo', title: '演示卡', path: 'tasks/demo/task.md', current: 'S99',
  });
  ok('brief：步骤不在映射时告警', brief.includes('不在映射阶段中'));
}

{
  const r = parseIntegrationMap(VALID);
  const brief = buildIntegrationBrief(r.map, null);
  ok('brief 无卡：占位符 + 全部阶段', brief.includes('<id> / <title>') && brief.includes('S11'));
}

console.log(`integration-map: PASS ${pass} | FAIL ${fail}`);
if (fail > 0) process.exit(1);
