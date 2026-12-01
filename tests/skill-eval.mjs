#!/usr/bin/env node
// 步骤归属评估记录与步骤指纹（契约 §4.7）的回归测试：
//   - 指纹取什么、不取什么；记录里的指纹要完整 12 位（S6 修复 F1）
//   - 「skill 评估」行怎么认（动作段要恰好是「skill 评估」，F8）；取指纹的命令（F2）
//   - 落盘后三项核对（只告警）；收据核对（F10）
//   - 落盘前校验（不过不落盘）：已有卡里已勾的步骤不得改动（F4）、"这次不评估"的卡加步骤要重评（F5）、
//     点名的 skill 要补进结论表（F6）、结构告警要看得见（F7）
//   - 阶段证据不再以 flow.yaml 为前提；证据可以只写在执行史（R11）
//   - 当前步骤之前有走不到的步骤时告警
//   - 恢复包输出当前步骤的来源、检测暂存；骨架实例化的步骤不误报"找不到 skill"（F3）
//   - 评估派发不进对账
// Zero dependencies. Run: node tests/skill-eval.mjs

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  buildContext,
  checkCard,
  checkCardReport,
  fingerprintOf,
  listDrafts,
  missingReceipts,
  parseDelegations,
  parseSkillEvals,
  parseYaml,
  preflight,
  readEvalRoster,
  skillInProject,
  stepsFingerprint,
  unreachableBeforeCurrent,
} from '../packages/skill/bin/instantiate-skeleton.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'task-card-skill-eval-'));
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

/* ------------------------------- 夹具 ------------------------------- */

const HEAD = `---
id: __ID__
title: 演示卡
status: __STATUS__
created: 2026-11-24
updated: 2026-11-24
steps:
__STEPS__
---

# 演示卡

## 目标与验收

- [ ] A1 演示验收

## 已验证事实

- 2026-11-24 演示事实

## 关键决策

- 2026-11-24 | D1 演示决策

## 步骤清单

__BODY__

## 下一步

演示

## Resume 指针

- 做到哪：演示
- 入口：演示
- 暂停原因：无（进行中）

## 执行史

__HISTORY__
__EVIDENCE__
`;

const STEPS_A = `  entry: S1
  current: S2
  S1: {from: task, required: true, next: S2}
  S2: {from: dev-feature, next: S3}
  S3: {from: task, next: end}`;
const BODY_A = `- [x] S1 准备
- [ ] S2 执行
- [ ] S3 收尾`;
const OPEN = '- 2026-11-24 10:00 | open | ok | card | -';

function writeCard(root, name, { steps = STEPS_A, body = BODY_A, history = [OPEN], evidence = '', source = '', status = 'active', file = 'task.md', dirName = name } = {}) {
  const dir = join(root, 'tasks', dirName);
  mkdirSync(dir, { recursive: true });
  const text = HEAD
    .replace('__ID__', name)
    .replace('__STATUS__', status)
    .replace('__STEPS__', (source ? `  source: ${source}\n` : '') + steps)
    .replace('__BODY__', body)
    .replace('__HISTORY__', history.join('\n'))
    .replace('__EVIDENCE__', evidence);
  const p = join(dir, file);
  writeFileSync(p, text, 'utf8');
  return p;
}

function frontOf(p) {
  const m = /^---\n([\s\S]*?)\n---/.exec(readFileSync(p, 'utf8'));
  return parseYaml(m[1]);
}

function fpOf(p) {
  return stepsFingerprint(frontOf(p).steps, checkCardReport(p).boxes);
}

function appendHistory(p, line) {
  let text = readFileSync(p, 'utf8');
  const idx = text.indexOf('\n## 验证记录');
  const tail = `${line}\n`;
  if (idx >= 0) text = `${text.slice(0, idx).replace(/\n*$/, '\n')}${tail}${text.slice(idx)}`;
  else text = `${text.replace(/\n*$/, '\n')}${tail}`;
  writeFileSync(p, text, 'utf8');
}

const evalLine = (result, artifact, fp) => `- 2026-11-24 12:00 | skill 评估 | ${result} | ${artifact} | ${fp ? `steps=${fp}` : '—'}`;

function rosterFile(names) {
  return `# 步骤归属评估结论表

- 日期：2026-11-24 12:00

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
${names.map((n, i) => `| ${n} | ${i.toString(16).repeat(2).padEnd(8, '0')} | 适用 |`).join('\n')}

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| not-in-roster | S1 | 不适用 | — | 清单外的名字只出现在这里，不算清单 |
`;
}

/** 一张合规的卡：评估行带正确指纹，结论表在卡目录。 */
function goodCard(root, name, opts = {}, cardOpts = {}) {
  const p = writeCard(root, name, cardOpts);
  const fp = fpOf(p);
  const artifact = opts.artifact || 'skill-eval.md';
  writeFileSync(join(dirname(p), 'skill-eval.md'), rosterFile(opts.roster || ['dev-feature']), 'utf8');
  appendHistory(p, evalLine(opts.result || '已确认', artifact, opts.noFingerprint ? null : fp));
  return p;
}

/** 读出卡文本、改一处、写回去（造"评估之后被改过"之类的卡）。 */
function rewriteCard(p, fn) {
  writeFileSync(p, fn(readFileSync(p, 'utf8')), 'utf8');
  return p;
}

/** 把评估行里的指纹截成前 len 位：模拟记录里只写了前缀（F1）。 */
const truncateFingerprint = (name, len) => rewriteCard(
  goodCard(TMP, name),
  (t) => t.replace(/steps=[0-9a-f]+/, (m) => `steps=${m.slice('steps='.length, 'steps='.length + len)}`),
);

const warns = (p) => checkCardReport(p).warnings;
const has = (arr, needle) => (arr ?? []).some((w) => w.includes(needle));
/** 落盘前校验不通过，且问题里有一句含 s 的：造错的反例都这样断言。 */
const problemHas = (r, s) => !r.ok && r.problems.some((p) => p.includes(s));
/** 反例失败时把问题列表整串打出来，方便看是哪一条没拦住。 */
const detailOf = (r) => r.problems.join('; ');
/** 带现有卡跑落盘前校验：F4、F5 的夹具都是 { base, draft } 一对。 */
const pfBase = (f) => preflight(f.draft, { base: f.base });
const EVAL_WORDS = ['skill 评估', '指纹', '评估清单', '结论表'];

