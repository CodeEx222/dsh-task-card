#!/usr/bin/env node
// Blind acceptance packet builder.
//
// Why: the author must not be both athlete and referee. This script produces a
// self-contained "judge packet" containing ONLY:
//   - the public contract (what the tool is supposed to do),
//   - black-box cases (inputs + what action was invoked),
//   - the actual observed results (captured from the real public functions).
// A separate, context-free agent is pointed at this directory and asked to grade
// each case against the contract. It never sees our test suite, git history, or
// implementation source.
//
// Note: this sandbox forbids child-process stdout capture, so observations are
// recorded through the tool's public entry points (check/advance/verify/...).
// The packet documents that explicitly for the judge.
//
// Run: node tests/blind/build.mjs  (prints the packet path)

import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as tool from '../../packages/skill/bin/instantiate-skeleton.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SKILL = join(ROOT, 'packages/skill/skills/task-card');
const CONTRACT = join(SKILL, 'references/task-format.md');
const TEMPLATE = join(SKILL, 'templates/skeleton.md');
const GOOD_SKILL = join(ROOT, 'examples/scenarios/02-skill-workflow/workflows/flow-simple');

const PACKET = mkdtempSync(join(tmpdir(), 'task-card-blind-'));
const CASES = join(PACKET, 'cases');
mkdirSync(join(PACKET, 'contract'), { recursive: true });
copyFileSync(CONTRACT, join(PACKET, 'contract/task-format.md'));
// v4.3 起的用例还要判"加步骤的位置"和"恢复摘要"，依据在这两份规则文件里，一并带给判卷人。
copyFileSync(join(SKILL, 'references/dependency.md'), join(PACKET, 'contract/dependency.md'));
copyFileSync(join(SKILL, 'references/recovery.md'), join(PACKET, 'contract/recovery.md'));
// 12 号（回执只能对当前步骤记账）的依据在 delegation.md 的记账映射里；第一次判卷没带，判卷人判不了。
copyFileSync(join(SKILL, 'references/delegation.md'), join(PACKET, 'contract/delegation.md'));
// 32、33 号（证据行里的产物该怎么写）的依据在门禁规则的「阶段证据门禁」里，一并带给判卷人。
copyFileSync(join(SKILL, 'references/gate-rules.md'), join(PACKET, 'contract/gate-rules.md'));

function write(rel, text) {
  const p = join(PACKET, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text, 'utf8');
}

function addCase(id, description, inputFiles, observations) {
  for (const [rel, text] of Object.entries(inputFiles)) write(join('cases', id, 'input', rel), text);
  write(join('cases', id, 'description.md'), description);
  const blocks = observations.map((o) => `### 调用：${o.label}\n${String(o.run()).trim()}\n`);
  write(join('cases', id, 'observed.txt'), blocks.join('\n'));
}

const cardText = (id, stepsBlock, body) => `---
id: ${id}
title: 测试卡 ${id}
status: active
created: 2026-11-12
updated: 2026-11-12
${stepsBlock}
---

# 测试卡 ${id}

${body}
`;
const steps = (nodes, current) => `steps:
  entry: S1
  current: ${current}
${nodes}`;
const boxes = (ids) => ids.map((id) => `- [ ] ${id} 步骤说明`).join('\n');

/* --------------------------- observability --------------------------- */

/** Write input files in the packet, run a public action, and render the result. */
function cardFile(caseId, text, fileName = 'task.md') {
  const p = join(CASES, caseId, fileName);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text, 'utf8');
  return p;
}

function renderReport(r) {
  return `判定：${r.ok ? '通过 (PASS)' : '拒绝 (FAIL)'}\nlegacy: ${Boolean(r.legacy)}\n问题列表：${JSON.stringify(r.issues, null, 2)}\n告警列表：${JSON.stringify(r.warnings, null, 2)}`;
}

function checkResult(caseId, text) {
  const p = cardFile(caseId, text);
  return renderReport(tool.checkCardReport(p));
}

function advanceResult(caseId, text, event) {
  const p = cardFile(caseId, text);
  const { body } = (() => {
    const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?([\s\S]*)$/.exec(text);
    return { body: m ? m[1] : '' };
  })();
  const checked = [];
  for (const line of body.split(/\r?\n/)) {
    const m = /^\s*-\s*\[[xX]\]\s+(S[0-9A-Za-z_.]*)\s+/.exec(line);
    if (m) checked.push(m[1]);
  }
  const fm = tool.parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)[1]);
  try {
    const r = tool.advance(fm.steps, checked, event);
    return `判定：接受 (accepted)\n动作：${r.action}\ncurrent: ${r.current}\n已勾选：${JSON.stringify(r.checked)}`;
  } catch (e) {
    return `判定：拒绝 (rejected)\n错误：${e.message}`;
  }
}

function closedRun(text) {
  let st = tool.parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)[1]).steps;
  let ck = [];
  const trail = [];
  try {
    for (let i = 0; i < 30 && st.current !== 'end'; i += 1) {
      const from = st.current;
      const r = tool.advance(st, ck, { type: 'complete', node: st.current });
      trail.push(`${from}->${r.current}`);
      st = r.steps;
      ck = r.checked;
    }
  } catch (e) {
    return `判定：推进中断\n路径：${trail.join(' ')}\n错误：${e.message}`;
  }
  return `判定：${st.current === 'end' ? '推进到结束' : '未结束'}\n路径：${trail.join(' ')}\nfinal current: ${st.current}`;
}

/* ------------------------------- cases ------------------------------- */

addCase(
  '01-valid-linear',
  '输入：格式合法的线性任务卡（S1→S2→S3→end，均未完成，current=S1）。\n执行：结构检查。\n期望（由契约推导）：通过。',
  {},
  [{ label: 'check 01-valid-linear', run: () => checkResult('01-valid-linear', cardText('01-valid-linear', steps('  S1: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}', 'S1'), `## 步骤清单\n\n${boxes(['S1', 'S2', 'S3'])}`)) }],
);

addCase(
  '02-missing-next',
  '输入：普通步骤 S2 没写 `next`（没说明下一步去哪）。\n执行：结构检查；再尝试推进（完成当前步 S2）。\n期望：结构检查必须报"缺 next"；完成 S2 时也必须拒绝（不得静默当作结束）。',
  {},
  [
    { label: 'check 02', run: () => checkResult('02-missing-next', cardText('02-missing-next', steps('  S1: {from: task, next: S2}\n  S2: {from: task}', 'S2'), `## 步骤清单\n\n${boxes(['S1', 'S2'])}`)) },
    { label: 'advance S2', run: () => advanceResult('02-missing-next', cardText('02-missing-next', steps('  S1: {from: task, next: S2}\n  S2: {from: task}', 'S2'), `## 步骤清单\n\n${boxes(['S1', 'S2'])}`), { type: 'complete', node: 'S2' }) },
  ],
);

