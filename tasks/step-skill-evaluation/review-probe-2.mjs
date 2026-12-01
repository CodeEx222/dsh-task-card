// 复核探针二（S6.3 任务所有者的独立验证，随卡入库，可重跑）：复审补查看出的 N-01、N-02、N-03，
// 第二轮修复后由任务所有者亲手各造一张卡跑一遍。对应 recheck-after-fix.md §3。
// 只读源码模块、只写系统临时目录，跑完自己清理；不改仓库里任何文件。
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as tool from '../../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-review-probe2-'));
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
const ROSTER = '# 步骤归属评估结论表\n\n## 清单\n\n| skill | 说明文件的哈希 | 结论 |\n|---|---|---|\n| dev-feature | abcd | 适用 |\n';
const show = (label, r) => {
  console.log(`\n[${label}]`);
  console.log(`  落盘前校验：${r.pf.ok ? '通过' : '不通过'}${r.pf.problems.length ? `\n    - ${r.pf.problems.join('\n    - ')}` : ''}`);
  const w = r.pf.warnings.filter((x) => x.includes('路线上'));
  console.log(`  位置告警：${w.length ? w.map((x) => x.replace(/^.*?步骤：/, '步骤：').replace(/。.*$/, '')).join(' ; ') : '（无）'}`);
  console.log(`  提示：${r.pf.notes.length ? r.pf.notes.map((x) => x.slice(0, 44)).join(' ; ') : '（无）'}`);
  const lost = r.pf.warnings.filter((x) => x.includes('结论表找不到'));
  console.log(`  "结论表找不到"告警：${lost.length ? '有' : '无'}`);
};
/** baseSteps/baseBody = 磁盘上的现有卡；草稿带合法评估行（指纹按草稿算）和结论表。 */
function scene(name, baseSteps, baseBody, draftSteps, draftBody, { evalElsewhere = false } = {}) {
  const d = join(TMP, name);
  mkdirSync(d, { recursive: true });
  const roster = join(d, 'skill-eval.md');
  writeFileSync(roster, ROSTER, 'utf8');
  const draftNoRecord = full(name, draftSteps, draftBody, [OPEN]);
  writeFileSync(join(d, 'task.md'), draftNoRecord, 'utf8');
  const fp = tool.stepsFingerprint(tool.parseYaml(draftSteps).steps, tool.checkCard(join(d, 'task.md')).boxes);
  writeFileSync(join(d, 'task.md'), full(name, draftSteps, draftBody, [OPEN, `- 2026-11-25 09:10 | skill 评估 | 已确认 | skill-eval.md | steps=${fp}`]), 'utf8');
  const bd = join(TMP, `${name}-base`);
  mkdirSync(bd, { recursive: true });
  const basePath = join(bd, 'task.md');
  writeFileSync(basePath, full(name, baseSteps, draftBody === baseBody ? baseBody : baseBody, [OPEN]), 'utf8');
  const options = { base: basePath };
  if (evalElsewhere) options.eval = join(TMP, 'elsewhere', 'skill-eval.md');
  return { pf: tool.preflight(join(d, 'task.md'), options) };
}
const S = (...lines) => `steps:\n  entry: S1\n${lines.join('\n')}\n`;
const base = S('  current: S3', '  S1: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}');
const baseBody = '- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 显示\n- [ ] S4 收尾';

// N-01：返工 S1（后面还有已勾的 S2），下挂一层、两层子步骤。
show('N-01a 返工 S1（后面有已勾的 S2），下挂 S1.1', scene('n01a', base, baseBody,
  S('  current: S1.1', '  S1: {from: task, next: S1.1}', '  S1.1: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}'),
  '- [ ] S1 设计\n  - [ ] S1.1 补做设计的一部分\n- [x] S2 实现\n- [ ] S3 显示\n- [ ] S4 收尾'));
show('N-01b 返工 S1，下挂 S1.1、S1.2 两层', scene('n01b', base, baseBody,
  S('  current: S1.1', '  S1: {from: task, next: S1.1}', '  S1.1: {from: task, next: S1.2}', '  S1.2: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}'),
  '- [ ] S1 设计\n  - [ ] S1.1 补做一\n  - [ ] S1.2 补做二\n- [x] S2 实现\n- [ ] S3 显示\n- [ ] S4 收尾'));

// N-02：标了跳过的新阶段步骤 S9 放在两个已勾步骤 S1、S2 之间。
show('N-02 标了跳过的 S9 放在已勾的 S1 与 S2 之间', scene('n02', base, baseBody,
  S('  current: S3', '  S1: {from: task, next: S9}', '  S9: {from: task, skip: D1, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}'),
  '- [x] S1 设计\n- [ ] S9 某个阶段\n- [x] S2 实现\n- [ ] S3 显示\n- [ ] S4 收尾'));

// 对照：没标跳过的新步骤夹在两个已勾步骤之间——不拦，但有位置告警；把已勾的 S2 挪到 S1 前面——拦。
show('对照 a：没标跳过的 S9 夹在已勾的 S1 与 S2 之间', scene('ctl-a', base, baseBody,
  S('  current: S3', '  S1: {from: task, next: S9}', '  S9: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}'),
  '- [x] S1 设计\n- [ ] S9 新插的一步\n- [x] S2 实现\n- [ ] S3 显示\n- [ ] S4 收尾'));
show('对照 b：已勾的 S2 挪到 S1 前面', scene('ctl-b', base, baseBody,
  S('  entry: S2', '  current: S3', '  S2: {from: task, next: S1}', '  S1: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}'),
  '- [x] S2 实现\n- [x] S1 设计\n- [ ] S3 显示\n- [ ] S4 收尾'));

// N-03：用 --eval 指定别处的结论表。
mkdirSync(join(TMP, 'elsewhere'), { recursive: true });
writeFileSync(join(TMP, 'elsewhere', 'skill-eval.md'), ROSTER, 'utf8');
show('N-03 用 --eval 指定别处的结论表（步骤没动）', scene('n03', base, baseBody, base, baseBody, { evalElsewhere: true }));

rmSync(TMP, { recursive: true, force: true });
console.log('\n临时目录已清理');
