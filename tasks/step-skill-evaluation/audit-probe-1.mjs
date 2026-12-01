// 审计探针一（S4.4.4 的证据，随卡入库，可重跑）：对「步骤归属评估」与「路线可达」核对喂对抗性输入，看实际结果。
// 对应审计报告 W1（A、A2、B）、W2（C）、W8 的 N6（D）与 N7（J）、--strict 边界（E）。
// 只读源码模块、只写系统临时目录，跑完自己清理；不改仓库里任何文件。
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as tool from '../../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-audit-probe-'));
const card = (id, text) => {
  const d = join(TMP, id);
  mkdirSync(d, { recursive: true });
  const p = join(d, 'task.md');
  writeFileSync(p, text, 'utf8');
  return p;
};
const full = (id, stepsBlock, stepsBody, history) => `---
id: ${id}
title: 探针 ${id}
status: active
created: 2026-11-25
updated: 2026-11-25
${stepsBlock}---

# 探针 ${id}

## 目标与验收

- [ ] A1 探针

## 已验证事实

- 2026-11-25 探针

## 关键决策

- 2026-11-25 | D1 探针决策

## 步骤清单

${stepsBody}
## 下一步

探针

## Resume 指针

- 做到哪：探针
- 入口：探针
- 暂停原因：无（进行中）

## 执行史

${history.join('\n')}
`;
const OPEN = '- 2026-11-25 09:00 | open | ok | card | -';
const show = (label, r) => {
  const pos = r.warnings.filter((w) => w.includes('路线上'));
  const evalW = r.warnings.filter((w) => !w.includes('路线上'));
  console.log(`\n[${label}] 判定=${r.ok ? '通过' : '拒绝'} issues=${r.issues.length}`);
  console.log(`  路线可达告警：${pos.length ? pos.map((w) => w.replace(/^.*?步骤：/, '步骤：').replace(/。.*$/, '')).join(' ; ') : '（无）'}`);
  console.log(`  其他告警：${evalW.length ? evalW.map((w) => w.slice(0, 46)).join(' ; ') : '（无）'}`);
};

const posSteps = (entryLine) => `steps:
${entryLine}  current: S3
  S1: {from: task, next: S2}
  S2: {from: task, next: S5}
  S5: {from: task, next: S3}
  S3: {from: task, next: S4}
  S4: {from: task, next: end}
`;
const posBody = `- [x] S1 设计
- [x] S2 实现
- [ ] S5 新串进来的一步
- [ ] S3 显示
- [ ] S4 收尾
`;
// A：契约允许任务自有步骤不写 entry。新步骤 S5 串在当前步骤 S3 之前，没勾也没跳过。
show('A 不写 entry（规则期望：告警并点名 S5）', tool.checkCardReport(card('a-no-entry', full('a-no-entry', posSteps(''), posBody, [OPEN]))));
// A2：对照组，同一张卡写上 entry。
show('A2 写了 entry（对照组）', tool.checkCardReport(card('a2-entry', full('a2-entry', posSteps('  entry: S1\n'), posBody, [OPEN]))));

// B：当前步骤之前有一个决策节点；新步骤 S9 串在活分支上、当前步骤之前。
const decSteps = `steps:
  entry: S1
  current: S3
  S1: {from: task, next: S2}
  S2: {from: task, type: decision, decided: D1, branches: [{if: 走乙路, go: S6}, {if: 走甲路, go: S5}]}
  S5: {from: task, skip: D1, next: S3}
  S6: {from: task, next: S9}
  S9: {from: task, next: S3}
  S3: {from: task, next: end}
`;
const decBody = `- [x] S1 设计
- [x] S2 决策
- [ ] S5 甲路（跳过）
- [x] S6 乙路
- [ ] S9 新串进来的一步
- [ ] S3 收尾
`;
const rB = tool.checkCardReport(card('b-decision', full('b-decision', decSteps, decBody, [OPEN])));
show('B 当前步骤之前有决策节点（规则期望：告警并点名 S9）', rB);
if (rB.issues.length) console.log(`  结构问题：${rB.issues.join(' ; ')}`);

