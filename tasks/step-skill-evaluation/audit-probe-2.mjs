// 审计探针二（S4.4.4 的证据，随卡入库，可重跑）：落盘前校验在「旧卡只改了已完成步骤的文案」时怎么表现。
// 对应审计报告 W8 的 N8。只读源码模块、只写系统临时目录，跑完自己清理；不改仓库里任何文件。
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as tool from '../../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-audit-probe2-'));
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
const ROSTER = '# 结论表\n\n## 清单\n\n| skill | 哈希 | 结论 |\n|---|---|---|\n| dev-feature | abcd | 适用 |\n';

// 场景：已有卡是旧卡，三个步骤都没写 from，S1 已完成。这次只把 S1 文案里的错别字改对，并照规矩重新评估、带上指纹。
// 规则两头：dependency.md §3.4 总规则「已完成的步骤不改编号、不改 from、不挪层级、不调顺序」（没禁改文案）；
// 落盘前校验对「本次新增或改动过的步骤」要求写了 from。
const STEPS = `steps:
  entry: S1
  current: S2
  S1: {next: S2}
  S2: {next: S3}
  S3: {next: end}
`;
const BODY_BASE = `- [x] S1 设计确人
- [ ] S2 改数据结构
- [ ] S3 测试收尾
`;
const BODY_DRAFT = `- [x] S1 设计确认
- [ ] S2 改数据结构
- [ ] S3 测试收尾
`;

const baseText = full('p6', STEPS, BODY_BASE, [OPEN]);
const draftNoRecord = full('p6', STEPS, BODY_DRAFT, [OPEN]);

const d = join(TMP, 'p6');
mkdirSync(d, { recursive: true });
writeFileSync(join(d, 'skill-eval.md'), ROSTER, 'utf8');
// 指纹按最终草稿算：先把不带评估行的草稿写到盘上，取它的勾选框文案，再算。
writeFileSync(join(d, 'task.md'), draftNoRecord, 'utf8');
const stepsOf = (text) => tool.parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)[1]).steps;
const fp = tool.stepsFingerprint(stepsOf(draftNoRecord), tool.checkCard(join(d, 'task.md')).boxes);
const draftText = full('p6', STEPS, BODY_DRAFT, [OPEN, `- 2026-11-25 09:10 | skill 评估 | 已确认 | skill-eval.md | steps=${fp}`]);
writeFileSync(join(d, 'task.md'), draftText, 'utf8');

mkdirSync(join(TMP, 'p6-base'), { recursive: true });
const basePath = join(TMP, 'p6-base', 'task.md');
writeFileSync(basePath, baseText, 'utf8');

const r = tool.preflight(join(d, 'task.md'), { base: basePath, eval: join(d, 'skill-eval.md') });
console.log(`[P6 旧卡只改了已完成步骤 S1 的错别字；评估行与指纹都对] 落盘前校验=${r.ok ? '通过' : '不通过'}`);
for (const p of r.problems) console.log(`  - ${p}`);

// 对照：同一张草稿把 S1 补上 from: task 之后。
const withFrom = draftText.replace('  S1: {next: S2}', '  S1: {from: task, next: S2}');
writeFileSync(join(d, 'task.md'), withFrom, 'utf8');
const fp2 = tool.stepsFingerprint(stepsOf(withFrom), tool.checkCard(join(d, 'task.md')).boxes);
writeFileSync(join(d, 'task.md'), withFrom.replace(`steps=${fp}`, `steps=${fp2}`), 'utf8');
const r2 = tool.preflight(join(d, 'task.md'), { base: basePath, eval: join(d, 'skill-eval.md') });
console.log(`[P6 对照：草稿给 S1 补写 from: task 并重算指纹] 落盘前校验=${r2.ok ? '通过' : '不通过'}`);
for (const p of r2.problems) console.log(`  - ${p}`);

rmSync(TMP, { recursive: true, force: true });
console.log('临时目录已清理');