try {
  /* ----------------------------- 指纹 ----------------------------- */
  {
    const p = writeCard(TMP, 'fp-base');
    const r = checkCardReport(p);
    const fm = frontOf(p);
    const a = stepsFingerprint(fm.steps, r.boxes);
    ok('指纹：同一张卡算两次相同', a === stepsFingerprint(fm.steps, r.boxes) && /^[0-9a-f]{12}$/.test(a), a);

    const checked = r.boxes.map((b) => ({ ...b, checked: true }));
    ok('指纹：勾选状态变了不算', stepsFingerprint(fm.steps, checked) === a);
    const mutable = JSON.parse(JSON.stringify(fm.steps));
    Object.assign(mutable.S2, { skip: 'D1', waive: 'D2', decided: 'D3', block: '原因', retry: '1/3', iter: '2/5' });
    ok('指纹：跳过、放弃、决策指针、阻塞原因、重试与循环计数变了不算', stepsFingerprint(mutable, r.boxes) === a);
    const moved = JSON.parse(JSON.stringify(fm.steps));
    moved.current = 'S3';
    ok('指纹：current 变了不算', stepsFingerprint(moved, r.boxes) === a);

    const variant = (mutate, text) => {
      const s = JSON.parse(JSON.stringify(fm.steps));
      mutate(s);
      return stepsFingerprint(s, r.boxes.map((b) => (b.id === 'S2' && text ? { ...b, text } : b)));
    };
    ok('指纹：from 变了算', variant((s) => { s.S2.from = 'other-skill'; }) !== a);
    ok('指纹：先后顺序变了算', variant((s) => { s.S1.next = 'S3'; s.S3.next = 'S2'; s.S2.next = 'end'; }) !== a);
    ok('指纹：勾选框文案变了算', variant(() => {}, '执行（已完成，不用做）') !== a);
    ok('指纹：加节点算', variant((s) => { s.S4 = { from: 'task', next: 'end' }; s.S3.next = 'S4'; }) !== a);
    ok('指纹：删节点算', variant((s) => { delete s.S3; s.S2.next = 'end'; }) !== a);
    ok('指纹：层级变了算', variant((s) => { s['S2.1'] = s.S2; delete s.S2; s.S1.next = 'S2.1'; }) !== a);
    ok('指纹：入口变了算', variant((s) => { s.entry = 'S3'; }) !== a);

    // F2（审计 W3）：取指纹的命令。逻辑放进导出函数，命令行只负责打印——免得每次写评估行都临时拼脚本（今天拼了两次）
    const frontText = /^---\n([\s\S]*?)\n---/.exec(readFileSync(p, 'utf8'))[1];
    ok('指纹：fingerprintOf(卡) 等于 stepsFingerprint(parseYaml(front).steps, checkCard(卡).boxes)', fingerprintOf(p) === stepsFingerprint(parseYaml(frontText).steps, checkCard(p).boxes), fingerprintOf(p));
    ok('指纹：fingerprintOf 返回 12 位小写十六进制', /^[0-9a-f]{12}$/.test(fingerprintOf(p)), fingerprintOf(p));
    const legacyDir = join(TMP, 'tasks', 'fp-legacy');
    mkdirSync(legacyDir, { recursive: true });
    const legacyCard = join(legacyDir, 'task.md');
    writeFileSync(legacyCard, '---\nid: fp-legacy\ntitle: 旧格式卡\nstatus: active\ncreated: 2026-11-01\nupdated: 2026-11-01\n---\n\n# 旧格式卡\n', 'utf8');
    ok('指纹：没有 steps 块的旧格式卡，fingerprintOf 返回 null', fingerprintOf(legacyCard) === null);
  }

  /* --------------------------- 记录识别 --------------------------- */
  {
    const body = (lines) => `# 卡\n\n## 关键决策\n\n- 2026-11-24 | D1 本 skill 评估并实现\n\n## 执行史\n\n${lines.join('\n')}\n`;
    const all = parseSkillEvals(body([
      '- 2026-11-24 12:00 | skill 评估 | 已确认 | a.md | steps=abc',
      '- 2026-11-24 12:01 | skill 评估 | 已否决 | a.md | steps=abc',
      '- 2026-11-24 12:02 | skill 评估 | 跳过（用户决定） | — | —',
      '- 2026-11-24 12:03 | skill 评估 | 跳过（本卡不再评估） | — | —',
      '- 2026-11-24 12:04 | skill 评估 | 无 skill 可评 | — | steps=abc',
    ]));
    ok('识别：五种结果都算合法', all.length === 5 && all.every((r) => r.legal), JSON.stringify(all.map((r) => r.result)));
    ok('识别：指纹从证据段取', all[0].fingerprint === 'abc');

    const bad = parseSkillEvals(body(['- 2026-11-24 12:00 | skill 评估（子代理未返回） | 失败 | — | —']));
    ok('识别：动作段以 skill 评估开头、结果不是五种 → 是评估行但不合法', bad.length === 1 && !bad[0].legal);
    ok('识别：动作段中间出现这几个字不算', parseSkillEvals(body(['- 2026-11-24 12:00 | 改契约：新增步骤归属评估记录 | 成功 | — | —'])).length === 0);
    ok('识别：只看执行史节，关键决策里的字样不算', parseSkillEvals(body([])).length === 0);
    ok('识别：评估派发行不是评估行', parseSkillEvals(body(['- 2026-11-24 12:00 | 评估派发 → 子代理A（attempt 1）| — | — | —'])).length === 0);

    // F8（复审 I-06、审计 N6）：动作段要恰好是「skill 评估」才合法；「步骤归属评估」这个同义词不再认。
    // 否则动作段宽到"含这几个字就算"，结果段却按五种判，一行自评写上"已确认"就能冒充评估记录。
    ok('识别：动作段写「步骤归属评估」→ 不算评估行', parseSkillEvals(body(['- 2026-11-24 12:00 | 步骤归属评估 | 已确认 | a.md | steps=abc'])).length === 0);
    const selfRated = parseSkillEvals(body(['- 2026-11-24 12:00 | skill 评估（自评） | 已确认 | a.md | steps=abc']));
    ok('识别：动作段是「skill 评估（自评）」、结果段合法 → 是评估行但不合法', selfRated.length === 1 && !selfRated[0].legal, JSON.stringify(selfRated));
    const padded = parseSkillEvals(body(['- 2026-11-24 12:00 | skill 评估 | 已确认 | a.md | steps=abc', '- 2026-11-24 12:01 | skill  评估 | 已否决 | a.md | steps=abc']));
    ok('识别：动作段恰好是「skill 评估」（中间空格随意）→ 合法', padded.length === 2 && padded.every((r) => r.legal), JSON.stringify(padded));
    const suffixed = parseSkillEvals(body(['- 2026-11-24 12:00 | skill 评估记录 | 已确认 | a.md | steps=abc']));
    ok('识别：以「skill 评估」开头的其他写法（后面带了字）→ 是评估行但不合法', suffixed.length === 1 && !suffixed[0].legal, JSON.stringify(suffixed));
  }

  /* ------------------------- 落盘后三项核对 ------------------------- */
  {
    const p = writeCard(TMP, 'no-record');
    ok('核对：没有记录 → 提醒没做过评估（只告警，不失败）', has(warns(p), '没有「skill 评估」记录') && checkCardReport(p).issues.length === 0);
    // P3：带步骤块的新卡也会出这条告警，说"旧卡只提醒"不准
    ok('核对：没有记录的告警写明「只提醒、不拦」，不再说「旧卡只提醒」', has(warns(p), '只提醒、不拦') && !has(warns(p), '旧卡只提醒'), warns(p).join('; '));

    const p2 = writeCard(TMP, 'failed-then-ok', { history: [OPEN, '- 2026-11-24 12:00 | skill 评估（子代理未返回） | 失败 | — | —'] });
    const w2 = warns(p2);
    ok('核对：只有失败行 → 按「评估未完成」告警，且不算评过', has(w2, '评估未完成') && has(w2, '没有「skill 评估」记录'));

    const g = goodCard(TMP, 'good');
    ok('核对：记录、指纹、结论表都对 → 没有相关告警', !EVAL_WORDS.some((n) => has(warns(g), n)), warns(g).join('; '));

    // 定稿 §13 #13：失败行之后重试成功，以最后一行合法的为准
    const retried = writeCard(TMP, 'failed-then-retry', { history: [OPEN, '- 2026-11-24 12:00 | skill 评估（子代理未返回） | 失败 | — | —'] });
    writeFileSync(join(dirname(retried), 'skill-eval.md'), rosterFile(['dev-feature']), 'utf8');
    appendHistory(retried, evalLine('已确认', 'skill-eval.md', fpOf(retried)));
    ok('核对：失败行之后重试成功 → 不再按「评估未完成」告警', !EVAL_WORDS.some((n) => has(warns(retried), n)), warns(retried).join('; '));

    // 定稿 §13 #15：用户否决评估并点名了清单外的 skill，那个 skill 算进清单
    const vetoed = goodCard(TMP, 'vetoed', { result: '已否决', roster: ['dev-feature', 'user-named'] }, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: user-named, next: S3}\n  S3: {from: task, next: end}` });
    ok('核对：已否决的记录，用户点名的 skill 写进结论表清单 → from 不告警', !EVAL_WORDS.some((n) => has(warns(vetoed), n)), warns(vetoed).join('; '));

    const g2 = goodCard(TMP, 'good-root-path', { artifact: 'tasks/good-root-path/skill-eval.md' });
    ok('核对：结论表位置按项目根解析也行', !EVAL_WORDS.some((n) => has(warns(g2), n)), warns(g2).join('; '));

    const g3 = goodCard(TMP, 'tampered');
    {
      // 评估之后加了一步，没重评
      let t = readFileSync(g3, 'utf8');
      t = t.replace('  S3: {from: task, next: end}', '  S3: {from: task, next: S4}\n  S4: {from: task, next: end}').replace('- [ ] S3 收尾', '- [ ] S3 收尾\n- [ ] S4 多出来的');
      writeFileSync(g3, t, 'utf8');
    }
    ok('核对：评估之后加了步骤没重评 → 告警指纹不一致', has(warns(g3), '步骤在评估之后被改过'), warns(g3).join('; '));

    // 定稿 §13 #11：只改了勾选框那一行的文案，结构没动
    const reworded = goodCard(TMP, 'reworded');
    {
      let t = readFileSync(reworded, 'utf8');
      t = t.replace('- [ ] S3 收尾', '- [ ] S3 收尾（进行中）');
      writeFileSync(reworded, t, 'utf8');
    }
    ok('核对：只改了勾选框那一行的文案、没重评 → 告警指纹不一致', has(warns(reworded), '步骤在评估之后被改过'), warns(reworded).join('; '));

    // 定稿 §13 #12：「下一步」和 Resume 指针里写的是当前状态，评估之后只改这两节不算改步骤（上一条改的是步骤清单里的文案，才是改步骤）
    const nextOnly = rewriteCard(goodCard(TMP, 'next-only'), (t) => t
      .replace('## 下一步\n\n演示\n', '## 下一步\n\n演示（推进了一步）\n')
      .replace('- 做到哪：演示', '- 做到哪：演示（已推进）'));
    const nextOnlyText = readFileSync(nextOnly, 'utf8');
    const recordedFp = /steps=([0-9a-f]{12})/.exec(nextOnlyText)[1];
    ok('核对：评估之后只改「下一步」和「Resume 指针」两节 → 指纹不变、没有指纹相关告警', nextOnlyText.includes('推进了一步') && nextOnlyText.includes('已推进') && recordedFp === fpOf(nextOnly) && !has(warns(nextOnly), '指纹'), warns(nextOnly).join('; '));

    const nofp = goodCard(TMP, 'no-fp', { noFingerprint: true });
    ok('核对：评估行没写指纹 → 告警无法核对', has(warns(nofp), '没有 steps=<指纹>'), warns(nofp).join('; '));

    const off = goodCard(TMP, 'off-roster', { roster: ['dev-feature'] });
    {
      let t = readFileSync(off, 'utf8');
      const fp = stepsFingerprint({ ...frontOf(off).steps, S3: { from: 'not-in-roster', next: 'end' } }, checkCardReport(off).boxes);
      t = t.replace('S3: {from: task, next: end}', 'S3: {from: not-in-roster, next: end}').replace(/steps=[0-9a-f]+/, `steps=${fp}`);
      writeFileSync(off, t, 'utf8');
    }
    ok('核对：from 不在清单 → 告警', has(warns(off), '不在评估清单里') && has(warns(off), 'not-in-roster'), warns(off).join('; '));

    const src = goodCard(TMP, 'with-source', { roster: [] }, { source: 'flow-x@abcdef123456', steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: flow-x, next: S3}\n  S3: {from: task, next: end}` });
    ok('核对：from 是本卡来源里的工作流名 → 不告警', !has(warns(src), '不在评估清单里'), warns(src).join('; '));

    const lost = goodCard(TMP, 'lost-roster');
    rmSync(join(dirname(lost), 'skill-eval.md'));
    ok('核对：结论表丢了 → 告警记录不完整', has(warns(lost), '结论表找不到') && has(warns(lost), '不完整'), warns(lost).join('; '));

    const skip = goodCard(TMP, 'skipped', { result: '跳过（用户决定）', noFingerprint: true, roster: ['dev-feature'] }, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: who-knows, next: S3}\n  S3: {from: task, next: end}` });
    ok('核对：跳过的卡不核对指纹和 from', !EVAL_WORDS.some((n) => has(warns(skip), n)), warns(skip).join('; '));

    const empty = goodCard(TMP, 'no-skill', { result: '无 skill 可评', roster: [] }, { steps: STEPS_A });
    ok('核对：「无 skill 可评」的卡，from 只能是 task 或来源里的工作流名', has(warns(empty), '不在评估清单里') && !has(warns(empty), '结论表'), warns(empty).join('; '));

    const side = goodCard(TMP, 'side-name', { roster: ['dev-feature'] });
    ok('核对：结论表其他节里出现的名字不算清单', typeof readEvalRoster(join(dirname(side), 'skill-eval.md')) === 'object' && !readEvalRoster(join(dirname(side), 'skill-eval.md')).has('not-in-roster'));

    // 真实演练里碰到的写法：清单里的 skill 名被写成行内代码（带反引号），也要认
    const ticked = goodCard(TMP, 'ticked-roster');
    writeFileSync(join(dirname(ticked), 'skill-eval.md'), rosterFile(['dev-feature']).replace('| dev-feature |', '| `dev-feature` |'), 'utf8');
    ok('核对：结论表清单里 skill 名带反引号也算清单', !has(warns(ticked), '不在评估清单里') && !has(warns(ticked), '读不出'), warns(ticked).join('; '));
    ok('核对：清单节之外（逐步结论）的名字仍不算清单', !readEvalRoster(join(dirname(ticked), 'skill-eval.md')).has('not-in-roster'));

    // 契约 §12：步骤归属核对只告警，--strict 也不升级为失败（定稿 §5 留到实现时定，定为只告警）
    const strictOff = goodCard(TMP, 'strict-off-roster', { roster: ['dev-feature'] });
    {
      let t = readFileSync(strictOff, 'utf8');
      const fp = stepsFingerprint({ ...frontOf(strictOff).steps, S3: { from: 'not-in-roster', next: 'end' } }, checkCardReport(strictOff).boxes);
      t = t.replace('S3: {from: task, next: end}', 'S3: {from: not-in-roster, next: end}').replace(/steps=[0-9a-f]+/, `steps=${fp}`);
      writeFileSync(strictOff, t, 'utf8');
    }
    const strictR = checkCardReport(strictOff, { strict: true });
    ok('--strict：步骤归属核对只告警，不升级为失败（契约 §12）', strictR.ok && strictR.issues.length === 0 && has(strictR.warnings, '不在评估清单里'), JSON.stringify(strictR.issues));
    const strictLegacy = checkCardReport(writeCard(TMP, 'strict-legacy'), { strict: true });
    ok('--strict：没有评估记录的存量卡仍不失败（契约 §4.7 第 4 条）', strictLegacy.ok && strictLegacy.issues.length === 0 && has(strictLegacy.warnings, '没有「skill 评估」记录'), JSON.stringify(strictLegacy.issues));

    // 契约 §4.7 第 4 条：没有步骤块的旧格式卡没有步骤可核，不带"没做过评估"的提醒
    const legacyDir = join(TMP, 'tasks', 'legacy-no-steps');
    mkdirSync(legacyDir, { recursive: true });
    const legacyP = join(legacyDir, 'task.md');
    writeFileSync(legacyP, '---\nid: legacy-no-steps\ntitle: 旧格式卡\nstatus: active\ncreated: 2026-11-01\nupdated: 2026-11-01\n---\n\n# 旧格式卡\n\n## 目标与验收\n\n- 做一件事\n', 'utf8');
    const legacyR = checkCardReport(legacyP);
    ok('核对：没有步骤块的旧格式卡不做步骤归属核对，也不提醒', legacyR.legacy && legacyR.ok && !has(legacyR.warnings, 'skill 评估'), JSON.stringify(legacyR.warnings));
    // recovery.md §1.2 同步了这个例外：旧格式卡的恢复摘要也不带"此卡未做 skill 评估"
    const legacyCtx = buildContext(legacyP, { head: 1, max: 1 }).join('\n');
    ok('恢复包：没有步骤块的旧格式卡不带「此卡未做 skill 评估」，并如实说明没有步骤块', !legacyCtx.includes('此卡未做 skill 评估') && legacyCtx.includes('这张卡没有步骤块'), legacyCtx);

    // F1（审计 W2、复审 I-12）：指纹固定 12 位。早先两边任一是对方前缀就算一致，记录里只写 1 位也能"对得上"。
    for (const len of [1, 4]) {
      const p = truncateFingerprint(`fp-prefix-${len}`, len);
      ok(`核对：评估行里的指纹只写了 ${len} 位 → 告警步骤在评估之后被改过`, has(warns(p), '步骤在评估之后被改过'), warns(p).join('; '));
    }
    // 正例：完整 12 位就一致；证据段写成大写十六进制也算（parseSkillEvals 取指纹时转成小写）
    const upperFp = rewriteCard(goodCard(TMP, 'fp-upper'), (t) => t.replace(/steps=[0-9a-f]+/, (m) => m.toUpperCase()));
    ok('核对：完整 12 位的指纹（写成大写）与当前一致 → 不告警', !has(warns(upperFp), '步骤在评估之后被改过'), warns(upperFp).join('; '));

    // F8 落盘后：动作段不恰好是「skill 评估」的行，一个按"没做过评估"、一个按"评估未完成"告警
    const synonym = rewriteCard(goodCard(TMP, 'synonym'), (t) => t.replace('| skill 评估 |', '| 步骤归属评估 |'));
    ok('核对：动作段写「步骤归属评估」的行不算评估记录 → 按「没做过评估」提醒，不说"没做完"', has(warns(synonym), '没有「skill 评估」记录') && !has(warns(synonym), '评估未完成'), warns(synonym).join('; '));
    const selfRateCard = rewriteCard(goodCard(TMP, 'self-rated'), (t) => t.replace('| skill 评估 |', '| skill 评估（自评） |'));
    ok('核对：动作段是「skill 评估（自评）」、结果段合法 → 仍按「评估未完成」告警，并说明是动作段不合法', has(warns(selfRateCard), '评估未完成') && has(warns(selfRateCard), '动作段不是恰好「skill 评估」') && !has(warns(selfRateCard), '结果段不是五种之一'), warns(selfRateCard).join('; '));
    ok('核对：结果段不合法的行，告警说明的是结果段', has(warns(p2), '评估未完成') && has(warns(p2), '结果段不是五种之一'), warns(p2).join('; '));
  }

  /* ------------------------- 落盘前校验 ------------------------- */
  {
    const plain = writeCard(TMP, 'pf-no-record');
    ok('落盘前：没有评估行 → 不通过', !preflight(plain).ok && preflight(plain).problems.some((p) => p.includes('没有结果段合法的「skill 评估」行')));

    const okCard = goodCard(TMP, 'pf-ok');
    ok('落盘前：记录、指纹、清单都对 → 通过', preflight(okCard).ok, preflight(okCard).problems.join('; '));

    const badFp = goodCard(TMP, 'pf-bad-fp');
    {
      let t = readFileSync(badFp, 'utf8');
      t = t.replace(/steps=[0-9a-f]+/, 'steps=000000000000');
      writeFileSync(badFp, t, 'utf8');
    }
    ok('落盘前：指纹对不上 → 不通过', !preflight(badFp).ok && preflight(badFp).problems.some((p) => p.includes('指纹对不上')));

    const noFrom = goodCard(TMP, 'pf-no-from', {}, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {next: S3}\n  S3: {from: task, next: end}` });
    ok('落盘前：新卡有步骤没写 from → 不通过', !preflight(noFrom).ok && preflight(noFrom).problems.some((p) => p.includes('S2 没写 from')));

    const offRoster = goodCard(TMP, 'pf-off-roster', { roster: ['dev-feature'] }, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: user-named, next: S3}\n  S3: {from: task, next: end}` });
    ok('落盘前：from 不在清单 → 不通过', !preflight(offRoster).ok && preflight(offRoster).problems.some((p) => p.includes('不在合法范围')));
    ok('落盘前：用户点名的 skill 用 --allow-skill 传入 → 通过', preflight(offRoster, { allowSkills: ['user-named'] }).ok, preflight(offRoster, { allowSkills: ['user-named'] }).problems.join('; '));
    // 定稿 §13 #15 的落盘前一半：用户否决评估并点名了清单外的 skill，名字已写进结论表清单，草稿照用户指定的版本写 from
    const VETO_STEPS = `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: user-named, next: S3}\n  S3: {from: task, next: end}`;
    const vetoedDraft = goodCard(TMP, 'pf-vetoed', { result: '已否决', roster: ['dev-feature', 'user-named'] }, { steps: VETO_STEPS });
    ok('落盘前：评估结果「已否决」、用户点名的 skill 已写进结论表清单 → 通过', preflight(vetoedDraft).ok, detailOf(preflight(vetoedDraft)));
    const vetoedUnlisted = goodCard(TMP, 'pf-vetoed-unlisted', { result: '已否决', roster: ['dev-feature'] }, { steps: VETO_STEPS });
    ok('落盘前：同样是「已否决」，点名的 skill 没写进清单 → 不通过（上一条是因为写进了清单才过）', problemHas(preflight(vetoedUnlisted), '不在合法范围'), detailOf(preflight(vetoedUnlisted)));

    const broken = goodCard(TMP, 'pf-broken');
    {
      let t = readFileSync(broken, 'utf8');
      t = t.replace('- [ ] S3 收尾', '');
      writeFileSync(broken, t, 'utf8');
    }
    ok('落盘前：结构错误 → 不通过，并标明是结构问题', !preflight(broken).ok && preflight(broken).problems.some((p) => p.startsWith('结构：')));

    const loose = goodCard(TMP, 'pf-loose', {}, { file: 'draft.md', dirName: 'drafts' });
    ok('落盘前：草稿不在同名目录下 → 不因此不通过', preflight(loose).ok, preflight(loose).problems.join('; '));

    const srcCard = goodCard(TMP, 'pf-source', { roster: ['dev-feature'] }, { source: 'flow-x@abcdef123456', steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: flow-x, next: S3}\n  S3: {from: task, next: end}` });
    ok('落盘前：骨架实例化的卡（from 是工作流名）→ 通过', preflight(srcCard).ok, preflight(srcCard).problems.join('; '));

    // 定稿 §13 #33：清单为空，记「无 skill 可评」，不建结论表
    const noSkill = goodCard(TMP, 'pf-no-skill', { result: '无 skill 可评', roster: [] }, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}` });
    rmSync(join(dirname(noSkill), 'skill-eval.md'));
    ok('落盘前：「无 skill 可评」的卡，指纹对就通过，不需要结论表', preflight(noSkill).ok, preflight(noSkill).problems.join('; '));
    const noSkillOff = goodCard(TMP, 'pf-no-skill-off', { result: '无 skill 可评', roster: [] });
    ok('落盘前：「无 skill 可评」的卡，from 写了 skill 名 → 不通过', !preflight(noSkillOff).ok && preflight(noSkillOff).problems.some((p) => p.includes('不在合法范围')), preflight(noSkillOff).problems.join('; '));

    const skipCard = goodCard(TMP, 'pf-skip', { result: '跳过（本卡不再评估）', noFingerprint: true, roster: ['dev-feature'] }, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: user-named, next: S3}\n  S3: {from: task, next: end}` });
    ok('落盘前：跳过的卡不查指纹，但 from 仍要在合法范围', !preflight(skipCard).ok && preflight(skipCard).problems.every((p) => !p.includes('指纹')), preflight(skipCard).problems.join('; '));
    ok('落盘前：跳过的卡，用户点名后放行', preflight(skipCard, { allowSkills: ['user-named'] }).ok);

    // 已有卡：只查本次新增或改动过的步骤
    const OLD = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {next: S3}\n  S3: {next: end}`;
    const OLD_BODY = `- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 测试`;
    const base = writeCard(TMP, 'pf-base', { steps: OLD, body: OLD_BODY, status: 'done' });
    const ADD = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {next: S3}\n  S3: {next: S4}\n  S4: {from: dev-feature, next: end}`;
    const ADD_BODY = `${OLD_BODY}\n- [ ] S4 写验证报告`;
    const draftAdd = goodCard(TMP, 'pf-add', {}, { steps: ADD, body: ADD_BODY });
    ok('落盘前：已有卡只查新增的步骤，没写 from 的旧步骤不拦', preflight(draftAdd, { base }).ok, preflight(draftAdd, { base }).problems.join('; '));
    const REORDER = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {next: S4}\n  S3: {next: end}\n  S4: {from: dev-feature, next: S3}`;
    const draftRe = goodCard(TMP, 'pf-reorder', {}, { steps: REORDER, body: ADD_BODY });
    ok('落盘前：调了顺序的旧步骤算改动过，没写 from 会被拦', !preflight(draftRe, { base }).ok && preflight(draftRe, { base }).problems.some((p) => p.includes('S2 没写 from')), preflight(draftRe, { base }).problems.join('; '));
    const SUB = `  entry: S1\n  current: S3.1\n  S1: {from: task, next: S2}\n  S2: {next: S3}\n  S3: {next: S3.1}\n  S3.1: {from: dev-feature, next: end}`;
    const SUB_BODY = `- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 测试\n  - [ ] S3.1 skill:dev-feature 先写测试`;
    const draftSub = goodCard(TMP, 'pf-sub', {}, { steps: SUB, body: SUB_BODY });
    ok('落盘前：给未勾的旧步骤加子步骤，旧步骤没写 from 不拦', preflight(draftSub, { base }).ok, preflight(draftSub, { base }).problems.join('; '));
    ok('落盘前：--base 指向不存在的卡 → 不通过', !preflight(draftAdd, { base: join(TMP, 'nope', 'task.md') }).ok);

    // 定稿 §13 #8：旧步骤的 from 指向别的 skill（例如已下线的），这次没动它
    const OLD_OFF = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: gone-skill, next: S3}\n  S3: {from: task, next: end}`;
    const baseOff = writeCard(TMP, 'pf-base-off', { steps: OLD_OFF, body: OLD_BODY, status: 'done' });
    const draftAddOff = goodCard(TMP, 'pf-add-off', {}, {
      steps: `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: gone-skill, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: dev-feature, next: end}`,
      body: ADD_BODY,
    });
    ok('落盘前：旧步骤的 from 指向别的 skill、这次没动它 → 不拦', preflight(draftAddOff, { base: baseOff }).ok, preflight(draftAddOff, { base: baseOff }).problems.join('; '));
    ok('落盘后：同一个 from 不在结论表清单 → 告警', has(warns(draftAddOff), 'gone-skill'), warns(draftAddOff).join('; '));

    // F1 落盘前：记录里的指纹截短了，证明不了这份草稿就是评估过的那份
    const pfShort = truncateFingerprint('pf-fp-prefix', 4);
    ok('落盘前：评估行里的指纹截短成 4 位 → 不通过（指纹对不上）', problemHas(preflight(pfShort), '指纹对不上'), detailOf(preflight(pfShort)));

    // F8 落盘前：动作段不恰好是「skill 评估」→ 没有合法评估行
    const pfSynonym = rewriteCard(goodCard(TMP, 'pf-synonym'), (t) => t.replace('| skill 评估 |', '| 步骤归属评估 |'));
    ok('落盘前：动作段写「步骤归属评估」→ 不通过（没有结果段合法的评估行）', problemHas(preflight(pfSynonym), '没有结果段合法的「skill 评估」行'), detailOf(preflight(pfSynonym)));
    const pfSelfRate = rewriteCard(goodCard(TMP, 'pf-self-rated'), (t) => t.replace('| skill 评估 |', '| skill 评估（自评） |'));
    ok('落盘前：动作段是「skill 评估（自评）」→ 不通过（没有结果段合法的评估行）', problemHas(preflight(pfSelfRate), '没有结果段合法的「skill 评估」行'), detailOf(preflight(pfSelfRate)));

    // F6（复审 I-03）：点名的 skill 要补进结论表清单，否则落盘后 check 一直告警——落盘前提醒一句
    const named = preflight(offRoster, { allowSkills: ['user-named'] });
    ok('落盘前：用了 --allow-skill → notes 里提醒把点名的 skill 补进结论表清单', named.ok && has(named.notes, '用户点名的 skill（user-named）要补进结论表「清单」一节'), JSON.stringify(named.notes));
    ok('落盘前：点了多个 skill → 名字用顿号隔开', has(preflight(offRoster, { allowSkills: ['user-named', 'another-one'] }).notes, '（user-named、another-one）'));
    ok('落盘前：没用 --allow-skill → 没有这条提醒', !has(preflight(okCard).notes, '补进结论表'));

    // F7（复审 I-18）：落盘前也要看得到结构告警（例如位置告警），不然落盘后才发现；告警不改判定
    const positionDraft = goodCard(TMP, 'pf-position', { roster: ['dev-feature'] }, {
      steps: `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: task, next: S5}\n  S5: {from: dev-feature, next: S3}\n  S3: {from: task, next: end}`,
      body: `- [x] S1 设计\n- [x] S2 实现\n- [ ] S5 先写测试\n- [ ] S3 显示`,
    });
    const positionR = preflight(positionDraft);
    ok('落盘前：新步骤串在当前步骤之前的草稿 → 通过，warnings 里带着位置告警', positionR.ok && has(positionR.warnings, '路线上') && has(positionR.warnings, 'S5'), JSON.stringify(positionR.warnings));
    ok('落盘前：返回值里 notes、warnings 都是数组，ok 与 problems 照旧', Array.isArray(positionR.notes) && Array.isArray(positionR.warnings) && typeof positionR.ok === 'boolean' && Array.isArray(positionR.problems));
    ok('落盘前：结构不通过的草稿，返回值里也带着结构告警', !preflight(broken).ok && Array.isArray(preflight(broken).warnings) && Array.isArray(preflight(broken).notes));

    // N-03：草稿阶段结论表还没落盘，按规则用 --eval 指定别处的。校验自己找到了清单，就不该再转发 checkCard 那条
    // "结论表找不到：评估记录不完整"——它跟"通过"的判定打架，照着"要处理"去做会白忙（落盘后结论表进了卡目录，它自然消失）。
    const elsewhere = goodCard(TMP, 'pf-eval-elsewhere');
    rmSync(join(dirname(elsewhere), 'skill-eval.md'));
    const evalElsewhere = join(TMP, 'elsewhere', 'skill-eval.md');
    mkdirSync(dirname(evalElsewhere), { recursive: true });
    writeFileSync(evalElsewhere, rosterFile(['dev-feature']), 'utf8');
    const withEval = preflight(elsewhere, { eval: evalElsewhere });
    ok('落盘前：用 --eval 指定了别处的结论表 → 通过，warnings 里没有「结论表找不到」，notes 提醒落盘时把结论表放到位', withEval.ok && !has(withEval.warnings, '结论表找不到') && has(withEval.notes, '落盘时把结论表放到评估行写的位置'), JSON.stringify(withEval));
    const withoutEval = preflight(elsewhere);
    ok('落盘前：不带 --eval、结论表确实找不到 → 不通过，那条告警照旧有', !withoutEval.ok && problemHas(withoutEval, '找不到评估清单') && has(withoutEval.warnings, '结论表找不到'), JSON.stringify(withoutEval));
    const evalMissing = preflight(elsewhere, { eval: join(TMP, 'elsewhere', 'nope.md') });
    ok('落盘前：--eval 指向的文件不存在 → 不通过，「结论表找不到」的告警留着（确实没找到）', !evalMissing.ok && has(evalMissing.warnings, '结论表找不到'), JSON.stringify(evalMissing));

    // F4（复审 I-04，用户已批准）：现有卡里已勾的步骤不得改动——只在带 --base 时查。
    // 允许在已勾的步骤后面插新步骤（新 id 不算"原有步骤"）；不允许把原有步骤挪走、删掉，或调到它前面。
    const F4_STEPS = `  entry: S1\n  current: S2\n  S1: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`;
    const F4_BODY = `- [x] S1 设计\n- [ ] S2 实现\n- [ ] S3 测试`;
    const f4 = (name, cardOpts, baseOpts = {}) => ({
      base: writeCard(TMP, `f4-base-${name}`, { steps: F4_STEPS, body: F4_BODY, ...baseOpts }),
      draft: goodCard(TMP, `f4-${name}`, {}, { steps: F4_STEPS, body: F4_BODY, ...cardOpts }),
    });
    const f4Insert = f4('insert', {
      steps: `  entry: S1\n  current: S2\n  S1: {from: task, next: S9}\n  S9: {from: dev-feature, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`,
      body: `- [x] S1 设计\n- [ ] S9 先写测试\n- [ ] S2 实现\n- [ ] S3 测试`,
    });
    ok('落盘前：已勾的步骤后面插入新步骤 → 通过', pfBase(f4Insert).ok, detailOf(pfBase(f4Insert)));
    const f4Reopen = f4('reopen', {
      steps: `  entry: S1\n  current: S1\n  S1: {from: task, next: S1.1}\n  S1.1: {from: dev-feature, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`,
      body: `- [ ] S1 设计（返工）\n  - [ ] S1.1 skill:dev-feature 补设计\n- [ ] S2 实现\n- [ ] S3 测试`,
    });
    ok('落盘前：已勾的步骤被反勾（返工）后加子步骤 → 通过', pfBase(f4Reopen).ok, detailOf(pfBase(f4Reopen)));
    const f4From = f4('from', { steps: F4_STEPS.replace('S1: {from: task', 'S1: {from: dev-feature') });
    ok('落盘前：已勾的步骤的 from 被改 → 不通过', problemHas(pfBase(f4From), '已勾的步骤 S1 的 from 被改了（原 task，现 dev-feature）'), detailOf(pfBase(f4From)));
    const f4Deleted = f4('deleted', {
      steps: `  entry: S1\n  current: S3\n  S1: {from: task, next: S3}\n  S3: {from: task, next: end}`,
      body: `- [x] S1 设计\n- [ ] S3 测试`,
    });
    ok('落盘前：已勾的步骤后面的原有步骤被删 → 不通过', problemHas(pfBase(f4Deleted), '已勾的步骤 S1 后面的原有步骤 S2 走不到了'), detailOf(pfBase(f4Deleted)));
    const f4Moved = f4('moved', {
      steps: `  entry: S2\n  current: S2\n  S2: {from: task, next: S1}\n  S1: {from: task, next: S3}\n  S3: {from: task, next: end}`,
      body: `- [ ] S2 实现\n- [x] S1 设计\n- [ ] S3 测试`,
    });
    ok('落盘前：已勾的步骤被挪到未勾的原有步骤后面 → 不通过，提示「排到了它前面」', problemHas(pfBase(f4Moved), '已勾的步骤 S1 的前后位置变了（原有步骤 S2 原来不在它前面，现在排到了它前面）'), detailOf(pfBase(f4Moved)));
    const f4Removed = f4('removed', {
      steps: `  entry: S2\n  current: S2\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`,
      body: `- [ ] S2 实现\n- [ ] S3 测试`,
    });
    ok('落盘前：已勾的步骤被删 → 不通过', problemHas(pfBase(f4Removed), '已勾的步骤 S1 被删了'), detailOf(pfBase(f4Removed)));
    const f4Implicit = f4('implicit', {}, { steps: F4_STEPS.replace('S1: {from: task, ', 'S1: {') });
    ok('落盘前：已勾的步骤原来没写 from、草稿补写 task → 通过', pfBase(f4Implicit).ok, detailOf(pfBase(f4Implicit)));
    ok('落盘前：已勾步骤的核对只在带 --base 时做', preflight(f4From.draft).ok, preflight(f4From.draft).problems.join('; '));
    // 决策与循环：可达性要沿全部分支和循环体、出口走
    const F4_DECISION = `  entry: S1\n  current: S2\n  S1: {from: task, next: S2}\n  S2: {from: task, type: decision, decided: D1, branches: [{go: S3, if: A}, {go: S4, if: B}]}\n  S3: {from: task, skip: D1, next: S5}\n  S4: {from: task, next: S5}\n  S5: {from: task, next: end}`;
    const F4_DECISION_BODY = `- [x] S1 设计\n- [ ] S2 判断\n- [ ] S3 甲\n- [ ] S4 乙\n- [ ] S5 收尾`;
    const f4Branch = f4('branch', {
      steps: F4_DECISION.replace('S4: {from: task, next: S5}', 'S4: {from: task, next: S9}\n  S9: {from: dev-feature, next: S5}'),
      body: F4_DECISION_BODY.replace('- [ ] S5 收尾', '- [ ] S9 先写测试\n- [ ] S5 收尾'),
    }, { steps: F4_DECISION, body: F4_DECISION_BODY });
    ok('落盘前：决策分支后面插了新步骤，原有步骤仍走得到 → 通过', pfBase(f4Branch).ok, detailOf(pfBase(f4Branch)));
    const f4Orphan = f4('orphan', {
      steps: F4_DECISION
        .replace('S3: {from: task, skip: D1, next: S5}', 'S3: {from: task, skip: D1, next: end}')
        .replace('S4: {from: task, next: S5}', 'S4: {from: task, next: end}'),
      body: F4_DECISION_BODY,
    }, { steps: F4_DECISION, body: F4_DECISION_BODY });
    ok('落盘前：已勾的步骤后面更远的原有步骤被挪成走不到 → 不通过', problemHas(pfBase(f4Orphan), '已勾的步骤 S1 后面的原有步骤 S5 走不到了'), detailOf(pfBase(f4Orphan)));
    const F4_LOOP = `  entry: S1\n  current: S4\n  S1: {from: task, next: S4}\n  S4: {from: task, type: loop, over: [a], body: [S2, S3], exit: S5}\n  S2: {from: task, next: S3}\n  S3: {from: task}\n  S5: {from: task, next: end}`;
    const F4_LOOP_BODY = `- [x] S1 设计\n- [ ] S4 循环\n- [ ] S2 循环甲\n- [ ] S3 循环乙\n- [ ] S5 收尾`;
    const f4Loop = f4('loop', {
      steps: F4_LOOP.replace('exit: S5}', 'exit: S9}\n  S9: {from: dev-feature, next: S5}'),
      body: F4_LOOP_BODY.replace('- [ ] S5 收尾', '- [ ] S9 先写测试\n- [ ] S5 收尾'),
    }, { steps: F4_LOOP, body: F4_LOOP_BODY });
    ok('落盘前：循环出口后面插了新步骤，循环体和出口后的原有步骤仍走得到 → 通过', pfBase(f4Loop).ok, detailOf(pfBase(f4Loop)));

    // 第二轮（复审 N-01、N-02）：第 ③ 条不看"直接前驱是谁"，改看"原有步骤之间的先后关系变没变"。
    // 早先比的是直接前驱：返工后面还有已勾步骤的那一步（S1 反勾、下挂新子步骤）时，后面已勾步骤的直接前驱
    // 从 S1 变成新子步骤，被算成"前面是谁变了"；标了跳过的新阶段步骤放在两个已勾步骤之间同理。两种都是规则允许的。
    const F4B_STEPS = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}`;
    const F4B_BODY = `- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 测试\n- [ ] S4 发布`;
    const f4b = (name, cardOpts, baseOpts = {}) => ({
      base: writeCard(TMP, `f4b-base-${name}`, { steps: F4B_STEPS, body: F4B_BODY, ...baseOpts }),
      draft: goodCard(TMP, `f4b-${name}`, {}, { steps: F4B_STEPS, body: F4B_BODY, ...cardOpts }),
    });
    const f4bReopen = f4b('reopen', {
      steps: `  entry: S1\n  current: S1\n  S1: {from: task, next: S1.1}\n  S1.1: {from: dev-feature, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}`,
      body: `- [ ] S1 设计\n  - [ ] S1.1 skill:dev-feature 重做设计\n- [x] S2 实现\n- [ ] S3 测试\n- [ ] S4 发布`,
    });
    ok('落盘前：返工后面还有已勾步骤的那一步（反勾 S1、下挂 S1.1）→ 通过', pfBase(f4bReopen).ok, detailOf(pfBase(f4bReopen)));
    const f4bReopen2 = f4b('reopen-2', {
      steps: `  entry: S1\n  current: S1\n  S1: {from: task, next: S1.1}\n  S1.1: {from: dev-feature, next: S1.2}\n  S1.2: {from: dev-feature, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}`,
      body: `- [ ] S1 设计\n  - [ ] S1.1 skill:dev-feature 重做设计\n  - [ ] S1.2 skill:dev-feature 重新评审\n- [x] S2 实现\n- [ ] S3 测试\n- [ ] S4 发布`,
    });
    ok('落盘前：返工时挂两层子步骤（S1.1、S1.2）→ 通过', pfBase(f4bReopen2).ok, detailOf(pfBase(f4bReopen2)));
    const f4bSkipped = f4b('skipped', {
      steps: `  entry: S1\n  current: S3\n  S1: {from: task, next: S9}\n  S9: {from: dev-feature, skip: D1, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}`,
      body: `- [x] S1 设计\n- [ ] S9 先写测试\n- [x] S2 实现\n- [ ] S3 测试\n- [ ] S4 发布`,
    });
    ok('落盘前：标了跳过的新阶段步骤放在两个已勾步骤之间 → 通过，且没有位置告警（跳过的节点透明）', pfBase(f4bSkipped).ok && !has(pfBase(f4bSkipped).warnings, '路线上'), JSON.stringify(pfBase(f4bSkipped)));
    const f4bMoved = f4b('moved', {
      steps: `  entry: S2\n  current: S3\n  S2: {from: task, next: S1}\n  S1: {from: task, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}`,
      body: `- [x] S2 实现\n- [x] S1 设计\n- [ ] S3 测试\n- [ ] S4 发布`,
    });
    const f4bMovedR = pfBase(f4bMoved);
    ok('落盘前：已勾的 S2 被挪到已勾的 S1 前面（入口改成 S2）→ 不通过，提示里有「排到了它前面」', problemHas(f4bMovedR, '已勾的步骤 S1 的前后位置变了（原有步骤 S2 原来不在它前面，现在排到了它前面）') && problemHas(f4bMovedR, '已勾的步骤 S2 的前后位置变了（原有步骤 S1 原来在它前面，现在走不到它了）'), detailOf(f4bMovedR));
    // 已勾步骤 S2 的前面有一个未勾的原有步骤 S5：删掉它，由第 ③ 条报"走不到它了"（S5 也在已勾的 S1 后面，第 ④ 条同时报一条）
    const F4C_STEPS = `  entry: S1\n  current: S5\n  S1: {from: task, next: S5}\n  S5: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`;
    const F4C_BODY = `- [x] S1 设计\n- [ ] S5 先写测试\n- [x] S2 实现\n- [ ] S3 测试`;
    const f4cDeleted = {
      base: writeCard(TMP, 'f4c-base', { steps: F4C_STEPS, body: F4C_BODY }),
      draft: goodCard(TMP, 'f4c-deleted', {}, { steps: `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`, body: `- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 测试` }),
    };
    ok('落盘前：已勾步骤前面的原有步骤被删 → 不通过（第 ③ 条报「走不到它了」，第 ④ 条也报一条）', problemHas(pfBase(f4cDeleted), '已勾的步骤 S2 的前后位置变了（原有步骤 S5 原来在它前面，现在走不到它了）') && problemHas(pfBase(f4cDeleted), '已勾的步骤 S1 后面的原有步骤 S5 走不到了'), detailOf(pfBase(f4cDeleted)));
    const f4bPlain = f4b('plain', {
      steps: `  entry: S1\n  current: S3\n  S1: {from: task, next: S9}\n  S9: {from: dev-feature, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}`,
      body: `- [x] S1 设计\n- [ ] S9 先写测试\n- [x] S2 实现\n- [ ] S3 测试\n- [ ] S4 发布`,
    });
    ok('落盘前：没标跳过的新步骤插在两个已勾步骤之间 → 已勾步骤的核对不拦（它是新节点），但有位置告警', pfBase(f4bPlain).ok && has(pfBase(f4bPlain).warnings, '路线上') && has(pfBase(f4bPlain).warnings, 'S9'), JSON.stringify(pfBase(f4bPlain)));

    // F5（复审 I-07，用户已批准）：说过"这次不评估"的卡，加步骤或改步骤要照常评估；"本卡不再评估"的不拦
    const F5_STEPS = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: task, next: S3}\n  S3: {from: task, next: end}`;
    const F5_BODY = `- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 测试`;
    const F5_ONCE = { result: '跳过（用户决定）', noFingerprint: true };
    const F5_FOREVER = { result: '跳过（本卡不再评估）', noFingerprint: true };
    const F5_ADDED = {
      steps: `${F5_STEPS.replace('next: end}', 'next: S4}')}\n  S4: {from: task, next: end}`,
      body: `${F5_BODY}\n- [ ] S4 新加的一步`,
    };
    const f5 = (name, evalOpts, cardOpts = { steps: F5_STEPS, body: F5_BODY }) => ({
      base: writeCard(TMP, `f5-base-${name}`, { steps: F5_STEPS, body: F5_BODY }),
      draft: goodCard(TMP, `f5-${name}`, evalOpts, cardOpts),
    });
    const f5Same = f5('same', F5_ONCE);
    ok('落盘前：「跳过（用户决定）」的卡，步骤没动 → 通过', pfBase(f5Same).ok, detailOf(pfBase(f5Same)));
    const f5Added = f5('added', F5_ONCE, F5_ADDED);
    ok('落盘前：「跳过（用户决定）」的卡加了步骤 → 不通过，提示先评估', problemHas(pfBase(f5Added), '上次是「跳过（用户决定）」'), detailOf(pfBase(f5Added)));
    const f5Reworded = f5('reworded', F5_ONCE, { steps: F5_STEPS, body: F5_BODY.replace('- [ ] S3 测试', '- [ ] S3 测试（改了文案）') });
    ok('落盘前：「跳过（用户决定）」的卡只改了步骤文案 → 也不通过', problemHas(pfBase(f5Reworded), '上次是「跳过（用户决定）」'), detailOf(pfBase(f5Reworded)));
    const f5Forever = f5('forever', F5_FOREVER, F5_ADDED);
    ok('落盘前：「跳过（本卡不再评估）」的卡加了步骤 → 不因这条被拦', pfBase(f5Forever).ok, detailOf(pfBase(f5Forever)));
    const f5ForeverBad = f5('forever-off', F5_FOREVER, { ...F5_ADDED, steps: F5_ADDED.steps.replace('S4: {from: task', 'S4: {from: not-in-roster') });
    ok('落盘前：「跳过（本卡不再评估）」不是无条件放行——新步骤的 from 不合法照拦，且不提重评', problemHas(pfBase(f5ForeverBad), '不在合法范围') && !pfBase(f5ForeverBad).problems.some((p) => p.includes('上次是「跳过')), detailOf(pfBase(f5ForeverBad)));
    ok('落盘前：「这次不评估」的核对只在带 --base 时做', preflight(f5Added.draft).ok, preflight(f5Added.draft).problems.join('; '));
  }

  /* ------------------------- 收据核对（只提醒） ------------------------- */
  {
    // F10：从 skill 提取的步骤（文案带 skill:<名字> 前缀），执行史里要有它的展开或实例化收据。
    // 只提醒：没有收据步骤照样能做，但落盘时漏了没人会发现（真实演练里漏过重排和展开的收据）。
    const EXTRACT_STEPS = `  entry: S1\n  current: S1.1\n  S1: {from: dev-feature, next: S1.1}\n  S1.1: {from: dev-feature, next: S1.2}\n  S1.2: {from: dev-feature, next: end}`;
    const EXTRACT_BODY = `- [ ] S1 按 dev-feature 规范实现（2 步）\n  - [ ] S1.1 skill:dev-feature 先写测试\n  - [ ] S1.2 skill:dev-feature 再实现`;
    const extractCard = (name, history = [OPEN], opts = {}) => goodCard(TMP, name, { roster: ['dev-feature'], ...opts }, { steps: EXTRACT_STEPS, body: EXTRACT_BODY, history });
    const bodyOf = (p) => readFileSync(p, 'utf8').replace(/^---\n[\s\S]*?\n---/, '');
    const missingOf = (p) => missingReceipts(frontOf(p).steps, checkCardReport(p).boxes, bodyOf(p));
    const RECEIPT_MSG = '找不到它的收据';

    const expanded = extractCard('rcpt-expand', [OPEN, '- 2026-11-24 12:30 | 展开 S1 → dev-feature（2 步） | 成功 | — | —']);
    ok('收据：有 skill: 前缀的步骤、执行史里有「展开 … → dev-feature」收据 → 不告警', !has(warns(expanded), RECEIPT_MSG) && missingOf(expanded).length === 0, warns(expanded).join('; '));
    const instProse = extractCard('rcpt-prose', [OPEN, '- 2026-11-24 12:30 | 实例化 dev-feature@prose | 成功 | — | —']);
    ok('收据：执行史里是「实例化 dev-feature@prose」收据 → 不告警', !has(warns(instProse), RECEIPT_MSG), warns(instProse).join('; '));
    const instHash = extractCard('rcpt-hash', [OPEN, '- 2026-11-24 12:30 | 实例化 dev-feature@abcdef123456 → S1–S2 | 成功 | — | —']);
    ok('收据：执行史里是「实例化 dev-feature@<hash> → …」收据 → 不告警', !has(warns(instHash), RECEIPT_MSG), warns(instHash).join('; '));
    const none = extractCard('rcpt-none');
    ok('收据：有提取步骤、执行史里没有收据 → 告警，点名 skill 并叫人补一行收据', has(warns(none), RECEIPT_MSG) && has(warns(none), 'skill:dev-feature') && has(warns(none), '补一行收据'), warns(none).join('; '));
    ok('收据：missingReceipts 返回缺收据的 skill 名', JSON.stringify(missingOf(none)) === JSON.stringify(['dev-feature']), JSON.stringify(missingOf(none)));
    ok('收据：--strict 也只告警，不升级为失败（契约 §12）', checkCardReport(none, { strict: true }).ok, JSON.stringify(checkCardReport(none, { strict: true }).issues));
    const noReceiptPreflight = preflight(none);
    ok('落盘前：缺收据 → 通过，notes 里提醒落盘时补收据', noReceiptPreflight.ok && has(noReceiptPreflight.notes, 'dev-feature') && has(noReceiptPreflight.notes, '落盘时在执行史补一行收据') && has(noReceiptPreflight.notes, '否则落盘后 check 会告警'), JSON.stringify(noReceiptPreflight.notes));
    ok('落盘前：缺收据的草稿，结构告警里也带着 check 的那句（落盘后会告警什么，落盘前就看得到）', has(noReceiptPreflight.warnings, RECEIPT_MSG), JSON.stringify(noReceiptPreflight.warnings));
    const lookalike = extractCard('rcpt-lookalike', [OPEN, '- 2026-11-24 12:30 | 展开 S1 → dev-feature-extra（2 步） | 成功 | — | —']);
    ok('收据：收据里的名字只是长得像（dev-feature-extra）→ 不算 dev-feature 的收据', has(warns(lookalike), RECEIPT_MSG), warns(lookalike).join('; '));
    // 收据写到别的节不算：执行史才是收据的家（workflows.md §3）
    const elsewhere = writeCard(TMP, 'rcpt-elsewhere', { steps: EXTRACT_STEPS, body: EXTRACT_BODY, evidence: '\n## 其他记录\n\n- 2026-11-24 12:30 | 展开 S1 → dev-feature（2 步） | 成功 | — | —\n' });
    ok('收据：收据行写在别的节里不算（只看执行史）', JSON.stringify(missingOf(elsewhere)) === JSON.stringify(['dev-feature']), JSON.stringify(missingOf(elsewhere)));
    const noEval = writeCard(TMP, 'rcpt-no-eval', { steps: EXTRACT_STEPS, body: EXTRACT_BODY });
    ok('收据：没有评估记录的存量卡不做这项核对（函数查得出，check 不告警）', !has(warns(noEval), RECEIPT_MSG) && missingOf(noEval).length === 1, warns(noEval).join('; '));
    const skeleton = goodCard(TMP, 'rcpt-skeleton', { roster: ['dev-feature'] }, { source: 'flow-x@abcdef123456', steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: flow-x, next: S3}\n  S3: {from: task, next: end}` });
    ok('收据：骨架实例化的卡（文案不带 skill: 前缀）不告警', !has(warns(skeleton), RECEIPT_MSG) && missingOf(skeleton).length === 0, warns(skeleton).join('; '));
    const skippedReceipt = extractCard('rcpt-skipped', [OPEN], { result: '跳过（用户决定）', noFingerprint: true });
    ok('收据：「跳过（用户决定）」的卡同样提醒缺收据', has(warns(skippedReceipt), RECEIPT_MSG), warns(skippedReceipt).join('; '));
    const multi = goodCard(TMP, 'rcpt-multi', { roster: ['dev-feature', 'other-skill'] }, {
      steps: `  entry: S1\n  current: S1.1\n  S1: {from: dev-feature, next: S1.1}\n  S1.1: {from: dev-feature, next: S1.2}\n  S1.2: {from: other-skill, next: end}`,
      body: `- [ ] S1 按规范实现（2 步）\n  - [ ] S1.1 skill:dev-feature 先写测试\n  - [ ] S1.2 skill:other-skill 再实现`,
      history: [OPEN, '- 2026-11-24 12:30 | 展开 S1 → dev-feature（1 步） | 成功 | — | —'],
    });
    ok('收据：多个 skill 各算各的——缺收据的报，有收据的不报', has(warns(multi), '从 other-skill 提取') && !has(warns(multi), '从 dev-feature 提取') && JSON.stringify(missingOf(multi)) === JSON.stringify(['other-skill']), warns(multi).join('; '));
  }

  /* ------------------------- 阶段证据开关 ------------------------- */
  {
    const checked = writeCard(TMP, 'evidence-no-flow', { body: '- [x] S1 准备\n- [x] S2 执行\n- [ ] S3 收尾' });
    ok('证据：没有 flow.yaml、按某 skill 做的步骤已勾无证据 → 也告警', has(warns(checked), '阶段步骤 S2'), warns(checked).join('; '));
    const shared = writeCard(TMP, 'evidence-shared', {
      body: '- [x] S1 准备\n- [x] S2 执行\n- [x] S3 收尾',
      steps: `  entry: S1\n  current: end\n  S1: {from: task, required: true, next: S2}\n  S2: {from: dev-feature, next: S3}\n  S3: {from: dev-feature, next: end}`,
      evidence: '\n## 验证记录\n\n- [S2, S3] 用户：已点头（2026-11-24 12:00）',
    });
    ok('证据：一行证据提到多个步骤，都算有', !has(warns(shared), '阶段步骤'), warns(shared).join('; '));
    const single = writeCard(TMP, 'evidence-single', {
      body: '- [x] S1 准备\n- [x] S2 执行\n- [x] S3 收尾',
      steps: `  entry: S1\n  current: end\n  S1: {from: task, required: true, next: S2}\n  S2: {from: dev-feature, next: S3}\n  S3: {from: dev-feature, next: end}`,
      evidence: '\n## 验证记录\n\n- [S2] 用户：已点头（2026-11-24 12:00）',
    });
    ok('证据：只提到其中一个，另一个告警', has(warns(single), '阶段步骤 S3') && !has(warns(single), '阶段步骤 S2'));

    // R11（复审 I-22）：gate-rules.md §2b 允许把证据写在「验证记录」或「执行史」一行。上面的夹具都写在验证记录，
    // 这里把三种合规写法各试一次，只写在执行史（按 §2b 表格的原样写）。
    const EV_STEPS = `  entry: S1\n  current: S3\n  S1: {from: task, required: true, next: S2}\n  S2: {from: dev-feature, next: S3}\n  S3: {from: task, next: end}`;
    const EV_BODY = `- [x] S1 准备\n- [x] S2 执行\n- [ ] S3 收尾`;
    const historyOnly = (name, line) => writeCard(TMP, name, { steps: EV_STEPS, body: EV_BODY, history: [OPEN, line] });
    const evArtifact = historyOnly('ev-history-artifact', '- [S2] 产物：out/report.md');
    mkdirSync(join(dirname(evArtifact), 'out'), { recursive: true });
    writeFileSync(join(dirname(evArtifact), 'out', 'report.md'), 'ok', 'utf8');
    ok('证据：只写在执行史（产物：<存在的路径>）→ 不告警缺证据', !has(warns(evArtifact), '阶段步骤'), warns(evArtifact).join('; '));
    const evCommand = historyOnly('ev-history-command', '- [S2] 命令：node check.js | exit=0');
    ok('证据：只写在执行史（命令：… | exit=0）→ 不告警缺证据', !has(warns(evCommand), '阶段步骤'), warns(evCommand).join('; '));
    const evUser = historyOnly('ev-history-user', '- [S2] 用户：已点头（2026-11-24 12:00）');
    ok('证据：只写在执行史（用户：已点头）→ 不告警缺证据', !has(warns(evUser), '阶段步骤'), warns(evUser).join('; '));
    // 反例：证明上面三条不是"执行史里有别的行才过"——证据写到别的节不算，写在执行史的产物路径也照样查存在
    const evOtherSection = writeCard(TMP, 'ev-other-section', { steps: EV_STEPS, body: EV_BODY, evidence: '\n## 其他记录\n\n- [S2] 用户：已点头\n' });
    ok('证据：同样的证据行写在别的节里 → 仍告警缺证据', has(warns(evOtherSection), '阶段步骤 S2'), warns(evOtherSection).join('; '));
    const evMissing = historyOnly('ev-history-missing', '- [S2] 产物：out/missing.md');
    ok('证据：写在执行史的产物路径不存在 → 告警产物不存在', !has(warns(evMissing), '没有可核对证据') && has(warns(evMissing), '证据产物不存在'), warns(evMissing).join('; '));
    // 问题卡 evidence-path-format：产物路径后面加说明时，用全角括号/分号隔开，解析到路径就停（gate-rules.md §2b 第 6 条）。
    const evNote = historyOnly('ev-history-note', '- [S2] 产物：out/report.md（详细说明：跑了三个脚本）');
    mkdirSync(join(dirname(evNote), 'out'), { recursive: true });
    writeFileSync(join(dirname(evNote), 'out', 'report.md'), 'ok', 'utf8');
    ok('证据：产物路径后带全角括号说明 → 不误报产物不存在', !has(warns(evNote), '证据产物不存在') && !has(warns(evNote), '阶段步骤'), warns(evNote).join('; '));
    const evNoteSemi = historyOnly('ev-history-note-semi', '- [S2] 产物：out/report.md；补充说明');
    mkdirSync(join(dirname(evNoteSemi), 'out'), { recursive: true });
    writeFileSync(join(dirname(evNoteSemi), 'out', 'report.md'), 'ok', 'utf8');
    ok('证据：产物路径后带分号说明 → 不误报产物不存在', !has(warns(evNoteSemi), '证据产物不存在') && !has(warns(evNoteSemi), '阶段步骤'), warns(evNoteSemi).join('; '));
    const evNoteMissing = historyOnly('ev-history-note-missing', '- [S2] 产物：out/nope.md（说明）');
    ok('证据：带说明但路径真不存在 → 仍告警产物不存在', has(warns(evNoteMissing), '证据产物不存在'), warns(evNoteMissing).join('; '));
    const evNoteDun = historyOnly('ev-history-note-dun', '- [S2] 产物：out/report.md、out/report2.md');
    mkdirSync(join(dirname(evNoteDun), 'out'), { recursive: true });
    writeFileSync(join(dirname(evNoteDun), 'out', 'report.md'), 'ok', 'utf8');
    ok('证据：产物路径后用顿号写第二个产物 → 不误报（只核对第一个）', !has(warns(evNoteDun), '证据产物不存在') && !has(warns(evNoteDun), '阶段步骤'), warns(evNoteDun).join('; '));
    // 问题卡 evidence-label-false-alarm：「产物：」「文件：」只有落在一个字段的开头才算——行首（可带 `- [..]` 标记），
    // 或竖线、分号、逗号之后；写在括号等说明里的不是在声称产物（gate-rules.md §2b 第 6 条）。
    const evLabelInNote = historyOnly('ev-history-label-in-note', '- [S2] 命令：node x.mjs | exit=0（含「打开文件：某个断言名」一组）| 验证人：lead');
    ok('证据：括号说明里出现「文件：」→ 不当成产物、不误报', !has(warns(evLabelInNote), '证据产物不存在') && !has(warns(evLabelInNote), '阶段步骤'), warns(evLabelInNote).join('; '));
    const evLabelAfterSemi = historyOnly('ev-history-label-after-semi', '- [S2] 用户：已点头（2026-11-25 17:43）；产物：out/report.md | 验证人：lead');
    mkdirSync(join(dirname(evLabelAfterSemi), 'out'), { recursive: true });
    writeFileSync(join(dirname(evLabelAfterSemi), 'out', 'report.md'), 'ok', 'utf8');
    ok('证据：分号后面的「产物：」→ 照常核对，路径存在不报', !has(warns(evLabelAfterSemi), '证据产物不存在') && !has(warns(evLabelAfterSemi), '阶段步骤'), warns(evLabelAfterSemi).join('; '));
    const evLabelAfterSemiMissing = historyOnly('ev-history-label-after-semi-missing', '- [S2] 用户：已点头（2026-11-25 17:43）；产物：out/nope.md | 验证人：lead');
    ok('证据：分号后面的「产物：」路径不存在 → 仍告警（没有漏核对）', has(warns(evLabelAfterSemiMissing), '证据产物不存在：out/nope.md'), warns(evLabelAfterSemiMissing).join('; '));
    const evLabelHeadFile = historyOnly('ev-history-label-head-file', '- [S2] 文件：out/nope.md | 验证人：lead');
    ok('证据：行首的「文件：」路径不存在 → 仍告警', has(warns(evLabelHeadFile), '证据产物不存在：out/nope.md'), warns(evLabelHeadFile).join('; '));
  }

  /* --------------------------- 位置告警 --------------------------- */
  {
    const BEFORE = `  entry: S1\n  current: S3\n  S1: {from: task, next: S2}\n  S2: {from: task, next: S5}\n  S3: {from: task, next: S4}\n  S4: {from: task, next: end}\n  S5: __S5__`;
    const BEFORE_BODY = `- [x] S1 设计\n- [x] S2 实现\n- [ ] S3 显示\n- [ ] S4 测试\n- [ ] S5 先写测试`;
    const stuck = writeCard(TMP, 'pos-stuck', { steps: BEFORE.replace('__S5__', '{from: dev-feature, next: S3}'), body: BEFORE_BODY });
    ok('位置：新步骤串在当前步骤之前又没标跳过 → 告警，并点名它', has(warns(stuck), '之前的路线上有没勾也没跳过的步骤') && has(warns(stuck), 'S5'), warns(stuck).join('; '));
    const skipped = writeCard(TMP, 'pos-skipped', { steps: BEFORE.replace('__S5__', '{from: dev-feature, skip: D1, next: S3}'), body: BEFORE_BODY });
    ok('位置：标了跳过的阶段步骤 → 不告警', !has(warns(skipped), '之前的路线上'), warns(skipped).join('; '));
    const nested = writeCard(TMP, 'pos-nested', {
      steps: `  entry: S1\n  current: S2.1\n  S1: {from: task, next: S2}\n  S2: {from: dev-feature, next: S2.1}\n  S2.1: {from: dev-feature, next: end}`,
      body: '- [x] S1 准备\n- [ ] S2 按规范执行\n  - [ ] S2.1 skill:dev-feature 第一步',
    });
    ok('位置：当前步骤是子步骤、它的上级没勾 → 不告警', !has(warns(nested), '之前的路线上'), warns(nested).join('; '));
    ok('位置：直接调用时当前步骤到不了 → 返回空', unreachableBeforeCurrent({ entry: 'S1', current: 'end' }, { S1: {} }, new Set()).length === 0);
  }

  /* ----------------------------- 恢复包 ----------------------------- */
  {
    const p = goodCard(TMP, 'ctx');
    const out = buildContext(p, { head: 2, max: 2 }).join('\n');
    ok('恢复包：输出当前步骤和它按谁的规范做', out.includes('## 当前步骤') && out.includes('S2 执行：按 dev-feature 规范'), out);
    const own = goodCard(TMP, 'ctx-own', {}, { steps: `  entry: S1\n  current: S1\n  S1: {from: task, next: end}` , body: '- [ ] S1 准备' });
    ok('恢复包：任务自有步骤写明「任务自有」', buildContext(own, { head: 1, max: 1 }).join('\n').includes('S1 准备：任务自有'));
    mkdirSync(join(dirname(p), '.handoff'), { recursive: true });
    writeFileSync(join(dirname(p), '.handoff', 'S2-eval.md'), 'draft', 'utf8');
    // F9（审计 N9）：.handoff/ 里也放委派证据，提示不能一口咬定是"没确认完的评估"
    const handoffOut = buildContext(p, { head: 1, max: 1 }).join('\n');
    ok(
      '恢复包：卡目录有暂存文件 → 提示先确认它（委派证据，或等确认的评估）',
      handoffOut.includes('个暂存文件') && handoffOut.includes('可能是委派证据，也可能是等确认的评估；先确认有没有没做完的评估') && !handoffOut.includes('可能有没确认完的评估'),
      handoffOut,
    );

    // 定稿 §13 #26、#28 与 recovery.md §1.2：恢复摘要靠下面这几行发现「旧卡」「跳过的卡」，不靠人翻执行史
    const legacyCard = writeCard(TMP, 'ctx-legacy');
    const legacyOut = buildContext(legacyCard, { head: 1, max: 1 }).join('\n');
    ok('恢复包：没做过评估的卡有一行「此卡未做 skill 评估」并提示先问用户', legacyOut.includes('此卡未做 skill 评估') && legacyOut.includes('先问用户'), legacyOut);
    const skippedCard = goodCard(TMP, 'ctx-skipped', { result: '跳过（用户决定）', noFingerprint: true });
    ok('恢复包：跳过的卡保留「此卡未做 skill 评估」一行', buildContext(skippedCard, { head: 1, max: 1 }).join('\n').includes('此卡未做 skill 评估'));
    const failedCard = writeCard(TMP, 'ctx-failed', { history: [OPEN, '- 2026-11-24 12:00 | skill 评估（子代理未返回） | 失败 | — | —'] });
    ok('恢复包：评估没做完的卡如实提示「没做完」', buildContext(failedCard, { head: 1, max: 1 }).join('\n').includes('此卡的 skill 评估没做完'));
    ok('恢复包：评估过的卡没有这类提示（不误报）', !out.includes('此卡未做 skill 评估') && !out.includes('没做完'), out);

    // recovery.md §1.2：当前步骤按某 skill 做、项目里找不到它 → 再加一行提示
    const gone = goodCard(TMP, 'ctx-gone', {}, { steps: `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: dev-feature, next: S3}\n  S3: {from: task, next: end}` });
    ok('恢复包：当前步骤按某 skill 做、项目里找不到它 → 加一行提示', buildContext(gone, { head: 1, max: 1 }).join('\n').includes('在项目的 skill 目录里找不到它'));
    mkdirSync(join(TMP, '.agents', 'skills', 'dev-feature'), { recursive: true });
    ok('恢复包：项目里找得到这个 skill → 不提示', !buildContext(gone, { head: 1, max: 1 }).join('\n').includes('找不到它'));
    ok('恢复包：任务自有步骤不查 skill 目录（不误报）', !buildContext(own, { head: 1, max: 1 }).join('\n').includes('找不到它'));
    ok('恢复包：名字不像 skill 名的 from 不拿去拼路径，按找不到处理', !skillInProject(TMP, '../../outside') && !skillInProject(TMP, 'Dev Feature'));

    // F3（审计 W6）：骨架实例化的卡，当前步骤的 from 是本卡来源里的工作流名——它是卡内实例，不是 skill
    const SKELETON_STEPS = `  entry: S1\n  current: S2\n  S1: {from: task, required: true, next: S2}\n  S2: {from: flow-x, next: S3}\n  S3: {from: task, next: end}`;
    const skeletonCtx = (name, source, steps = SKELETON_STEPS) => buildContext(goodCard(TMP, name, { roster: ['dev-feature'] }, { source, steps }), { head: 1, max: 1 }).join('\n');
    const instCtx = skeletonCtx('ctx-skeleton', 'flow-x@abcdef123456');
    ok('恢复包：骨架实例化的卡，当前步骤写明来自骨架实例化、读卡内实例', instCtx.includes('S2 执行：按 flow-x 规范') && instCtx.includes('这一步来自骨架实例化：读卡内实例，不重读工作流，不重新推导步骤'), instCtx);
    ok('恢复包：骨架实例化的步骤不提示「找不到 skill」，也不叫人执行时加载', !instCtx.includes('找不到它') && !instCtx.includes('执行时加载它'), instCtx);
    const proseCtx = skeletonCtx('ctx-skeleton-prose', 'flow-x@prose');
    ok('恢复包：来源写成 <workflow>@prose 的卡也认', proseCtx.includes('这一步来自骨架实例化') && !proseCtx.includes('找不到它'), proseCtx);
    const otherWfCtx = skeletonCtx('ctx-skeleton-other', 'flow-x@abcdef123456', SKELETON_STEPS.replace('from: flow-x', 'from: flow-y'));
    ok('恢复包：from 不是本卡来源里的工作流名 → 仍按 skill 找（不误当骨架实例化）', !otherWfCtx.includes('骨架实例化') && otherWfCtx.includes('找不到它'), otherWfCtx);

    // 定稿 §13 #17（开卡一例）：.drafts/ 下的开卡草稿能被列出来，恢复时接着做、不从头再评
    const draftsRoot = join(TMP, 'drafts-root');
    mkdirSync(join(draftsRoot, 'tasks', '.drafts', 'new-card'), { recursive: true });
    writeFileSync(join(draftsRoot, 'tasks', '.drafts', 'new-card', 'task.md'), 'draft', 'utf8');
    mkdirSync(join(draftsRoot, 'tasks', '.drafts', 'empty-card'), { recursive: true });
    writeFileSync(join(draftsRoot, 'tasks', '.drafts', 'loose.md'), 'not a card', 'utf8');
    const listed = listDrafts(draftsRoot);
    ok('暂存：列出 .drafts/ 下的开卡草稿，并标明有没有 task.md', listed.length === 2 && listed.some((d) => d.id === 'new-card' && d.hasCard) && listed.some((d) => d.id === 'empty-card' && !d.hasCard), JSON.stringify(listed));
    ok('暂存：没有 .drafts/ 时返回空列表', listDrafts(join(TMP, 'no-drafts-root')).length === 0);

    // 盲判 23 号抓到的缺口：恢复包要带齐必读区（验收清单、已验证事实、关键决策），才谈得上和手工读卡等价
    const full = writeCard(TMP, 'ctx-full');
    const fullOut = buildContext(full, { head: 1, max: 1 }).join('\n');
    ok('恢复包：带验收清单、已验证事实、关键决策三节', ['## 验收', '- [ ] A1 演示验收', '## 已验证事实', '2026-11-24 演示事实', '## 关键决策', 'D1 演示决策'].every((s) => fullOut.includes(s)), fullOut);
    const tickedA = writeCard(TMP, 'ctx-a-ticked');
    writeFileSync(tickedA, readFileSync(tickedA, 'utf8').replace('- [ ] A1 演示验收', '- [x] A1 演示验收'), 'utf8');
    ok('恢复包：验收行的勾选状态原样保留', buildContext(tickedA, { head: 1, max: 1 }).join('\n').includes('- [x] A1 演示验收'));
    const many = writeCard(TMP, 'ctx-many');
    {
      let t = readFileSync(many, 'utf8');
      const facts = Array.from({ length: 13 }, (_, i) => `- 2026-11-24 事实${i + 1}`).join('\n');
      const decisions = Array.from({ length: 7 }, (_, i) => `- 2026-11-24 | D${i + 1} 决策${i + 1}`).join('\n');
      t = t.replace('- 2026-11-24 演示事实', facts).replace('- 2026-11-24 | D1 演示决策', decisions);
      writeFileSync(many, t, 'utf8');
    }
    const manyOut = buildContext(many, { head: 1, max: 1 }).join('\n');
    ok('恢复包：已验证事实只取最近 10 条、关键决策只取最近 5 条，并写明更早的还有几条',
      manyOut.includes('最近 10 条 / 共 13 条；更早的 3 条见任务卡') && manyOut.includes('事实13') && !manyOut.includes('事实1\n') && !manyOut.includes('事实3\n')
      && manyOut.includes('最近 5 条 / 共 7 条；更早的 2 条见任务卡') && manyOut.includes('决策7') && !manyOut.includes('决策1\n') && !manyOut.includes('决策2\n'),
      manyOut);
    ok('恢复包：条目后面缩进的续行跟着条目一起输出', (() => {
      let t = readFileSync(full, 'utf8').replace('- 2026-11-24 演示事实', '- 2026-11-24 演示事实\n  续行说明');
      writeFileSync(full, t, 'utf8');
      return buildContext(full, { head: 1, max: 1 }).join('\n').includes('  续行说明');
    })());

    // P1：预读统计里的"本输出 N 行"早先数的是拼完之前的（恒少两行）。按最终输出算，口径写明。
    // "实际行数"按最终输出的文本数（命令行就是 join 后打印的）：数组里有的元素本身跨多行（如"当前步骤"一节），
    // 数元素个数会少算——第一版就是实现和这条断言一起按数组长度数，一起"绿"了，摘要里写的 29 行实际是 34 行。
    const statOf = (cardPath, opts) => {
      const ctx = buildContext(cardPath, opts);
      const text = ctx.join('\n');
      return { said: Number(/本输出 (\d+) 行/.exec(text)[1]), actual: text.split('\n').length, text };
    };
    const statPlain = statOf(full, { head: 1, max: 1 });
    ok('恢复包：预读统计写的行数等于实际输出的行数（没有 docs 的卡），并写明口径', statPlain.said === statPlain.actual && statPlain.text.includes('含空行'), `${statPlain.said} vs ${statPlain.actual}`);
    const withDocs = rewriteCard(writeCard(TMP, 'ctx-docs'), (t) => t.replace('updated: 2026-11-24\n', 'updated: 2026-11-24\ndocs: [docs/roadmap.md]\n'));
    mkdirSync(join(TMP, 'docs'), { recursive: true });
    writeFileSync(join(TMP, 'docs', 'roadmap.md'), '# 路线图\n\n第一段\n', 'utf8');
    const statDocs = statOf(withDocs, { head: 5, max: 40 });
    ok('恢复包：预读统计写的行数等于实际输出的行数（带 docs、有预读摘要的卡）', statDocs.said === statDocs.actual && statDocs.text.includes('### docs/roadmap.md'), `${statDocs.said} vs ${statDocs.actual}`);
    ok('恢复包：预读统计数的不是数组元素个数（有的元素跨多行）', statPlain.actual > buildContext(full, { head: 1, max: 1 }).length, `${statPlain.actual} vs ${buildContext(full, { head: 1, max: 1 }).length}`);
  }

  /* ------------------------- 评估派发不进对账 ------------------------- */
  {
    const lines = ['- 2026-11-24 12:00 | 评估派发 → 子代理A（attempt 1）| — | — | —'];
    ok('对账：评估派发行不会被当成在跑的委派', parseDelegations(lines).length === 0, JSON.stringify(parseDelegations(lines)));
  }
} finally {
  rmSync(TMP, { recursive: true, force: true });
}

console.log(`skill-eval: PASS ${pass} | FAIL ${fail}`);
if (fail > 0) process.exit(1);