// J：评估之后只给一步加了 required（归属没变）。契约 §4.7 第 2 条写的是取四样：编号层级、from、先后、文案。
{
  const jBody = `- [x] S1 准备
- [ ] S2 执行
- [ ] S3 收尾
`;
  const jSteps = (req) => `steps:
  entry: S1
  current: S2
  S1: {from: task, next: S2}
  S2: {from: dev-feature,${req} next: S3}
  S3: {from: task, next: end}
`;
  mkdirSync(join(TMP, 'j-required'), { recursive: true });
  writeFileSync(join(TMP, 'j-required', 'skill-eval.md'), '# 结论表\n\n## 清单\n\n| skill | 哈希 | 结论 |\n|---|---|---|\n| dev-feature | abcd | 适用 |\n', 'utf8');
  const run = (stepsText, history) => tool.checkCardReport(card('j-required', full('j-required', stepsText, jBody, history)));
  const fpBefore = tool.stepsFingerprint(tool.parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(full('j-required', jSteps(' '), jBody, [OPEN]))[1]).steps, run(jSteps(' '), [OPEN]).boxes);
  for (const [label, stepsText] of [['只加 required: true', jSteps(' required: true,')], ['只改文案末尾空格', jSteps(' ').replace('next: S3}', 'next: S3} ')], ['换 from', jSteps(' ').replace('from: dev-feature,', 'from: other-skill,')]]) {
    const r = run(stepsText, [OPEN, `- 2026-11-25 09:10 | skill 评估 | 已确认 | skill-eval.md | steps=${fpBefore}`]);
    const w = r.warnings.filter((x) => x.includes('指纹'));
    console.log(`\n[J 评估之后${label}] 指纹相关告警：${w.length ? w.map((x) => x.slice(0, 22)).join(' ; ') : '（无）'}`);
  }
}

// C：记录里的指纹只写了 1 位十六进制，恰好是真实指纹的第一位。
const cSteps = `steps:
  entry: S1
  current: S2
  S1: {from: task, next: S2}
  S2: {from: dev-feature, next: S3}
  S3: {from: task, next: end}
`;
const cBody = `- [x] S1 准备
- [ ] S2 执行
- [ ] S3 收尾
`;
const p0 = card('c-short-fp', full('c-short-fp', cSteps, cBody, [OPEN]));
const real = tool.stepsFingerprint(tool.parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(full('c-short-fp', cSteps, cBody, [OPEN]))[1]).steps, tool.checkCardReport(p0).boxes);
mkdirSync(join(TMP, 'c-short-fp'), { recursive: true });
writeFileSync(join(TMP, 'c-short-fp', 'skill-eval.md'), '# 结论表\n\n## 清单\n\n| skill | 哈希 | 结论 |\n|---|---|---|\n| dev-feature | abcd | 适用 |\n', 'utf8');
for (const [label, fp] of [['1 位', real.slice(0, 1)], ['4 位', real.slice(0, 4)], ['12 位（正常）', real], ['全对但大小写不同', real.toUpperCase()], ['错误指纹', (real[0] === '0' ? '1' : '0') + real.slice(1)]]) {
  const r = tool.checkCardReport(card('c-short-fp', full('c-short-fp', cSteps, cBody, [OPEN, `- 2026-11-25 09:10 | skill 评估 | 已确认 | skill-eval.md | steps=${fp}`])));
  const w = r.warnings.filter((x) => x.includes('指纹'));
  console.log(`\n[C 记录指纹=${label} → steps=${fp}] 指纹相关告警：${w.length ? w.map((x) => x.slice(0, 40)).join(' ; ') : '（无，视为一致）'}`);
}

// D：动作段的写法。契约写的是「动作段固定写 skill 评估」「动作段等于 skill 评估」。
const rec = (action, result = '已确认') => tool.checkCardReport(card('d-action', full('d-action', cSteps, cBody, [OPEN, `- 2026-11-25 09:10 | ${action} | ${result} | skill-eval.md | steps=${real}`]))).warnings;
mkdirSync(join(TMP, 'd-action'), { recursive: true });
writeFileSync(join(TMP, 'd-action', 'skill-eval.md'), '# 结论表\n\n## 清单\n\n| skill | 哈希 | 结论 |\n|---|---|---|\n| dev-feature | abcd | 适用 |\n', 'utf8');
for (const action of ['skill 评估', '步骤归属评估', 'skill评估', 'skill-eval 评估', 'Skill 评估', 'skill 评估（子代理未返回）', '评估 skill', 'skill 评估通过']) {
  const w = rec(action);
  console.log(`\n[D 动作段=「${action}」] 告警：${w.length ? w.map((x) => x.slice(0, 52)).join(' ; ') : '（无：被当成合法评估记录）'}`);
}
console.log(`\n[D 动作段=「skill 评估（子代理未返回）」结果段=失败] 告警：${rec('skill 评估（子代理未返回）', '失败').map((x) => x.slice(0, 52)).join(' ; ') || '（无）'}`);

// E：--strict 下「路线可达」与「步骤归属」告警升不升级为失败。
const strictA2 = tool.checkCardReport(card('a2-entry', full('a2-entry', posSteps('  entry: S1\n'), posBody, [OPEN])), { strict: true });
console.log(`\n[E --strict：新步骤串在当前步骤之前] 判定=${strictA2.ok ? '通过（只告警）' : '拒绝'}；issues=${strictA2.issues.join(' ; ') || '（无）'}`);

rmSync(TMP, { recursive: true, force: true });
console.log('\n临时目录已清理');