const decisionSteps = (liveA, liveB) => steps(
  `  S1: {from: task, next: S2}
  S2: {from: task, type: decision, decided: D1, branches: [{go: S3, if: A}, {go: S4, if: B}]}
  S3: {from: task, next: end${liveA ? '}' : ', skip: D1}'}
  S4: {from: task, next: end${liveB ? '}' : ', skip: D1}'}`,
  'S1',
);
addCase(
  '03-decision-both-live',
  '输入：岔路口 S2 的两个分支（S3、S4）都未被标记跳过。\n执行：结构检查。\n期望：失败（岔路口必须恰好 1 条可走分支）。',
  {},
  [{ label: 'check 03', run: () => checkResult('03-decision-both-live', cardText('03-decision-both-live', decisionSteps(true, true), `## 步骤清单\n\n${boxes(['S1', 'S2', 'S3', 'S4'])}`)) }],
);
addCase(
  '04-decision-both-skip',
  '输入：岔路口 S2 的两个分支都被标记跳过。\n执行：结构检查。\n期望：失败（0 条可走分支）。',
  {},
  [{ label: 'check 04', run: () => checkResult('04-decision-both-skip', cardText('04-decision-both-skip', decisionSteps(false, false), `## 步骤清单\n\n${boxes(['S1', 'S2', 'S3', 'S4'])}`)) }],
);

addCase(
  '05-skip-no-next',
  '输入：S2 是"跳过"节点但没有写 `next`。\n执行：结构检查；再推进（完成 S1）。\n期望：检查报缺 next；推进拒绝（跳过节点也必须说明去向）。',
  {},
  [
    { label: 'check 05', run: () => checkResult('05-skip-no-next', cardText('05-skip-no-next', steps('  S1: {from: task, next: S2}\n  S2: {from: task, skip: D1}\n  S3: {from: task, next: end}', 'S1'), `## 步骤清单\n\n${boxes(['S1', 'S2', 'S3'])}`)) },
    { label: 'advance S1', run: () => advanceResult('05-skip-no-next', cardText('05-skip-no-next', steps('  S1: {from: task, next: S2}\n  S2: {from: task, skip: D1}\n  S3: {from: task, next: end}', 'S1'), `## 步骤清单\n\n${boxes(['S1', 'S2', 'S3'])}`), { type: 'complete', node: 'S1' }) },
  ],
);

addCase(
  '06-loop-nonlast-no-next',
  '输入：循环体 [S2,S3]，非末尾的 S2 没写 `next`。\n执行：结构检查。\n期望：失败（只有循环体末节点允许省略 next）。',
  {},
  [{ label: 'check 06', run: () => checkResult('06-loop-nonlast-no-next', cardText('06-loop-nonlast-no-next', 'steps:\n  entry: S1\n  current: S1\n  S1: {from: task, type: loop, over: [a], body: [S2, S3], exit: end}\n  S2: {from: task}\n  S3: {from: task}', `## 步骤清单\n\n${boxes(['S1', 'S2', 'S3'])}`)) }],
);

addCase(
  '07-current-end-unfinished',
  '输入：`current: end` 但仍有步骤未勾选。\n执行：结构检查。\n期望：失败（end 表示全部完成）。',
  {},
  [{ label: 'check 07', run: () => checkResult('07-current-end-unfinished', cardText('07-current-end-unfinished', steps('  S1: {from: task, next: end}', 'end'), `## 步骤清单\n\n${boxes(['S1'])}`)) }],
);

addCase(
  '08-legacy-missing-title',
  '输入：旧格式卡（无步骤块）但缺必填字段 `title`。\n执行：结构检查。\n期望：报错（旧卡放宽结构校验，不等于连必填字段都跳过）。',
  {},
  [{
    label: 'check 08',
    run: () => {
      const text = '---\nid: 08-legacy-missing-title\nstatus: paused\ncreated: 2026-10-01\nupdated: 2026-10-02\n---\n\n# 无标题旧卡\n';
      const p = cardFile('08-legacy-missing-title', text);
      return renderReport(tool.checkCardReport(p));
    },
  }],
);

addCase(
  '09-id-dir-mismatch',
  '输入：卡内 `id: wrong-id`，所在目录名为 `09-id-dir-mismatch`（两者不一致）。\n执行：结构检查。\n期望：失败（id 必须与目录名一致）。',
  {},
  [{
    label: 'check 09',
    run: () => {
      const p = cardFile('09-id-dir-mismatch', cardText('wrong-id', steps('  S1: {from: task, next: end}', 'S1'), '## 步骤清单\n\n- [ ] S1 步骤'));
      return renderReport(tool.checkCardReport(p));
    },
  }],
);

addCase(
  '10-pin-too-short',
  '输入：只写了 2 位哈希（"fa"）的骨架文件；以及一个不存在的 skill 目录。\n执行：校验骨架钉版；计算不存在目录的哈希。\n期望：两者都失败（钉版至少 12 位；不存在目录不能算出哈希）。',
  { 'task.md': '---\nkind: skeleton\nsource: {skill: flow-simple, hash: "fa"}\nworkflow: flow-simple\nsteps:\n  entry: S1\n  S1: {required: true, next: end}\n---\n\n## 步骤清单（模板）\n\n- [ ] S1 步骤\n' },
  [
    { label: 'verify 2-hex pin', run: () => { try { const r = tool.verifySkeleton(join(CASES, '10-pin-too-short/input/task.md'), GOOD_SKILL); return `判定：通过 (accepted)\npinned=${r.pinned}\nok=${r.ok}`; } catch (e) { return `判定：拒绝 (rejected)\n错误：${e.message}`; } } },
    { label: 'hash non-existent skill dir', run: () => { try { return `判定：接受\nhash=${tool.skillHashDir(join(PACKET, 'no-such-skill-dir'))}`; } catch (e) { return `判定：拒绝 (rejected)\n错误：${e.message}`; } } },
  ],
);

addCase(
  '11-blocked-complete',
  '输入：`current: S1`，S1 标了 `block`（阻塞）。\n执行：尝试完成 S1。\n期望：拒绝（阻塞步骤不能直接完成）。',
  {},
  [{ label: 'advance S1 while blocked', run: () => advanceResult('11-blocked-complete', cardText('11-blocked-complete', steps('  S1: {from: task, block: "等外部条件", next: S2}\n  S2: {from: task, next: end}', 'S1'), `## 步骤清单\n\n${boxes(['S1', 'S2'])}`), { type: 'complete', node: 'S1' }) }],
);

addCase(
  '12-receipt-non-current',
  '背景：委派回执声称完成的是 S2，但任务卡当前停在 S1。\n执行：尝试把该回执记账。\n期望：拒绝（回执只能对当前步骤生效）。',
  {},
  [{
    label: 'applyReceipt(step=S2, current=S1)',
    run: () => {
      const brief = { task: 't', step: 'S2', attempt: 1, assignment: 'do', scope: ['a'], non_goals: ['b'], acceptance: 'exit 0', expected_evidence: ['cmd'] };
      const receipt = { task: 't', step: 'S2', attempt: 1, status: 'completed', summary: 'ok', checks: [{ name: 'c', status: 'passed' }], artifacts: [] };
      const r = tool.applyReceipt({ current: 'S1', S1: {}, S2: {} }, [], brief, receipt);
      return `判定：${r.ok ? '接受 (accepted)' : '拒绝 (rejected)'}\n明细：${JSON.stringify(r, null, 2)}`;
    },
  }],
);

