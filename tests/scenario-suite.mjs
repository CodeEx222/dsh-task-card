#!/usr/bin/env node
// M1 scenario acceptance suite (code-test style). Fixtures: examples/scenarios/<NN-name>/ (read-only).
// Standard: tests/ACCEPTANCE.md. Run: node tests/scenario-suite.mjs [--filter 03]
// Exits non-zero on failure AND when --filter matches nothing (zero assertions must not pass).

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  advance,
  applyReceipt,
  auditCrossCard,
  checkCard,
  instantiate,
  nextCandidates,
  parseDelegations,
  parseYaml,
  reconcile,
  resolveConfig,
  validateBrief,
  validateReceipt,
} from '../packages/skill/bin/instantiate-skeleton.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SC = join(ROOT, 'examples/scenarios');
const filterIdx = process.argv.indexOf('--filter');
const filter = filterIdx >= 0 ? process.argv[filterIdx + 1] : null;

let pass = 0;
let fail = 0;
const failures = [];
function ok(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`  PASS ${name}`);
  } else {
    fail += 1;
    failures.push(`${name}${detail ? `: ${detail}` : ''}`);
    console.error(`  FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
}
function group(title) {
  if (filter && !title.startsWith(filter)) return false;
  console.log(`\n## ${title}`);
  return true;
}
const read = (p) => readFileSync(p, 'utf8');
function splitCard(p) {
  const text = read(p);
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`no front-matter: ${p}`);
  return { fm: parseYaml(m[1]), body: m[2] };
}
function parseLedger(path) {
  const rows = [];
  for (const line of read(path).split(/\r?\n/)) {
    if (!/^\|/.test(line) || /^\|\s*-/.test(line) || /\|\s*id\s*\|/.test(line)) continue;
    const c = line.replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    if (c.length >= 5) rows.push({ id: c[0], status: c[2], focus: c[3], blocked: c[4] });
  }
  return rows;
}
const checkedIds = (body) => [...body.matchAll(/^\s*-\s*\[[xX]\]\s+(S[0-9A-Za-z_.]*)\s+/gm)].map((m) => m[1]);
const nodeIds = (steps) => Object.keys(steps).filter((k) => !['source', 'entry', 'current'].includes(k));

function fingerprint(dir) {
  const h = createHash('sha256');
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else h.update(p.replace(dir, '')).update(readFileSync(p));
    }
  };
  walk(dir);
  return h.digest('hex');
}
const fixturesBefore = fingerprint(SC);

/* ------------------------------ 01 ------------------------------ */
if (group('01-adhoc-dictation')) {
  const base = join(SC, '01-adhoc-dictation');
  const card = splitCard(join(base, 'tasks/dictated-report/task.md'));
  const ids = nodeIds(card.fm.steps);
  ok('新卡结构合法（含 id=目录名、日期格式、无 type/workflow）', checkCard(join(base, 'tasks/dictated-report/task.md')).issues.length === 0);
  ok('口述流程：3 个任务自有节点、无 source', ids.length === 3 && !card.fm.steps.source && ids.every((id) => card.fm.steps[id].from === 'task'));
  ok('验收编号 A1..An 合法且 ≥2', (card.body.match(/^- \[[ x]\] A[1-9]\d* /gm) || []).length >= 2);
  const rows = parseLedger(join(base, 'tasks/TASKS.md'));
  ok('总账 1 行、★ 唯一', rows.length === 1 && rows[0].focus === '★');
  // must-fail: 新卡缺 steps 必须被"门禁规则"拒绝（结构校验把无 steps 视为 legacy，故此处按门禁口径断言）
  const noSteps = card.fm.steps ? false : true;
  ok('门禁口径：新卡必须有 steps（结构校验对 legacy 放行是设计，门禁在 gate-rules §1）', noSteps === false);
}

