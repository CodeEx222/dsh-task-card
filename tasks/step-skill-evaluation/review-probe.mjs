// 复核探针（S4.5 任务所有者的独立验证，随卡入库，可重跑）：独立复审报了几条"实现放行/口径不一"，
// 任务所有者不能只信回执，亲手把它们各造一张卡跑一遍。对应 independent-review.md 的 I-03、I-04、I-05、I-07、I-20。
// 只读源码模块、只写系统临时目录，跑完自己清理；不改仓库里任何文件。
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as tool from '../../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-review-probe-'));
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
const rosterText = (names) => `# 步骤归属评估结论表\n\n## 清单（本次评估用的全部 skill）\n\n| skill | 说明文件的哈希 | 结论 |\n|---|---|---|\n${names.map((n) => `| ${n} | abcd | 适用 |`).join('\n')}\n`;
const show = (label, r) => {
  console.log(`\n[${label}]`);
  if (r.pf) console.log(`  落盘前校验：${r.pf.ok ? '通过' : '不通过'}${r.pf.problems.length ? `\n    - ${r.pf.problems.join('\n    - ')}` : ''}`);
  console.log(`  落盘后核对：${r.ck.ok ? '通过' : '拒绝'}；告警 ${r.ck.warnings.length ? `\n    - ${r.ck.warnings.join('\n    - ')}` : '（无）'}`);
};
/** base = 磁盘上的现有卡；draft = 准备写下去的整张卡。草稿里带合法评估行（指纹按草稿算）和结论表。 */
function scene(name, baseSteps, baseBody, draftSteps, draftBody, { evalResult = '已确认', rosterNames = ['dev-feature'], allowSkills = [] } = {}) {
  const d = join(TMP, name);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, 'skill-eval.md'), rosterText(rosterNames), 'utf8');
  const skipped = evalResult.startsWith('跳过');
  const draftNoRecord = full(name, draftSteps, draftBody, [OPEN]);
  writeFileSync(join(d, 'task.md'), draftNoRecord, 'utf8');
  const fp = tool.stepsFingerprint(tool.parseYaml(draftSteps).steps, tool.checkCard(join(d, 'task.md')).boxes);
  const hist = [OPEN, `- 2026-11-25 09:10 | skill 评估 | ${evalResult} | ${skipped ? '—' : 'skill-eval.md'} | ${skipped ? '—' : `steps=${fp}`}`];
  writeFileSync(join(d, 'task.md'), full(name, draftSteps, draftBody, hist), 'utf8');
  const options = { eval: join(d, 'skill-eval.md'), allowSkills };
  if (baseSteps) {
    const bd = join(TMP, `${name}-base`);
    mkdirSync(bd, { recursive: true });
    writeFileSync(join(bd, 'task.md'), full(name, baseSteps, baseBody, [OPEN]), 'utf8');
    options.base = join(bd, 'task.md');
  }
  return { pf: tool.preflight(join(d, 'task.md'), options), ck: tool.checkCardReport(join(d, 'task.md')) };
}
const S = (...lines) => `steps:\n  entry: S1\n${lines.join('\n')}\n`;

// I-03：用户在审核时点名了一个清单外的 skill。落盘前用 --allow-skill 放行，结论表清单里没补它。
show('I-03 点名的 skill 靠 --allow-skill 落盘，结论表清单没补 → 落盘后', scene(
  'i03',
  S('  current: S2', '  S1: {from: task, next: S2}', '  S2: {from: dev-feature, next: S3}', '  S3: {from: task, next: end}'),
  '- [x] S1 准备\n- [ ] S2 执行\n- [ ] S3 收尾',
  S('  current: S2', '  S1: {from: task, next: S2}', '  S2: {from: dev-feature, next: S3}', '  S3: {from: user-named, next: end}'),
  '- [x] S1 准备\n- [ ] S2 执行\n- [ ] S3 收尾',
  { rosterNames: ['dev-feature'], allowSkills: ['user-named'] },
));

// I-04：现有卡里已勾的 S1 被动了（改 from / 调顺序 / 改文案），草稿其余合规。
const base404 = S('  current: S2', '  S1: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: end}');
const body404 = '- [x] S1 设计\n- [ ] S2 实现\n- [ ] S3 收尾';
show('I-04a 已勾的 S1 的 from 被改成 dev-feature', scene('i04a', base404, body404,
  S('  current: S2', '  S1: {from: dev-feature, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: end}'), body404));
show('I-04b 已勾的 S1 的文案被改', scene('i04b', base404, body404,
  base404, '- [x] S1 设计（被改过）\n- [ ] S2 实现\n- [ ] S3 收尾'));
show('I-04c 已勾的 S1 的后继被换（顺序被调）', scene('i04c', base404, body404,
  S('  current: S2', '  S1: {from: task, next: S3}', '  S2: {from: task, next: end}', '  S3: {from: task, next: S2}'),
  '- [x] S1 设计\n- [ ] S2 实现\n- [ ] S3 收尾'));

// I-05：旧卡的步骤都没写 from。这次在 S2 和 S3 之间插一步 S9（对照组：追加到末尾）。
const noFrom = S('  current: S2', '  S1: {next: S2}', '  S2: {next: S3}', '  S3: {next: end}');
const noFromBody = '- [x] S1 设计\n- [ ] S2 实现\n- [ ] S3 收尾';
show('I-05 在 S2 与 S3 之间插入 S9（前后两步都没写 from）', scene('i05', noFrom, noFromBody,
  S('  current: S2', '  S1: {next: S2}', '  S2: {next: S9}', '  S9: {from: task, next: S3}', '  S3: {next: end}'),
  '- [x] S1 设计\n- [ ] S2 实现\n- [ ] S9 新插的一步\n- [ ] S3 收尾'));
show('I-05 对照：S4 追加到末尾', scene('i05b', noFrom, noFromBody,
  S('  current: S2', '  S1: {next: S2}', '  S2: {next: S3}', '  S3: {next: S4}', '  S4: {from: task, next: end}'),
  '- [x] S1 设计\n- [ ] S2 实现\n- [ ] S3 收尾\n- [ ] S4 新加的一步'));

// I-07：最新评估行是"跳过（用户决定）"，之后加了一步，没有重新评估。定稿 §10：这种卡加步骤照常评估。
show('I-07 「跳过（用户决定）」的卡加了一步 S4，没重评', scene('i07',
  S('  current: S3', '  S1: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: end}'),
  '- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 收尾',
  S('  current: S3', '  S1: {from: task, next: S2}', '  S2: {from: task, next: S3}', '  S3: {from: task, next: S4}', '  S4: {from: task, next: end}'),
  '- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 收尾\n- [ ] S4 新加的一步',
  { evalResult: '跳过（用户决定）' }));

// I-20：新卡有一步没写 from。落盘前会拦；落盘后呢？
show('I-20 新卡 S2 没写 from（落盘前 → 落盘后）', scene('i20', null, '',
  S('  current: S1', '  S1: {from: task, next: S2}', '  S2: {next: S3}', '  S3: {from: task, next: end}'),
  '- [ ] S1 准备\n- [ ] S2 执行\n- [ ] S3 收尾'));

rmSync(TMP, { recursive: true, force: true });
console.log('\n临时目录已清理');