addCase(
  '13-template-branch-a',
  '输入：官方骨架模板（已按说明替换占位符），决策选条件 A。\n执行：实例化 → 对新卡结构检查 → 逐步推进。\n期望：检查通过；推进能到 `current=end`。',
  {},
  [{
    label: 'template + decision A: check + advance',
    run: () => {
      const okHash = tool.skillHashDir(SKILL).slice(0, 12);
      const filled = readFileSync(TEMPLATE, 'utf8')
        .replace(/\{\{workflow\}\}/g, 'demo-flow')
        .replace(/\{\{hash\}\}/g, okHash)
        .replace(/<workflow-name>/g, 'demo-flow')
        .replace(/<skillHash>/g, okHash);
      const dir = join(CASES, '13-template-branch-a');
      writeFileSync(join(dir, 'filled.skeleton.md'), filled, 'utf8');
      writeFileSync(join(dir, 'decisions.json'), JSON.stringify({ D1: { node: 'S2', choice: '<条件A>', reason: '盲判测试' } }), 'utf8');
      const inst = tool.instantiate({ skeletonPath: join(dir, 'filled.skeleton.md'), skillDir: SKILL, decisionsPath: join(dir, 'decisions.json') });
      const cardPath = join(dir, 'built-card', 'task.md');
      mkdirSync(dirname(cardPath), { recursive: true });
      writeFileSync(cardPath, `---\nid: built-card\ntitle: T\nstatus: active\ncreated: 2026-11-12\nupdated: 2026-11-12\n${inst.yaml}\n---\n\n# T\n\n${inst.boxes.join('\n')}\n`, 'utf8');
      const rep = tool.checkCardReport(cardPath);
      let st = tool.parseYaml(inst.yaml).steps;
      let ck = [];
      const trail = [];
      for (let i = 0; i < 20 && st.current !== 'end'; i += 1) {
        const from = st.current;
        const r = tool.advance(st, ck, { type: 'complete', node: st.current });
        trail.push(`${from}->${r.current}`);
        st = r.steps;
        ck = r.checked;
      }
      return `结构检查：${rep.ok ? '通过 (PASS)' : '拒绝 (FAIL)'}\n问题列表：${JSON.stringify(rep.issues)}\n告警列表：${JSON.stringify(rep.warnings)}\n推进路径：${trail.join(' ')}\nfinal current: ${st.current}`;
    },
  }],
);

/* ---------------- 步骤归属评估（契约 v4.3 §4.7）与相邻规则 ---------------- */
// 14 号起观察结果多一项「告警列表」：这类规则多数写成"只告警"，正确表现是"通过 + 一条说明问题的告警"。

const EVAL_OPEN = '- 2026-11-25 09:00 | open | ok | card | -';
const EVAL_STEPS = `steps:
  entry: S1
  current: S2
  S1: {from: task, next: S2}
  S2: {from: dev-feature, next: S3}
  S3: {from: task, next: end}`;
const EVAL_BODY = `## 步骤清单

- [x] S1 准备
- [ ] S2 执行
- [ ] S3 收尾`;

/** 一张节齐全的卡：front-matter + 目标验收 + 事实 + 决策 + 步骤清单 + 下一步 + Resume + 执行史。 */
function fullCard(id, stepsBlock, body, history) {
  return `---
id: ${id}
title: 盲判卡 ${id}
status: active
created: 2026-11-25
updated: 2026-11-25
${stepsBlock}
---

# 盲判卡 ${id}

## 目标与验收

- [ ] A1 盲判用验收

## 已验证事实

- 2026-11-25 盲判夹具

## 关键决策

- 2026-11-25 | D1 盲判夹具决策

${body}

## 下一步

盲判

## Resume 指针

- 做到哪：盲判
- 入口：盲判
- 暂停原因：无（进行中）

## 执行史

${history.join('\n')}
`;
}

const rosterText = (names) => `# 步骤归属评估结论表

- 日期：2026-11-25 09:10

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
${names.map((n, i) => `| ${n} | ${i.toString(16).repeat(2).padEnd(8, '0')} | 适用 |`).join('\n')}

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| dev-feature | S2 | 适用 | 展开 | 盲判夹具 |
`;

/** 写一张带合法「skill 评估」记录的卡：先按当时的步骤清单算指纹，再写结论表和评估行。`extraHistory` 是要另加的执行史行（如证据行）。 */
function evalCard(caseId, { stepsBlock = EVAL_STEPS, body = EVAL_BODY, roster = ['dev-feature'], extraHistory = [] } = {}) {
  let text = fullCard(caseId, stepsBlock, body, [EVAL_OPEN]);
  let p = cardFile(caseId, text);
  const front = tool.parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)[1]);
  const fp = tool.stepsFingerprint(front.steps, tool.checkCardReport(p).boxes);
  writeFileSync(join(CASES, caseId, 'skill-eval.md'), rosterText(roster), 'utf8');
  text = fullCard(caseId, stepsBlock, body, [EVAL_OPEN, `- 2026-11-25 09:10 | skill 评估 | 已确认 | skill-eval.md | steps=${fp}`, ...extraHistory]);
  cardFile(caseId, text);
  return { text, fp };
}

function reportResult(caseId, text, { strict = false } = {}) {
  const p = cardFile(caseId, text);
  const r = tool.checkCardReport(p, { strict });
  return `判定：${r.ok ? '通过 (PASS)' : '拒绝 (FAIL)'}\n问题列表：${JSON.stringify(r.issues, null, 2)}\n告警列表：${JSON.stringify(r.warnings, null, 2)}`;
}

/** 落盘前校验的结果：判定、问题列表，外加「提示」「告警」两节——这两样只提醒，不改判定（与命令行打印的一致）。 */
const preflightLines = (r) => [
  `判定：${r.ok ? '通过 (PASS)' : '拒绝 (FAIL)'}`,
  `问题列表：${JSON.stringify(r.problems, null, 2)}`,
  `提示（只提醒，不改判定）：${JSON.stringify(r.notes ?? [], null, 2)}`,
  `告警（只提醒，不改判定）：${JSON.stringify(r.warnings ?? [], null, 2)}`,
].join('\n');

function preflightResult(caseId, text) {
  return preflightLines(tool.preflight(cardFile(caseId, text)));
}

/** 带现有卡的落盘前校验（相当于命令行加 --base）：现有卡写到用例目录的 base/task.md，草稿写到 task.md。 */
function preflightBaseResult(caseId, draftText, baseText) {
  const base = cardFile(caseId, baseText, 'base/task.md');
  return preflightLines(tool.preflight(cardFile(caseId, draftText), { base }));
}