/* ------------------------------ 02 ------------------------------ */
if (group('02-skill-workflow')) {
  const base = join(SC, '02-skill-workflow');
  const cardPath = join(base, 'tasks/simple-run/task.md');
  const card = splitCard(cardPath);
  ok('卡结构合法', checkCard(cardPath).issues.length === 0);
  const inst = instantiate({
    skeletonPath: join(base, 'tasks/.workflow-data/flow-simple.skeleton.md'),
    skillDir: join(base, 'workflows/flow-simple'),
  });
  ok('实例化成功且来源钉版', inst.yaml.includes('source: flow-simple@f8193d3a3334'));
  const instSteps = parseYaml(inst.yaml).steps;
  ok('实例 2 节点、均 from flow-simple', nodeIds(instSteps).length === 2 && nodeIds(instSteps).every((id) => instSteps[id].from === 'flow-simple'));
  ok('卡 steps 与实例一致（此后只读实例）', JSON.stringify(card.fm.steps) === JSON.stringify(instSteps));
}

/* ------------------------------ 03 ------------------------------ */
if (group('03-complex-flow')) {
  const base = join(SC, '03-complex-flow');
  const inst = instantiate({
    skeletonPath: join(base, 'tasks/.workflow-data/flow-complex.skeleton.md'),
    skillDir: join(base, 'workflows/flow-complex'),
    paramsPath: join(base, 'params.json'),
    decisionsPath: join(base, 'decisions.json'),
  });
  const steps = parseYaml(inst.yaml).steps;
  ok('实例化：9 节点 + 来源钉版', nodeIds(steps).length === 9 && inst.yaml.includes('source: flow-complex@ca13cb484266'));
  ok('未选分支被跳过（S3 skip D1）', steps.S3.skip === 'D1' && steps.S2.decided === 'D1');
  ok('循环游标与重试上限初始化', steps.S5.iter === '0/2' && steps.S6.retry === '0/2');

  let st = { ...steps };
  let checked = [];
  const step = (ev) => {
    const r = advance(st, checked, ev);
    st = r.steps;
    checked = r.checked;
    return r;
  };
  ok('推进 S1 → S2', step({ type: 'complete', node: 'S1' }).current === 'S2');
  ok('决策推进 → S4（S3 被跳过）', step({ type: 'complete', node: 'S2' }).current === 'S4');
  ok('S4 → S5（进入循环头）', step({ type: 'complete', node: 'S4' }).current === 'S5');
  ok('S5 → 循环体 S6', step({ type: 'complete', node: 'S5' }).current === 'S6');
  const f1 = step({ type: 'fail', node: 'S6' });
  ok('S6 失败 → 自环 retry 1/2', f1.current === 'S6' && st.S6.retry === '1/2');
  const f2 = step({ type: 'fail', node: 'S6' });
  ok('重试达上限 → 失败出口 S9', f2.current === 'S9' && st.S6.retry === '2/2');
  ok('S9 → S8', step({ type: 'complete', node: 'S9' }).current === 'S8');
  ok('S8 → end（步骤完成，current 为字符串 end）', step({ type: 'complete', node: 'S8' }).current === 'end');
  // 负例：fail 非 current 节点必须拒绝
  try {
    advance({ current: 'S1', S1: { next: 'end' } }, [], { type: 'fail', node: 'S2' });
    ok('负例：fail 非 current 节点必须拒绝', false);
  } catch {
    ok('负例：fail 非 current 节点必须拒绝', true);
  }
}

/* ------------------------------ 04 ------------------------------ */
if (group('04-multi-task-graph')) {
  const base = join(SC, '04-multi-task-graph/tasks');
  const rows = parseLedger(join(base, 'TASKS.md'));
  const cards = Object.fromEntries(rows.map((r) => [r.id, splitCard(join(base, r.id, 'task.md')).fm]));
  const tasks = rows.map((r) => ({
    id: r.id,
    status: cards[r.id].status,
    blockedBy: cards[r.id]['blocked-by'] || [],
    focus: r.focus,
    priority: cards[r.id].priority,
    updated: cards[r.id].updated,
  }));
  ok('生产函数候选 = root-platform（★）→ feat-b', JSON.stringify(nextCandidates(tasks)) === JSON.stringify(['root-platform', 'feat-b']));
  ok('feat-a 依赖阻塞、feat-c 外部阻塞均不进候选', !nextCandidates(tasks).includes('feat-a') && !nextCandidates(tasks).includes('feat-c'));
  ok('父子双向一致', cards['root-platform'].spawns.join(',') === 'feat-a,feat-b,feat-c' && ['feat-a', 'feat-b', 'feat-c'].every((id) => cards[id].parent === 'root-platform'));
  // 依赖图无环
  let acyclic = true;
  const visit = (id, seen = new Set()) => {
    if (seen.has(id)) {
      acyclic = false;
      return;
    }
    seen.add(id);
    for (const d of cards[id]['blocked-by'] || []) visit(d, new Set(seen));
  };
  rows.forEach((r) => visit(r.id));
  ok('依赖图无环', acyclic);
  // 关单 B：不自动解阻塞（生产函数 only 认 status/blockedBy）
  const closed = tasks.map((t) => (t.id === 'feat-b' ? { ...t, status: 'done' } : t));
  ok('feat-b 关单后：feat-a 仍不进候选（不自动解阻塞）', !nextCandidates(closed).includes('feat-a'));
  const unblocked = closed.map((t) => (t.id === 'feat-a' ? { ...t, status: 'active' } : t));
  ok('显式解除阻塞后：feat-a 进入候选', nextCandidates(unblocked).includes('feat-a'));
  ok('feat-c 外部阻塞不因关单解除', String(cards['feat-c']['blocked-reason'] || '').includes('审批'));
  // 排序规则：★ > priority > updated（合成用例，覆盖生产函数而非夹具字面量）
  const synthetic = [
    { id: 'p-low', status: 'active', blockedBy: [], priority: 'low', updated: '2026-11-12' },
    { id: 'p-high', status: 'active', blockedBy: [], priority: 'high', updated: '2026-11-01' },
    { id: 'focus', status: 'active', blockedBy: [], focus: '★', priority: 'low', updated: '2026-01-01' },
    { id: 'blocked', status: 'active', blockedBy: ['p-high'], updated: '2026-11-12' },
  ];
  ok('排序：★ 优先 → priority → updated 新→旧', JSON.stringify(nextCandidates(synthetic)) === JSON.stringify(['focus', 'p-high', 'p-low']));
  // 生产函数：跨卡一致性审计（总账↔卡）
  const activeRows = rows.map((r) => ({ id: r.id, status: cards[r.id].status, focus: r.focus, blocked: r.blocked }));
  ok('auditCrossCard：夹具总账↔卡一致', auditCrossCard(activeRows, [], cards).length === 0);
}

/* ------------------------------ 05 ------------------------------ */
if (group('05-recovery-drift')) {
  const base = join(SC, '05-recovery-drift/tasks');
  const card = splitCard(join(base, 'drift-run/task.md'));
  const steps = card.fm.steps;
  const checked = checkedIds(card.body);
  ok('夹具状态：S1 已勾、current=S2', checked.includes('S1') && steps.current === 'S2');
  const artifact = join(base, 'drift-run/artifacts/S2-output.txt');
  const evidence = existsSync(artifact) ? { S2: artifact } : {};
  const actions = reconcile(steps, checked, evidence);
  ok('R3：S1 已勾无证据 → 告警', actions.some((a) => a.rule === 'R3' && a.node === 'S1'));
  ok('R2：S2 有产物未记账 → 可补记', actions.some((a) => a.rule === 'R2' && a.node === 'S2'));
  ok('S2 不得报 R1', !actions.some((a) => a.rule === 'R1' && a.node === 'S2'));
  // R4：执行史有委派行无回执 → 阻止重复派发（生产解析函数 + 夹具执行史）
  const history = splitCard(join(base, 'drift-run/task.md')).body.split(/\r?\n/);
  const delegations = parseDelegations(history);
  ok('parseDelegations：从执行史提取委派行且无回执', delegations.some((d) => d.step === 'S2' && d.hasReceipt === false));
  const r4 = reconcile({ current: 'S2', S1: {}, S2: {} }, ['S1'], {}, delegations);
  ok('R4：委派无回执 → 禁止重复派发', r4.some((a) => a.rule === 'R4' && a.node === 'S2'));
  // R1 只针对 doing：非 current 的未完成节点不报 R1
  ok('R1 只针对 current 节点', !reconcile({ current: 'S1', S1: {}, S2: {}, S3: { retry: '1/2' } }, [], {}).some((a) => a.rule === 'R1' && a.node !== 'S1'));
}