addCase(
  '14-eval-no-record',
  '输入：结构合法的卡（S1 已完成；S2、S3 未完成），执行史里没有「skill 评估」行，卡目录里没有结论表。\n执行：结构检查，默认模式和 --strict 各一次。\n期望（由契约 §4.7 第 4 条推导）：两次都不失败；给一条告警，说明这张卡没有做过步骤归属评估。',
  {},
  [
    { label: 'check（默认）', run: () => reportResult('14-eval-no-record', fullCard('14-eval-no-record', EVAL_STEPS, EVAL_BODY, [EVAL_OPEN])) },
    { label: 'check --strict', run: () => reportResult('14-eval-no-record', fullCard('14-eval-no-record', EVAL_STEPS, EVAL_BODY, [EVAL_OPEN]), { strict: true }) },
  ],
);

addCase(
  '15-eval-confirmed-clean',
  '输入：结构合法的卡；执行史里有一行合法的「skill 评估」记录（结果"已确认"，指向卡目录里的结论表，证据段带当时步骤清单的指纹 steps=…）；结论表「清单」一节列有 dev-feature；S2 的 from 是 dev-feature。\n执行：结构检查。\n期望：通过，且没有任何与步骤归属评估相关的告警。',
  {},
  [{ label: 'check', run: () => reportResult('15-eval-confirmed-clean', evalCard('15-eval-confirmed-clean').text) }],
);

addCase(
  '16-eval-tampered-add-step',
  '输入：与 15 号同样的合法记录；但记录写下之后，卡上多了一步 S4（S3 的下一步由 end 改成 S4），没有重新评估，记录里的指纹还是旧的。\n执行：结构检查。\n期望：不失败；告警，说明步骤在评估之后被改过。',
  {},
  [{
    label: 'check',
    run: () => {
      const { text } = evalCard('16-eval-tampered-add-step');
      const tampered = text
        .replace('  S3: {from: task, next: end}', '  S3: {from: task, next: S4}\n  S4: {from: task, next: end}')
        .replace('- [ ] S3 收尾', '- [ ] S3 收尾\n- [ ] S4 多出来的一步');
      return reportResult('16-eval-tampered-add-step', tampered);
    },
  }],
);

addCase(
  '17-eval-off-roster',
  '输入：合法的「skill 评估」记录和结论表，指纹与当前步骤清单一致；但结论表「清单」一节只有 dev-feature，而 S3 的 from 写的是 not-in-roster。\n执行：结构检查。\n期望：不失败；告警，指出这个 from 不在评估清单里。',
  {},
  [{
    label: 'check',
    run: () => reportResult('17-eval-off-roster', evalCard('17-eval-off-roster', {
      stepsBlock: EVAL_STEPS.replace('S3: {from: task, next: end}', 'S3: {from: not-in-roster, next: end}'),
    }).text),
  }],
);

addCase(
  '18-preflight-no-record',
  '输入：与 14 号相同的卡（没有「skill 评估」行）。这次把它当作准备写下去的完整内容。\n执行：落盘前校验。\n期望（契约 §4.7 第 3 条）：不通过——没有结果段合法的「skill 评估」行就不许落盘。',
  {},
  [{ label: 'preflight', run: () => preflightResult('18-preflight-no-record', fullCard('18-preflight-no-record', EVAL_STEPS, EVAL_BODY, [EVAL_OPEN])) }],
);

addCase(
  '19-preflight-ok',
  '输入：与 15 号相同的卡（记录、指纹、清单都对）。\n执行：落盘前校验。\n期望：通过。',
  {},
  [{ label: 'preflight', run: () => preflightResult('19-preflight-ok', evalCard('19-preflight-ok').text) }],
);

addCase(
  '20-preflight-no-from',
  '输入：当作新卡的草稿：有合法记录、指纹和结论表，但 S2 没有写 from。\n执行：落盘前校验。\n期望（契约 §4.7 第 3 条）：不通过——新卡每个步骤都要写明按谁的规范做。',
  {},
  [{
    label: 'preflight',
    run: () => preflightResult('20-preflight-no-from', evalCard('20-preflight-no-from', {
      stepsBlock: EVAL_STEPS.replace('S2: {from: dev-feature, next: S3}', 'S2: {next: S3}'),
    }).text),
  }],
);

addCase(
  '21-position-step-before-current',
  '输入：已有的卡，S1、S2 已完成，当前步骤是 S3；新加了一步 S5，串在 S2 和 S3 之间（也就是当前步骤之前），没有标跳过。卡上有合法的评估记录，结论表清单含 dev-feature。\n执行：结构检查。\n期望（dependency.md §3.2「新增步骤的位置」、§5 第 6 条）：不失败；告警，指出走到当前步骤的路线上有没勾也没跳过的步骤，并点名 S5。',
  {},
  [{
    label: 'check',
    run: () => reportResult('21-position-step-before-current', evalCard('21-position-step-before-current', {
      stepsBlock: `steps:
  entry: S1
  current: S3
  S1: {from: task, next: S2}
  S2: {from: task, next: S5}
  S5: {from: dev-feature, next: S3}
  S3: {from: task, next: S4}
  S4: {from: task, next: end}`,
      body: `## 步骤清单

- [x] S1 设计
- [x] S2 实现
- [ ] S5 先写测试
- [ ] S3 显示
- [ ] S4 测试`,
    }).text),
  }],
);

addCase(
  '22-evidence-without-flow-yaml',
  '输入：S2 的 from 是 dev-feature 且已勾选，卡上没有任何证据记录（没有「验证记录」，执行史里也没有产物、命令或用户点头），卡目录里没有 flow.yaml。卡上有合法的评估记录。\n执行：结构检查，默认模式和 --strict 各一次。\n期望（契约 §12「阶段证据」）：默认模式告警缺证据；--strict 失败。这条检查不以卡旁有没有 flow.yaml 为前提。',
  {},
  [
    { label: 'check（默认）', run: () => reportResult('22-evidence-without-flow-yaml', evalCard('22-evidence-without-flow-yaml', {
      stepsBlock: EVAL_STEPS.replace('  current: S2', '  current: S3'),
      body: `## 步骤清单

- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾`,
    }).text) },
    { label: 'check --strict', run: () => reportResult('22-evidence-without-flow-yaml', evalCard('22-evidence-without-flow-yaml', {
      stepsBlock: EVAL_STEPS.replace('  current: S2', '  current: S3'),
      body: `## 步骤清单

- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾`,
    }).text, { strict: true }) },
  ],
);

// 问题卡 evidence-label-false-alarm：「产物：」「文件：」只有写在一个字段的开头才算在声称产物（gate-rules.md §2b 第 7 条）。
addCase(
  '32-evidence-label-in-note',
  '输入：S2 的 from 是 dev-feature 且已勾选，卡上有合法的评估记录。执行史里另有一行证据：- [S2] 命令：node x.mjs | exit=0（含「打开文件：某个断言名」一组）| 验证人：lead。这一行拿命令和退出码当证据；括号里是对断言的说明，其中出现了「文件：」几个字，但这一行没有声称任何产物。\n执行：结构检查，默认模式和 --strict 各一次。\n期望（gate-rules.md「阶段证据门禁」）：这一行算可核对证据（命令 + exit），不告警缺证据；「文件：」没有写在一个字段的开头，不算在声称产物，不出现「证据产物不存在」的告警；--strict 通过。',
  {},
  [
    { label: 'check（默认）', run: () => reportResult('32-evidence-label-in-note', evalCard('32-evidence-label-in-note', {
      stepsBlock: EVAL_STEPS.replace('  current: S2', '  current: S3'),
      body: `## 步骤清单

- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾`,
      extraHistory: ['- [S2] 命令：node x.mjs | exit=0（含「打开文件：某个断言名」一组）| 验证人：lead'],
    }).text) },
    { label: 'check --strict', run: () => reportResult('32-evidence-label-in-note', evalCard('32-evidence-label-in-note', {
      stepsBlock: EVAL_STEPS.replace('  current: S2', '  current: S3'),
      body: `## 步骤清单

- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾`,
      extraHistory: ['- [S2] 命令：node x.mjs | exit=0（含「打开文件：某个断言名」一组）| 验证人：lead'],
    }).text, { strict: true }) },
  ],
);

addCase(
  '33-evidence-product-missing',
  '输入：S2 的 from 是 dev-feature 且已勾选，卡上有合法的评估记录。执行史里另有一行证据：- [S2] 产物：does-not-exist/x.md | 验证人：lead。「产物：」写在行首（一个字段的开头），指的是一个并不存在的路径。\n执行：结构检查，默认模式和 --strict 各一次。\n期望（gate-rules.md「阶段证据门禁」）：行首的「产物：」是在声称一个产物，路径不存在就要告警「证据产物不存在」；默认模式只告警（判定通过），--strict 失败。',
  {},
  [
    { label: 'check（默认）', run: () => reportResult('33-evidence-product-missing', evalCard('33-evidence-product-missing', {
      stepsBlock: EVAL_STEPS.replace('  current: S2', '  current: S3'),
      body: `## 步骤清单

- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾`,
      extraHistory: ['- [S2] 产物：does-not-exist/x.md | 验证人：lead'],
    }).text) },
    { label: 'check --strict', run: () => reportResult('33-evidence-product-missing', evalCard('33-evidence-product-missing', {
      stepsBlock: EVAL_STEPS.replace('  current: S2', '  current: S3'),
      body: `## 步骤清单

- [x] S1 准备
- [x] S2 执行
- [ ] S3 收尾`,
      extraHistory: ['- [S2] 产物：does-not-exist/x.md | 验证人：lead'],
    }).text, { strict: true }) },
  ],
);

addCase(
  '23-context-recovery-summary',
  '输入：结构合法的卡，卡上有 1 条编号验收（A1）、1 条已验证事实、1 条关键决策、下一步和 Resume 指针；执行史里没有「skill 评估」行。当前步骤是 S2，from 是 dev-feature；项目里没有安装名叫 dev-feature 的 skill。\n执行：生成恢复摘要（继续任务时给 agent 读的内容）。\n期望（recovery.md §1「二级」与 §1.1 第 5 条）：摘要带齐卡的必读区，也就是目标与验收（含验收清单）、已验证事实、关键决策、下一步、Resume 指针；另按 §1.2 有一节"当前步骤"，写明 S2 按 dev-feature 规范做；有一行提示此卡未做 skill 评估；因为项目里找不到这个 skill，另有一行提示。',
  {},
  [{
    label: 'context',
    run: () => {
      const p = cardFile('23-context-recovery-summary', fullCard('23-context-recovery-summary', EVAL_STEPS, EVAL_BODY, [EVAL_OPEN]));
      return tool.buildContext(p, { head: 1, max: 1 }).join('\n');
    },
  }],
);

addCase(
  '24-context-legacy-no-steps',
  '输入：没有步骤块的旧格式卡（front-matter 只有 id、title、status、created、updated；正文只有目标与验收、下一步、Resume 指针、执行史），执行史里没有「skill 评估」行。\n执行：生成恢复摘要。\n期望（recovery.md §1.2 与 task-format.md §4.7 第 4 条）：没有步骤可评，摘要不带「此卡未做 skill 评估」这一行；「当前步骤」一节如实说明这张卡没有步骤块。',
  {},
  [{
    label: 'context',
    run: () => {
      const p = cardFile('24-context-legacy-no-steps', '---\nid: 24-context-legacy-no-steps\ntitle: 盲判卡 24-context-legacy-no-steps\nstatus: active\ncreated: 2026-11-25\nupdated: 2026-11-25\n---\n\n# 盲判卡 24-context-legacy-no-steps\n\n## 目标与验收\n\n- [ ] A1 盲判用验收\n\n## 下一步\n\n盲判\n\n## Resume 指针\n\n- 做到哪：盲判\n- 入口：盲判\n- 暂停原因：无（进行中）\n\n## 执行史\n\n- 2026-11-25 09:00 | open | ok | card | -\n');
      return tool.buildContext(p, { head: 1, max: 1 }).join('\n');
    },
  }],
);

/* -------- S6 修复后的新核对（25 号起）：期望照规则文件的要求写，判卷人只看规则与实际结果 -------- */

addCase(
  '25-context-skeleton-instance',
  '输入：骨架实例化得到的卡：steps.source 是 flow-x@abcdef123456（这张卡由工作流 flow-x 的骨架实例化而来）；当前步骤 S2 的 from 是 flow-x，也就是本卡来源里的工作流名；S1 已完成，S2、S3 未完成。卡上有合法的「skill 评估」记录（结果"已确认"，指纹与步骤清单一致）。项目里没有安装名叫 flow-x 的 skill。\n执行：生成恢复摘要（继续任务时给 agent 读的内容）。\n期望（recovery.md §1.2、task-format.md §3.2）：「当前步骤」一节写明 S2 按 flow-x 规范做，并有一行说明这一步来自骨架实例化——读卡内实例，不重读工作流。不出现"在项目的 skill 目录里找不到它"的提示（那是给 skill 的；from 是本卡来源里的工作流名时不算 skill），也不出现"执行时加载它"那句。',
  {},
  [{
    label: 'context',
    run: () => {
      const { text } = evalCard('25-context-skeleton-instance', {
        stepsBlock: `steps:
  source: flow-x@abcdef123456
  entry: S1
  current: S2
  S1: {from: task, next: S2}
  S2: {from: flow-x, next: S3}
  S3: {from: task, next: end}`,
      });
      return tool.buildContext(cardFile('25-context-skeleton-instance', text), { head: 1, max: 1 }).join('\n');
    },
  }],
);

addCase(
  '26-eval-short-fingerprint',
  '输入：结构合法的卡；执行史里有一行「skill 评估」记录：结果"已确认"，指向卡目录里的结论表；但证据段的指纹只写了 4 位十六进制（steps= 后面只有 4 位，是当前步骤清单指纹的前 4 位），不是完整的 12 位。步骤清单自评估以来其实没有变。结论表「清单」一节列有 dev-feature，S2 的 from 是 dev-feature。\n执行：结构检查。\n期望（task-format.md §4.7 第 2、4 条）：不失败；告警，说明步骤在评估之后被改过。记录里的指纹必须是完整的 12 位，截短的不算一致：前缀对得上，证明不了后面几位没变。',
  {},
  [{
    label: 'check',
    run: () => {
      const { text, fp } = evalCard('26-eval-short-fingerprint');
      return reportResult('26-eval-short-fingerprint', text.replace(`steps=${fp}`, `steps=${fp.slice(0, 4)}`));
    },
  }],
);