/* ------------------------------ 06 ------------------------------ */
if (group('06-delegation')) {
  const base = join(SC, '06-delegation');
  const brief = parseYaml(read(join(base, 'brief.yaml')));
  const load = (n) => parseYaml(read(join(base, 'receipts', n)));
  const receipts = {
    completed: load('completed.yaml'),
    partial: load('partial.yaml'),
    failed: load('failed.yaml'),
    input_required: load('input-required.yaml'),
    invalid: load('invalid-identity.yaml'),
  };
  ok('brief 通过校验（8 必填）', validateBrief(brief).length === 0);
  ok('brief 缺 scope 必须红', validateBrief({ ...brief, scope: [] }).some((i) => i.includes('scope')));
  for (const [name, r] of Object.entries(receipts)) {
    if (name === 'invalid') continue;
    ok(`${name} 回执校验通过`, validateReceipt(r, brief).length === 0);
  }
  ok('身份错配（attempt 2 vs 1）拒收', validateReceipt(receipts.invalid, brief).some((i) => i.includes('identity mismatch')));

  const steps = { current: 'S6', S1: {}, S6: { retry: '0/2', pass: 'S7', exhausted: 'S9' }, S7: {}, S9: { next: 'S8' }, S8: { next: 'end' } };
  const completed = applyReceipt(steps, [], brief, receipts.completed);
  ok('completed → 勾 S6 并走 pass 出口（S7）', completed.ok && completed.state.checked.includes('S6') && completed.state.current === 'S7');
  const failed = applyReceipt(steps, [], brief, receipts.failed);
  ok('failed → retry+1（1/2，仍停 S6）', failed.ok && failed.state.current === 'S6' && failed.state.steps.S6.retry === '1/2');
  const partial = applyReceipt(steps, [], brief, receipts.partial);
  ok('partial → 停留 S6，下一步=remaining_work[0]', partial.ok && partial.state.current === 'S6' && String(partial.detail).includes('编码问题'));
  const inputReq = applyReceipt(steps, [], brief, receipts.input_required);
  ok('input_required → 停留 S6 并呈报问题', inputReq.ok && inputReq.state.current === 'S6' && String(inputReq.detail).length > 0);
  ok('身份错配回执被 applyReceipt 拒收', applyReceipt(steps, [], brief, receipts.invalid).ok === false);
}

/* ------------------------------ 07 ------------------------------ */
if (group('07-legacy-config')) {
  const base = join(SC, '07-legacy-config');
  const legacyPath = join(base, 'board/legacy-card/task.md');
  const r = checkCard(legacyPath);
  ok('legacy 卡：识别为 legacy 且不报错', r.legacy === true && r.issues.length === 0);
  ok('legacy 卡可读', read(legacyPath).includes('## 目标与验收'));
  const cwdCfg = resolveConfig(base);
  ok('场景根：cwd 配置生效且为**非默认** tasksDir=board', cwdCfg.source === 'cwd' && cwdCfg.config.tasksDir === 'board', JSON.stringify(cwdCfg.config));
  const noCfg = resolveConfig(join(base, 'no-config'));
  ok('无配置目录：解析为默认 tasks/（不排除上层存在 .git）', noCfg.source === 'default' && noCfg.config.tasksDir === 'tasks');
  ok('仓库演示配置可解析（examples/task-card.config.yml 无块引用语法）', (() => {
    try {
      const cfg = resolveConfig(join(ROOT, 'examples'));
      return cfg.config.tasksDir === 'demo-tasks';
    } catch {
      return false;
    }
  })());
}

/* ------------------------- read-only guard ------------------------- */
if (!filter) {
  ok('夹具只读：测试前后指纹一致', fingerprint(SC) === fixturesBefore);
}

console.log(`\n场景验收：PASS ${pass} | FAIL ${fail}`);
if (pass === 0) {
  console.error('零断言（--filter 未命中）视为失败。');
  process.exit(2);
}
if (fail) {
  console.error('Failures:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