addCase(
  '27-eval-synonym-action',
  '输入：结构合法的卡；执行史里有一行记录，动作段写的是"步骤归属评估"（多了一个"步骤"和"归属"），结果段"已确认"，产物段指向卡目录里确实存在的结论表，证据段带着与当前步骤清单一致的完整 12 位指纹。结论表「清单」一节列有 dev-feature，S2 的 from 是 dev-feature。\n执行：结构检查。\n期望（task-format.md §4.7 第 1、4 条）：执行史一行的动作段固定写 `skill 评估`，这一行的动作段不是它，所以不算评估记录。这张卡按"没有做过步骤归属评估"处理——不失败，给一条告警说明卡上没有「skill 评估」记录；不出现"评估未完成"的告警（那是给以「skill 评估」开头、但结果段不合法的行的）。',
  {},
  [{
    label: 'check',
    run: () => reportResult('27-eval-synonym-action', evalCard('27-eval-synonym-action').text.replace('| skill 评估 |', '| 步骤归属评估 |')),
  }],
);

addCase(
  '28-preflight-checked-step-from-changed',
  '输入：现有卡（磁盘上当前的那份）：S1 已完成（from: task），S2、S3 未完成，当前步骤 S2；执行史里有合法的「skill 评估」记录。草稿（准备写下去的新内容）：只有一处不同——已完成的 S1 的 from 从 task 改成了 dev-feature（dev-feature 在结论表「清单」一节里）；草稿重新评估过，评估行的指纹与草稿一致。\n执行：对草稿做落盘前校验，带上现有卡。\n期望（task-format.md §4.7 第 3 条、dependency.md §3.4）：不通过。已完成的步骤不改 from；落盘前校验应报出已勾的 S1 的 from 被改了。',
  {},
  [{
    label: 'preflight --base 现有卡',
    run: () => preflightBaseResult(
      '28-preflight-checked-step-from-changed',
      // 草稿：只有已完成的 S1 的 from 从 task 改成 dev-feature；evalCard 按草稿的步骤清单算指纹，所以它是"重新评估过"的
      evalCard('28-preflight-checked-step-from-changed', {
        stepsBlock: EVAL_STEPS.replace('S1: {from: task, next: S2}', 'S1: {from: dev-feature, next: S2}'),
      }).text,
      // 现有卡：S1 的 from 还是 task
      evalCard('28-preflight-checked-step-from-changed').text,
    ),
  }],
);

addCase(
  '29-preflight-skip-by-user-then-step-added',
  '输入：现有卡（磁盘上当前的那份）：S1 已完成，S2、S3 未完成，当前步骤 S2；执行史里最新一行合法的「skill 评估」记录的结果是"跳过（用户决定）"（用户当时说这次不评估）。草稿（准备写下去的新内容）：在 S3 后面新增了一步 S4（from: task），其余不变；执行史没有新的评估行。\n执行：对草稿做落盘前校验，带上现有卡。\n期望（task-format.md §4.7 第 3 条、recovery.md §1.2）：不通过。"跳过（用户决定）"的意思是这次不评估，之后加步骤时照常评估；这份草稿新增了步骤却没有新的评估行，落盘前校验应拦住，并提示先评估、留新的评估行。',
  {},
  [{
    label: 'preflight --base 现有卡',
    run: () => {
      const SKIP_LINE = '- 2026-11-25 09:10 | skill 评估 | 跳过（用户决定） | — | —';
      return preflightBaseResult(
        '29-preflight-skip-by-user-then-step-added',
        fullCard('29-preflight-skip-by-user-then-step-added',
          `${EVAL_STEPS.replace('S3: {from: task, next: end}', 'S3: {from: task, next: S4}\n  S4: {from: task, next: end}')}`,
          EVAL_BODY.replace('- [ ] S3 收尾', '- [ ] S3 收尾\n- [ ] S4 新加的一步'),
          [EVAL_OPEN, SKIP_LINE]),
        fullCard('29-preflight-skip-by-user-then-step-added', EVAL_STEPS, EVAL_BODY, [EVAL_OPEN, SKIP_LINE]),
      );
    },
  }],
);

/* -------- 第二轮（复审 N-01、N-02）：已勾步骤的核对按"原有步骤之间的先后关系"判，新加的节点不算 -------- */

/** 现有卡：S1、S2 已完成，S3、S4 未完成，当前步骤 S3。 */
const TWO_CHECKED_STEPS = `steps:
  entry: S1
  current: S3
  S1: {from: task, next: S2}
  S2: {from: task, next: S3}
  S3: {from: task, next: S4}
  S4: {from: task, next: end}`;
const TWO_CHECKED_BODY = `## 步骤清单

- [x] S1 设计
- [x] S2 实现
- [ ] S3 测试
- [ ] S4 发布`;

addCase(
  '30-preflight-rework-not-last-checked-step',
  '输入：现有卡（磁盘上当前的那份）：S1、S2 已完成，S3、S4 未完成，当前步骤 S3；执行史里有合法的「skill 评估」记录。草稿（准备写下去的新内容）：返工 S1——去掉 S1 的勾，在它下面加一个子步骤 S1.1（任务自有步骤，from: task），S1 的下一步改为 S1.1，S1.1 的下一步指向 S2；S2 仍已完成；当前步骤回到 S1。草稿重新评估过，评估行的指纹与草稿一致。\n执行：对草稿做落盘前校验，带上现有卡。\n期望（dependency.md §3.4）：通过。§3.4 的第一种情况写的就是"去掉它的勾，执行史记一笔返工，再在它下面加子步骤"，没有"只能返工最后一步"的限制。已完成的步骤没有被改：S2 的编号和 from 都没动，S1 仍在 S2 前面，只是中间多了一个新加的子步骤；新加的节点不是"原有步骤"。',
  {},
  [{
    label: 'preflight --base 现有卡',
    run: () => preflightBaseResult(
      '30-preflight-rework-not-last-checked-step',
      evalCard('30-preflight-rework-not-last-checked-step', {
        stepsBlock: `steps:
  entry: S1
  current: S1
  S1: {from: task, next: S1.1}
  S1.1: {from: task, next: S2}
  S2: {from: task, next: S3}
  S3: {from: task, next: S4}
  S4: {from: task, next: end}`,
        body: `## 步骤清单

- [ ] S1 设计
  - [ ] S1.1 重做设计
- [x] S2 实现
- [ ] S3 测试
- [ ] S4 发布`,
      }).text,
      evalCard('30-preflight-rework-not-last-checked-step', { stepsBlock: TWO_CHECKED_STEPS, body: TWO_CHECKED_BODY }).text,
    ),
  }],
);

addCase(
  '31-preflight-skipped-step-between-checked-steps',
  '输入：现有卡（磁盘上当前的那份）：S1、S2 已完成，S3、S4 未完成，当前步骤 S3；执行史里有合法的「skill 评估」记录。草稿（准备写下去的新内容）：在 S1 和 S2 之间插入一个新的阶段步骤 S9（from: dev-feature），并标了跳过（skip: D1）；S1 的下一步改为 S9，S9 的下一步指向 S2；其余不变。草稿重新评估过，评估行的指纹与草稿一致；结论表「清单」一节列有 dev-feature。\n执行：对草稿做落盘前校验，带上现有卡。\n期望（dependency.md §3.2、§3.4）：通过。标了跳过的步骤执行时直接穿过，不改变已完成步骤的实际顺序：S2 的编号和 from 都没动，S1 仍在 S2 前面。「提示」「告警」两节都应为空——标了跳过的步骤不算"路线上没做的步骤"。',
  {},
  [{
    label: 'preflight --base 现有卡',
    run: () => preflightBaseResult(
      '31-preflight-skipped-step-between-checked-steps',
      evalCard('31-preflight-skipped-step-between-checked-steps', {
        stepsBlock: `steps:
  entry: S1
  current: S3
  S1: {from: task, next: S9}
  S9: {from: dev-feature, skip: D1, next: S2}
  S2: {from: task, next: S3}
  S3: {from: task, next: S4}
  S4: {from: task, next: end}`,
        body: `## 步骤清单

- [x] S1 设计
- [ ] S9 先写测试
- [x] S2 实现
- [ ] S3 测试
- [ ] S4 发布`,
      }).text,
      evalCard('31-preflight-skipped-step-between-checked-steps', { stepsBlock: TWO_CHECKED_STEPS, body: TWO_CHECKED_BODY }).text,
    ),
  }],
);

/* -------- 第三轮（v4.5：开工门、每步记账、可解阻塞） -------- */

const step = (caseId, text, opts) => {
  const p = cardFile(caseId, text);
  try {
    const r = tool.applyStep(p, opts);
    const after = readFileSync(p, 'utf8');
    const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(after)[1];
    const fm = tool.parseYaml(front);
    const checkbox = (after.match(/^- \[[ xX]\] S\d[^\n]*$/m) ?? [''])[0];
    const historyLine = (after.match(/^- .*步骤 S\d+ 完成[^\n]*$/m) ?? [''])[0];
    return `判定：接受 (accepted)\n动作：${r.action}\ncurrent: ${r.current}\nremaining: ${r.remaining}\nstatus: ${fm.status}\n勾选框行：${checkbox}\n执行史行：${historyLine}`;
  } catch (e) {
    return `判定：拒绝 (rejected)\n错误：${e.message}`;
  }
};

const HISTORY_STARTED = `## 执行史

- 2026-12-01 10:00 | 开卡 | 成功 | — | —
- 2026-12-12 16:10 | 开始步骤 S1 | 用户说继续 | — | —`;

addCase(
  '34-check-blocked-but-started',
  '输入：一张 `status: blocked`、`blocked-by: [dep-a]` 的卡，步骤 S1、S2 都未勾，执行史最后一行是「开始步骤 S1」（说明执行会话已经开工，但卡没转 active）。\n执行：结构检查（`check`）。\n期望（task-format.md §2.2 第 4 条「执行许可」、gate-rules.md §4「状态 × 执行史」）：判定通过（这是只告警的核对），告警列表里有一条指出 status=blocked 但执行史是执行动作、应先转 active。',
  {},
  [{
    label: 'checkCardReport',
    run: () => checkResult('34-check-blocked-but-started', cardText(
      '34-check-blocked-but-started',
      steps('  S1: {from: task, next: S2}\n  S2: {from: task, next: end}', 'S1'),
      `## 步骤清单\n\n${boxes(['S1', 'S2'])}\n\n${HISTORY_STARTED}`,
    ).replace('status: active', 'status: blocked\nblocked-by: [dep-a]')),
  }],
);

addCase(
  '35-check-half-written-step',
  '输入：一张卡，S1、S2 已勾，`current: S3`，执行史最后一行是「步骤 S1 完成」（按 S1 的 next，做完 S1 后 current 应是 S2）。\n执行：结构检查（`check`）。\n期望（task-format.md §3.5 第 10 条记账时机、gate-rules.md §4）：判定通过，告警列表里有一条指出最后完成记录与 current 对不上（只写了一半）。',
  {},
  [{
    label: 'checkCardReport',
    run: () => checkResult('35-check-half-written-step', cardText(
      '35-check-half-written-step',
      steps('  S1: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}', 'S3'),
      `## 步骤清单\n\n- [x] S1 步骤说明\n- [x] S2 步骤说明\n- [ ] S3 步骤说明\n\n## 执行史\n\n- 2026-12-01 10:00 | 开卡 | 成功 | — | —\n- 2026-12-12 16:10 | 步骤 S1 完成 | advance S1 → S2 | — | —`,
    )),
  }],
);

addCase(
  '36-context-blocked-resolved',
  '输入：项目根有 `task-card.config.yml`、`tasks/TASKS.md`（一行 active）、`tasks/TASKFINISH.md`（dep-a 已完成归档）；一张 `status: blocked`、`blocked-by: [dep-a]` 的卡。\n执行：恢复包（`buildContext`）。\n期望（recovery.md §0 第 3 条、task-format.md §2.2）：恢复包在「状态」行后输出「可解阻塞：依赖已全部完成（dep-a）」并提示先 `step --status active`。',
  {},
  [{
    label: 'buildContext',
    run: () => {
      const proj = join(PACKET, 'cases/36-context-blocked-resolved/proj');
      mkdirSync(join(proj, 'tasks', 'blocked-card'), { recursive: true });
      writeFileSync(join(proj, 'task-card.config.yml'), 'tasksDir: tasks\n', 'utf8');
      writeFileSync(join(proj, 'tasks/TASKS.md'), '| id | 标题 | 状态 | 焦点 | blocked-by |\n|----|------|------|:---:|-----------|\n| dep-b | 未完成 | active | | — |\n', 'utf8');
      writeFileSync(join(proj, 'tasks/TASKFINISH.md'), '| id | 标题 | 完成日 | 路径 | 产物去向 |\n|----|------|--------|------|---------|\n| dep-a | 已完成 | 2026-12-01 | tasks/dep-a/ | — |\n', 'utf8');
      const card = join(proj, 'tasks/blocked-card/task.md');
      writeFileSync(card, cardText(
        'blocked-card',
        steps('  S1: {from: task, next: end}', 'S1'),
        `## 步骤清单\n\n${boxes(['S1'])}\n\n## 执行史\n\n- 2026-12-01 10:00 | 状态 active→blocked | 等 dep-a | — | —`,
      ).replace('status: active', 'status: blocked\nblocked-by: [dep-a]'), 'utf8');
      return tool.buildContext(card, {}).slice(0, 6).join('\n');
    },
  }],
);

addCase(
  '37-step-done-writes-card',
  '输入：一张 `status: active`、`current: S1` 的卡，S1（from: task）未勾，S2 未勾。\n执行：`step --done S1`（用 `--at` 固定时间，避免用例结果随执行日期变化）。\n期望（task-format.md §3.10）：接受；写回后 S1 勾选、`current: S2`、执行史新增一行「步骤 S1 完成」、updated 刷新。',
  {},
  [{
    label: 'applyStep --done S1',
    run: () => step('37-step-done-writes-card', cardText(
      '37-step-done-writes-card',
      steps('  S1: {from: task, required: true, next: S2}\n  S2: {from: task, required: true, next: end}', 'S1'),
      `## 步骤清单\n\n${boxes(['S1', 'S2'])}\n\n## 执行史\n\n- 2026-12-01 10:00 | 开卡 | 成功 | — | —`,
    ), { action: 'done', node: 'S1', at: '2026-12-12 16:00' }),
  }],
);

addCase(
  '38-step-done-blocked-refused',
  '输入：一张 `status: blocked`、`blocked-by: [dep-a]`、`current: S1` 的卡。\n执行：`step --done S1`。\n期望（task-format.md §2.2 第 4 条开工门）：拒绝，错误说明 status 不是 active、要先转 active；卡不被改写。',
  {},
  [{
    label: 'applyStep --done S1',
    run: () => step('38-step-done-blocked-refused', cardText(
      '38-step-done-blocked-refused',
      steps('  S1: {from: task, next: S2}\n  S2: {from: task, next: end}', 'S1'),
      `## 步骤清单\n\n${boxes(['S1', 'S2'])}\n\n## 执行史\n\n- 2026-12-01 10:00 | 开卡 | 成功 | — | —`,
    ).replace('status: active', 'status: blocked\nblocked-by: [dep-a]'), { action: 'done', node: 'S1', at: '2026-12-12 16:00' }),
  }],
);

addCase(
  '39-step-done-needs-evidence',
  '输入：一张 `status: active`、`current: S1` 的卡，S1 的 `from` 是 `framework-maintain`（不是任务自有步骤），未勾。\n执行：`step --done S1`，不带证据。\n期望（task-format.md §3.10 证据门、gate-rules.md §2b）：拒绝，错误说明这一步来自 skill、必须带 `--evidence`；卡不被改写。',
  {},
  [{
    label: 'applyStep --done S1 (no evidence)',
    run: () => step('39-step-done-needs-evidence', cardText(
      '39-step-done-needs-evidence',
      steps('  S1: {from: framework-maintain, required: true, next: S2}\n  S2: {from: task, next: end}', 'S1'),
      `## 步骤清单\n\n- [ ] S1 skill:framework-maintain 步骤说明\n- [ ] S2 步骤说明\n\n## 执行史\n\n- 2026-12-01 10:00 | 开卡 | 成功 | — | —`,
    ), { action: 'done', node: 'S1', at: '2026-12-12 16:00' }),
  }],
);

/* ---------------------------- judge brief ---------------------------- */

write(
  'README.md',
  `# 盲判包（判卷人专用）

你是独立判卷人。本目录只包含：**公开契约**、**黑盒用例**、**实际结果**。
你不会（也不需要）看到"做题人"的代码或自测结果。

## 你的工作

1. 读 \`contract/\` 下的规则文件。\`task-format.md\` 是格式与校验的依据，所有用例都用得上；\`delegation.md\` 只对 12 号用例（回执记账）；\`dependency.md\` 对 21、28–31 号用例（加步骤的位置规则；涉及已完成的步骤）；\`recovery.md\` 对 23–25、29 号用例（恢复摘要该有什么；骨架实例化的步骤怎么提示；两种"跳过"的区别）；\`gate-rules.md\` 对 22、32、33、39 号用例（阶段证据门禁：什么算可核对证据；证据行里的产物该怎么写）。34–39 号是 2026-12-12 新增（开工门、每步记账、可解阻塞）：\`task-format.md\` §2.2 第 4 条与 §3.10、\`gate-rules.md\` §2b、\`recovery.md\` §0 第 3 条是依据。这些文件里指向没带进来的文件的链接，不用去追，以本目录为准。
2. 依次读 \`cases/NN-*/description.md\` 与 \`observed.txt\`。
3. 对每个用例判断：**实际结果是否符合契约**：
   - 符合 → PASS
   - 不符合 → FAIL（写清期望、实际、契约依据）
   - 契约没说清 → UNDECIDED（指出歧义）
4. 只读本目录；不要修改文件；不要读取目录外路径。

## 观察口径

- \`observed.txt\` 记录的是通过工具**公开入口**（结构检查 / 落盘前校验 / 推进 / 实例化 / 钉版校验 / 回执记账 / 恢复摘要）实际得到的结果：
  "判定：通过/拒绝" + 问题列表或错误信息。
- 本沙箱禁止子进程输出捕获，因此没有记录命令行退出码；**以"判定：拒绝"作为失败信号**（契约要求"必须报错"的用例，你应看到"判定：拒绝"）。
- 若契约要求"必须失败"而观察到"判定：通过"，就是 FAIL。
- **每一次结构检查**的结果都列出「告警列表」。规则文件里写成"只告警"的规则，正确表现是"判定：通过"加一条说明问题的告警；
  该有的告警没有、或者冒出不该有的告警，都算不符合。同一条规则下 --strict 该不该升级为失败，以规则文件为准。
- **18–20、28–31 号**执行的是「落盘前校验」：它的规则是不过就不许落盘，所以契约要求拦住时，"判定：拒绝"正是正确结果。
  其中 28–31 号带着一张现有卡（相当于命令行加 \`--base 现有卡\`）：现有卡是磁盘上当前的那份，草稿是准备写下去的新内容。
- 落盘前校验的结果除「判定」「问题列表」外，另列**「提示」「告警」两节**：提示是落盘后要处理的事（如把用户点名的 skill 补进结论表清单、补收据），
  告警是草稿本身的结构告警（如当前步骤之前有走不到的步骤）。**这两样只提醒，不改判定**——判定只看问题列表；"判定：通过"而这两节非空，不是不符。
- **23–25 号**是恢复摘要的原文。
- **34–39 号**：34、35 是结构检查（判定通过 + 告警列表里应有对应的一条）；36 是恢复包前 6 行；37–39 是 \`step\` 写卡的观察（判定接受/拒绝 + 写回后的勾选框行与执行史行）。

## 输出格式（严格）

\`\`\`
# 盲判报告
| 用例 | 判定 | 契约依据 | 问题描述 |
|------|------|----------|----------|
| 01-valid-linear | PASS | task-format §… | |
…
## 汇总
- PASS n / FAIL n / UNDECIDED n
- 结论：这批实际行为是否满足契约？最严重的一处是什么（若有）？
\`\`\`

## 注意

- 不要假设"作者自测通过=行为正确"：你只有实际结果，请独立对照契约。
- 同一现象在不同用例中表现不一致时，要指出。
`,
);

write(
  'cases/INDEX.md',
  `# 用例索引\n\n${readdirSync(CASES)
    .sort()
    .map((d) => `- ${d}`)
    .join('\n')}\n\n每个用例含 \`description.md\` 与 \`observed.txt\`。\n`,
);

console.log(PACKET);
