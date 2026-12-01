#!/usr/bin/env node
// Positive/negative verification for the task-card skill (M1.7).
// Zero dependencies. Every check has a positive case (must pass) and, where the
// rule protects against corruption, a negative case (deliberately broken input
// must be rejected) — "非空集能过 + 故意造错能红".
//
// Run: node tests/run.mjs

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  advance,
  applyReceipt,
  auditCrossCard,
  buildContext,
  buildDocsReport,
  checkCard,
  checkCardReport,
  diagnoseSteps,
  instantiate,
  nextCandidates,
  nodeStatus,
  parseDelegations,
  parseYaml,
  reconcile,
  resolveConfig,
  skillHashDir,
  skillHashFromEntries,
  validateBrief,
  validateReceipt,
  verifySkeleton,
} from '../packages/skill/bin/instantiate-skeleton.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'task-card-tests-'));
let pass = 0;
let fail = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`PASS ${name}`);
  } else {
    fail += 1;
    failures.push(`${name}${detail ? `: ${detail}` : ''}`);
    console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
}

function expectThrow(name, fn, needle) {
  try {
    fn();
    ok(name, false, 'expected an error, got success');
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    ok(name, needle ? msg.includes(needle) : true, msg);
  }
}

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const writeTmp = (name, content) => {
  const p = join(TMP, name);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content, 'utf8');
  return p;
};

/* 1. Hash vectors (contract §3.8) */
const T2 = [{ rel: 'SKILL.md', bytes: Buffer.from('---\nname: task-card\n---\n', 'utf8') }];
ok('hash T1 empty', skillHashFromEntries([]) === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
ok('hash T2 single', skillHashFromEntries(T2) === 'c76c0a237189043844d75b5572219dfb28be9675d4211ead29cdb83d660ed3f8');
ok(
  'hash T3 order (code point)',
  skillHashFromEntries([
    { rel: 'references/a.md', bytes: Buffer.from('a\n', 'utf8') },
    ...T2,
  ]) === 'e7ea030086400e74ed88a6e9d026c68542e58265c02d7cd0b4bc55fe1100b928',
);

/* 2. Instantiation: script output must equal the hand-written expected file (non-empty check first) */
const skeleton = join(ROOT, 'examples/demo-tasks/.workflow-data/workflow-a.skeleton.md');
const skillDir = join(ROOT, 'examples/workflows/workflow-a');
const params = join(ROOT, 'examples/expected/import-batch.params.json');
const decisions = join(ROOT, 'examples/expected/import-batch.decisions.json');
const expectPath = join(ROOT, 'examples/expected/import-batch.instance.md');
const { yaml, boxes } = instantiate({ skeletonPath: skeleton, skillDir, paramsPath: params, decisionsPath: decisions });
ok('instantiate produces non-empty fragment', boxes.length > 0 && yaml.includes('steps:'));
ok('instantiate == hand-written expected', `${yaml}\n\n${boxes.join('\n')}\n` === readFileSync(expectPath, 'utf8'));
ok('instantiate deterministic', (() => {
  const again = instantiate({ skeletonPath: skeleton, skillDir, paramsPath: params, decisionsPath: decisions });
  return again.yaml === yaml && JSON.stringify(again.boxes) === JSON.stringify(boxes);
})());

/* 3. Instantiation negatives (each must be rejected) */
const staleSkeleton = writeTmp(
  'skeletons/stale.md',
  read('examples/demo-tasks/.workflow-data/workflow-a.skeleton.md').replace('hash: 2722deeca85d', 'hash: deadbeefdead'),
);
expectThrow('negative: stale skeleton rejected', () => instantiate({ skeletonPath: staleSkeleton, skillDir }), 'stale skeleton');

const skeletonText = read('examples/demo-tasks/.workflow-data/workflow-a.skeleton.md');
expectThrow(
  'negative: missing param rejected',
  () => instantiate({ skeletonPath: skeleton, skillDir, paramsPath: writeTmp('params/missing.json', '{}'), decisionsPath: decisions }),
  'missing param',
);
expectThrow(
  'negative: unused param rejected',
  () =>
    instantiate({
      skeletonPath: skeleton,
      skillDir,
      paramsPath: writeTmp('params/unused.json', JSON.stringify({ files: ['a.csv'], extra: 1 })),
      decisionsPath: decisions,
    }),
  'unused param',
);
expectThrow(
  'negative: missing decision rejected',
  () => instantiate({ skeletonPath: skeleton, skillDir, paramsPath: params, decisionsPath: writeTmp('decisions/missing.json', '{}') }),
  'no entry in decisions file',
);
expectThrow(
  'negative: decision for wrong node rejected',
  () =>
    instantiate({
      skeletonPath: skeleton,
      skillDir,
      paramsPath: params,
      decisionsPath: writeTmp('decisions/wrong-node.json', JSON.stringify({ D1: { node: 'S9', choice: '无基线' } })),
    }),
  'no entry in decisions file',
);
const branchWithRequiredSkeleton = writeTmp('skeletons/required-branch.md', skeletonText.replace('S3: {next: S5}', 'S3: {required: true, next: S5}'));
const branchInst = instantiate({ skeletonPath: branchWithRequiredSkeleton, skillDir, paramsPath: params, decisionsPath: decisions });
const branchSteps = parseYaml(branchInst.yaml).steps;
ok('required + skip 允许（skip 优先，不抛错；契约 §3.5 规则 8）', branchSteps.S3.skip === 'D1' && branchSteps.S3.required === true);
expectThrow(
  'negative: decision choice not in branches rejected',
  () =>
    instantiate({
      skeletonPath: skeleton,
      skillDir,
      paramsPath: params,
      decisionsPath: writeTmp('decisions/bad-choice.json', JSON.stringify({ D1: { node: 'S2', choice: '不存在的分支', reason: '测试' } })),
    }),
  'is not one of',
);
const missingCheckboxSkeleton = writeTmp('skeletons/missing-checkbox.md', skeletonText.replace('- [ ] S9 人工处理校验失败项\n', ''));
expectThrow(
  'negative: node without checkbox rejected (coverage)',
  () => instantiate({ skeletonPath: missingCheckboxSkeleton, skillDir, paramsPath: params, decisionsPath: decisions }),
  'has no checkbox',
);
const loopSkeleton = writeTmp(
  'skeletons/loop-not-list.md',
  skeletonText.replace('over: "{{files}}"', 'over: "{{count}}"'),
);
expectThrow(
  'negative: loop over must resolve to list',
  () => instantiate({ skeletonPath: loopSkeleton, skillDir, paramsPath: writeTmp('params/count.json', JSON.stringify({ count: 3 })), decisionsPath: decisions }),
  'over must resolve to a list',
);

/* 4. Card structure: examples pass, 2 legacy skipped; negatives must be caught */
const cardFiles = [
  'login-page',
  'db-survey',
  'import-batch',
  'docs-site',
  'api-limit',
  'deploy-check',
  'perf-tune',
  'report-gen',
  'repo-init',
  'ci-setup',
  'design-r1',
  'old-idea',
].map((id) => join(ROOT, `examples/demo-tasks/${id}/task.md`));
const results = cardFiles.map((p) => checkCard(p));
ok('examples: 12 cards, 2 legacy', results.length === 12 && results.filter((r) => r.legacy).length === 2);
ok('examples: 10 structural checks have non-empty ids', results.filter((r) => !r.legacy).every((r) => r.ids.length > 0));
ok('examples: all non-legacy cards pass', results.filter((r) => !r.legacy).every((r) => r.issues.length === 0), JSON.stringify(results.filter((r) => r.issues.length).map((r) => r.issues)));
ok('examples: bootstrap card passes', checkCard(join(ROOT, 'tasks/task-card-m1/task.md')).issues.length === 0);

const validCard = read('examples/demo-tasks/login-page/task.md');
const cardNegative = (name, transform, needle) => {
  const p = writeTmp(`cards/${name.replace(/[^a-z0-9]+/gi, '-')}.md`, transform(validCard));
  const r = checkCard(p);
  ok(`negative card: ${name}`, r.issues.some((i) => i.includes(needle)), JSON.stringify(r.issues));
};
cardNegative('checkbox missing for node', (t) => t.replace(/- \[ \] S3 接入第三方登录回调\n/, ''), 'checkbox missing for node: S3');
cardNegative('extra checkbox without node', (t) => `${t.replace('## 下一步', '- [ ] S9 无节点\n\n## 下一步')}`, 'checkbox without node: S9');
cardNegative('six levels', (t) => t.replace('S1: {from: task, next: S2, required: true}', 'S1: {from: task, next: S2, required: true}\n  S1.1.1.1.1.1: {next: S2}'), 'more than 5 levels');
cardNegative('current already checked', (t) => t.replace('- [ ] S2 接入账号密码登录', '- [x] S2 接入账号密码登录'), 'current node S2 is already checked');
cardNegative('invalid status', (t) => t.replace('status: active', 'status: doing'), 'invalid status: doing');
cardNegative('missing required key', (t) => t.replace(/^title: .*$/m, ''), 'missing key: title');

/* 4b. Nested skill steps: three levels pass; skill:<name> prefix must match from */
const threeLevelText = validCard
  .replace('id: login-page', 'id: three-level')
  .replace('current: S2', 'current: S2.1')
  .replace(
    '  S2: {from: task, next: S3, required: true}',
    '  S2: {from: task, next: S2.1, required: true}\n  S2.1: {from: dev-debug, next: S2.2}\n  S2.2: {from: dev-debug, next: S3}',
  )
  .replace(
    '- [ ] S2 接入账号密码登录',
    '- [ ] S2 按 dev-debug 规范接入账号密码登录（2 步）\n  - [ ] S2.1 skill:dev-debug 复现并定位\n  - [ ] S2.2 skill:dev-debug 修复并回归',
  );
const threeLevelPath = writeTmp('cards/three-level/task.md', threeLevelText);
const threeLevelResult = checkCard(threeLevelPath);
ok('three-level card passes', threeLevelResult.issues.length === 0, JSON.stringify(threeLevelResult.issues));
ok(
  'three-level card: 5 nodes, 4 leaves',
  threeLevelResult.ids.length === 5 &&
    threeLevelResult.ids.filter((id) => !threeLevelResult.ids.some((other) => other.startsWith(`${id}.`))).length === 4,
);
const badPrefixPath = writeTmp(
  'cards/bad-skill-prefix/task.md',
  threeLevelText.replace('id: three-level', 'id: bad-skill-prefix').replace('skill:dev-debug 复现并定位', 'skill:dev-other 复现并定位'),
);
const badPrefixResult = checkCard(badPrefixPath);
ok(
  'negative card: skill prefix mismatch reported',
  badPrefixResult.issues.some((i) => i.includes('skill prefix "dev-other" does not match from "dev-debug"')),
  JSON.stringify(badPrefixResult.issues),
);

/* 5. Receipts: valid passes; each rule violation must be caught */
const brief = { task: 'import-batch', step: 'S6', attempt: 1 };
const validReceipt = {
  task: 'import-batch',
  step: 'S6',
  attempt: 1,
  status: 'completed',
  summary: '校验通过',
  checks: [{ name: 'validate', status: 'passed', evidence: 'exit 0' }],
  artifacts: ['files/01.csv'],
};
ok('receipt valid passes', validateReceipt(validReceipt, brief).length === 0);
const badReceipt = (name, patch, needle) => {
  const issues = validateReceipt({ ...validReceipt, ...patch }, brief);
  ok(`negative receipt: ${name}`, issues.some((i) => i.includes(needle)), JSON.stringify(issues));
};
ok('negative receipt: missing field', validateReceipt({ ...validReceipt, summary: undefined }, brief).some((i) => i.includes('missing field: summary')));
ok('negative receipt: invalid status', validateReceipt({ ...validReceipt, status: 'done' }, brief).some((i) => i.includes('invalid status: done')));
ok('negative receipt: partial without remaining_work', validateReceipt({ ...validReceipt, status: 'partial' }, brief).some((i) => i.includes('remaining_work')));
ok('negative receipt: input_required without question', validateReceipt({ ...validReceipt, status: 'input_required' }, brief).some((i) => i.includes('question')));
ok('negative receipt: identity mismatch', validateReceipt({ ...validReceipt, step: 'S7' }, brief).some((i) => i.includes('identity mismatch: step')));
ok('negative receipt: bad check status', validateReceipt({ ...validReceipt, checks: [{ name: 'x', status: 'skipped' }] }, brief).some((i) => i.includes('invalid status: skipped')));

/* 6. Config resolution: default path + cwd + git root */
const emptyDir = join(TMP, 'no-config');
mkdirSync(emptyDir, { recursive: true });
const defaultResolved = resolveConfig(emptyDir);
ok('config: default when absent', defaultResolved.source === 'default' && defaultResolved.config.tasksDir === 'tasks');
const repo = join(TMP, 'repo');
mkdirSync(join(repo, '.git'), { recursive: true });
mkdirSync(join(repo, 'deep/sub'), { recursive: true });
writeFileSync(join(repo, 'task-card.config.yml'), 'tasksDir: plan/tasks\nstateFile: session/active.md\n', 'utf8');
const fromGitRoot = resolveConfig(join(repo, 'deep/sub'));
ok('config: git root found from nested dir', fromGitRoot.source === 'git-root' && fromGitRoot.config.tasksDir === 'plan/tasks');
ok('config: overridden key + default for the rest', fromGitRoot.config.stateFile === 'session/active.md' && fromGitRoot.config.ledgerName === 'TASKS.md');
writeFileSync(join(repo, 'deep/sub/task-card.config.yml'), 'tasksDir: local/tasks\n', 'utf8');
const fromCwd = resolveConfig(join(repo, 'deep/sub'));
ok('config: cwd wins over git root', fromCwd.source === 'cwd' && fromCwd.config.tasksDir === 'local/tasks');
ok('config: unknown keys ignored', (() => {
  const p = join(TMP, 'unknown-key');
  mkdirSync(p, { recursive: true });
  writeFileSync(join(p, 'task-card.config.yml'), 'tasksDir: x\nboardTitle: 看板\n', 'utf8');
  const r = resolveConfig(p);
  return r.config.tasksDir === 'x' && !('boardTitle' in r.config);
})());

/* 7. Step machine: transition matrix + reconcile (contract §3.4/§3.5, S7 remaining) */
const seq = { current: 'A', A: { next: 'B' }, B: { next: 'end' } };
const r1 = advance(seq, [], { type: 'complete', node: 'A' });
ok('advance: sequential complete -> next', r1.current === 'B' && r1.checked.includes('A'));

const skipRun = { current: 'P', P: { next: 'S2' }, S2: { skip: 'D1', next: 'S3' }, S3: { next: 'end' } };
const rSkip = advance(skipRun, [], { type: 'complete', node: 'P' });
ok('advance: skip node is transparent', rSkip.current === 'S3');

const dec = {
  current: 'D',
  D: { type: 'decision', decided: 'D1', branches: [{ if: 'x', go: 'A' }, { if: 'y', go: 'B' }] },
  A: { next: 'end' },
  B: { skip: 'D1', next: 'end' },
};
const rDec = advance(dec, [], { type: 'complete', node: 'D' });
ok('advance: decision follows unskipped branch', rDec.current === 'A');

let loopState = { steps: { current: 'L', L: { type: 'loop', body: ['B1', 'B2'], exit: 'X', iter: '0/2' }, B1: { next: 'B2' }, B2: {}, X: { next: 'end' } }, checked: [] };
loopState = advance(loopState.steps, loopState.checked, { type: 'complete', node: 'L' });
ok('advance: loop entry -> body head', loopState.current === 'B1');
loopState = advance(loopState.steps, loopState.checked, { type: 'complete', node: 'B1' });
loopState = advance(loopState.steps, loopState.checked, { type: 'complete', node: 'B2' });
ok('advance: loop body end -> iter 1/2 and back to body head', loopState.current === 'B1' && loopState.steps.L.iter === '1/2');
loopState = advance(loopState.steps, loopState.checked, { type: 'complete', node: 'B1' });
loopState = advance(loopState.steps, loopState.checked, { type: 'complete', node: 'B2' });
ok('advance: loop finished -> exit and loop node done', loopState.current === 'X' && loopState.checked.includes('L'));

const retrySteps = { current: 'R', R: { retry: '0/2', exhausted: 'E' }, E: { next: 'end' } };
const rRetry1 = advance(retrySteps, [], { type: 'fail', node: 'R' });
ok('advance: retry self-loop (1/2)', rRetry1.current === 'R' && rRetry1.steps.R.retry === '1/2');
const rRetry2 = advance(rRetry1.steps, rRetry1.checked, { type: 'fail', node: 'R' });
ok('advance: retry exhausted -> exhausted route', rRetry2.current === 'E' && rRetry2.steps.R.retry === '2/2');
const rNoRetry = advance({ current: 'N', N: { next: 'end' } }, [], { type: 'fail', node: 'N' });
ok('advance: fail without retry flags needs-decision', rNoRetry.steps.N.failed === true && rNoRetry.action.includes('needs decision'));

expectThrow('advance: complete non-current rejected', () => advance(seq, [], { type: 'complete', node: 'B' }), 'not current');
expectThrow('advance: complete skip node rejected', () => advance({ ...skipRun, current: 'S2' }, [], { type: 'complete', node: 'S2' }), 'transparent');
expectThrow('advance: decision without pointer rejected', () => advance({ current: 'D', D: { type: 'decision', branches: [{ if: 'x', go: 'A' }] }, A: {} }, [], { type: 'complete', node: 'D' }), 'decided');

const prioritySteps = {
  current: 'X',
  X: { block: 'waiting' },
  Y: { block: 'waiting', retry: '2/2' },
  Z: { skip: 'D1' },
  W: {},
};
ok('status: done beats everything', nodeStatus({ ...prioritySteps, current: 'W' }, ['X'], 'X') === 'done');
ok('status: skipped', nodeStatus(prioritySteps, [], 'Z') === 'skipped');
ok('status: failed beats blocked', nodeStatus(prioritySteps, [], 'Y') === 'failed');
ok('status: blocked', nodeStatus(prioritySteps, [], 'X') === 'blocked');
ok('status: doing', nodeStatus(prioritySteps, [], 'X') === 'blocked' && nodeStatus({ ...prioritySteps, X: {} }, [], 'X') === 'doing');
ok('status: pending', nodeStatus({ ...prioritySteps, X: {} }, [], 'W') === 'pending');

const recSteps = { current: 'A', A: {}, B: {} };
ok('reconcile R1: doing without evidence -> must not tick', reconcile(recSteps, [], {}).some((a) => a.rule === 'R1' && a.node === 'A'));
ok('reconcile R2: evidence present -> committable', reconcile(recSteps, [], { A: 'files/x' }).some((a) => a.rule === 'R2' && a.node === 'A'));
ok('reconcile R3: done without evidence -> warn', reconcile(recSteps, ['B'], {}).some((a) => a.rule === 'R3' && a.node === 'B'));
ok('reconcile R4: delegation without receipt -> no re-dispatch', reconcile({ current: 'A', A: {}, B: {} }, [], {}, [{ step: 'A', hasReceipt: false }]).some((a) => a.rule === 'R4' && a.node === 'A'));
ok('reconcile R1 only for current node', !reconcile({ current: 'A', A: {}, B: { retry: '1/2' } }, [], {}).some((a) => a.rule === 'R1' && a.node === 'B'));
ok('reconcile R5: checked step with pending delegation flagged', reconcile({ current: 'A', A: {}, B: {} }, ['A'], {}, [{ step: 'A', hasReceipt: false }]).some((a) => a.rule === 'R5' && a.node === 'A'));

const endRun = advance({ current: 'A', A: { next: 'end' } }, [], { type: 'complete', node: 'A' });
ok('advance: finishing -> current "end" sentinel (string, not null)', endRun.current === 'end');
expectThrow('advance: fail non-current rejected', () => advance({ current: 'A', A: { next: 'B' }, B: { next: 'end' } }, [], { type: 'fail', node: 'B' }), 'not current');
const failedNoRetry = advance({ current: 'N', N: { next: 'end' } }, [], { type: 'fail', node: 'N' });
ok('status: failed flag is reported as failed', nodeStatus(failedNoRetry.steps, [], 'N') === 'failed');

/* 7b. Card new rules + brief/receipt/candidates production functions */
const writeCard = (name, text) => writeTmp(`cards2/${name}/task.md`, text.replace('id: login-page', `id: ${name}`));
const baseCard = read('examples/demo-tasks/login-page/task.md');
const idMismatch = writeCard('id-mismatch', baseCard.replace('id: login-page', 'id: other-id'));
ok('negative card: id must equal directory name', checkCard(idMismatch).issues.some((i) => i.includes('must equal directory name')));
const blockedNoReason = writeCard('blocked-no-reason', baseCard.replace('status: active', 'status: blocked'));
ok('negative card: blocked requires blocked-by or blocked-reason', checkCard(blockedNoReason).issues.some((i) => i.includes('requires blocked-by or blocked-reason')));
const withType = writeCard('type-on-new', baseCard.replace('status: active', 'status: active\ntype: dev'));
ok('negative card: type is forbidden on new cards', checkCard(withType).issues.some((i) => i.includes('type must not be written')));
const badSource = writeCard('bad-source', baseCard.replace('  source:', '  entry: S1\n  source: not-a-pin'));
ok('negative card: steps.source must match <workflow>@<hash>', checkCard(badSource).issues.some((i) => i.includes('steps.source must look like')));
const budgetCard = writeCard('budget-active', baseCard.replace('status: active\n', 'status: active\nbudget:\n  retries:\n    used: 1\n    limit: 2\n  tool_calls:\n    used: 3\n    limit: 4\n'));
ok('budget: below-limit card passes', checkCard(budgetCard).issues.length === 0);
const exhaustedBudgetCard = writeCard('budget-exhausted', baseCard.replace('status: active\n', 'status: active\nbudget:\n  retries:\n    used: 1\n    limit: 2\n  tool_calls:\n    used: 4\n    limit: 4\n'));
ok('budget: exhausted card reports pause', checkCard(exhaustedBudgetCard).issues.some((i) => i.includes('budget_exhausted') && i.includes('tool_calls')));
const invalidBudget = writeCard('budget-invalid', baseCard.replace('status: active\n', 'status: active\nbudget:\n  retries:\n    used: -1\n    limit: 2\n  magic:\n    used: 0\n    limit: 1\n'));
ok('budget: invalid counter and unknown key rejected', checkCard(invalidBudget).issues.some((i) => i.includes('non-negative integer')) && checkCard(invalidBudget).issues.some((i) => i.includes('unknown counter')));
const legacyClock = writeCard('budget-legacy-clock', baseCard.replace('status: active\n', 'status: active\nbudget:\n  wall_clock_min:\n    used: 1\n    limit: 2\n'));
const legacyClockResult = checkCard(legacyClock);
ok('budget: deprecated wall_clock_min accepted with warning', legacyClockResult.warnings.some((w) => w.includes('wall_clock_min') && w.includes('deprecated')) && !legacyClockResult.issues.some((i) => i.includes('unknown counter')));
const legacyClockExhausted = writeCard('budget-legacy-clock-exhausted', baseCard.replace('status: active\n', 'status: active\nbudget:\n  wall_clock_min:\n    used: 2\n    limit: 2\n'));
ok('budget: deprecated wall_clock_min still exhausts', checkCard(legacyClockExhausted).issues.some((i) => i.includes('budget_exhausted') && i.includes('wall_clock_min')));
const malformedLegacyClock = writeCard('budget-legacy-clock-invalid', baseCard.replace('status: active\n', 'status: active\nbudget:\n  wall_clock_min: null\n'));
ok('budget: malformed deprecated wall_clock_min reports issue without crashing', checkCard(malformedLegacyClock).issues.some((i) => i.includes('budget.wall_clock_min must be a map')));

const goodBrief = {
  task: 't',
  step: 'S1',
  attempt: 1,
  assignment: 'do',
  scope: ['a'],
  non_goals: ['b'],
  acceptance: 'exit 0',
  expected_evidence: ['cmd'],
};
ok('brief: valid passes', validateBrief(goodBrief).length === 0);
ok('brief: missing field rejected', validateBrief({ ...goodBrief, acceptance: '' }).some((i) => i.includes('missing field: acceptance')));
ok('brief: empty scope rejected', validateBrief({ ...goodBrief, scope: [] }).some((i) => i.includes('scope')));
ok('brief: bad contract rejected', validateBrief({ ...goodBrief, contract: 'not-a-pin' }).some((i) => i.includes('contract must look like')));

const bkSteps = { current: 'S1', S1: { pass: 'S2' }, S2: { next: 'end' } };
const bkReceipt = { task: 't', step: 'S1', attempt: 1, status: 'completed', summary: 'ok', checks: [{ name: 'c', status: 'passed' }], artifacts: [] };
const bk = applyReceipt(bkSteps, [], goodBrief, bkReceipt);
ok('applyReceipt: completed advances through pass exit', bk.ok && bk.state.current === 'S2' && bk.state.checked.includes('S1'));
const bkPartial = applyReceipt(bkSteps, [], goodBrief, { ...bkReceipt, status: 'partial', remaining_work: ['next'] });
ok('applyReceipt: partial stays on the step', bkPartial.ok && bkPartial.state.current === 'S1');
ok('applyReceipt: invalid receipt rejected', applyReceipt(bkSteps, [], goodBrief, { ...bkReceipt, attempt: 9 }).ok === false);

const cand = nextCandidates([
  { id: 'a', status: 'active', blockedBy: [], priority: 'high', updated: '2026-11-01' },
  { id: 'b', status: 'active', blockedBy: [], focus: '★', priority: 'low', updated: '2026-01-01' },
  { id: 'c', status: 'active', blockedBy: ['a'], updated: '2026-11-12' },
  { id: 'd', status: 'done', blockedBy: [] },
]);
ok('nextCandidates: ★ -> priority -> updated desc, blocked excluded', JSON.stringify(cand) === JSON.stringify(['b', 'a']));
ok('nextCandidates: unknown dependency excluded (no fail-open)', !nextCandidates([{ id: 'x', status: 'active', blockedBy: ['missing'] }]).includes('x'));

/* 8. Cross-card consistency: TASKS.md + TASKFINISH.md vs card front-matter */
function parseTable(rel) {
  const rows = [];
  for (const line of read(rel).split(/\r?\n/)) {
    if (!/^\|/.test(line) || /^\|\s*-/.test(line) || /\|\s*id\s*\|/.test(line)) continue;
    const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (cells.length >= 4) rows.push(cells);
  }
  return rows;
}
const ledgerRows = parseTable('examples/demo-tasks/TASKS.md');
const finishRows = parseTable('examples/demo-tasks/TASKFINISH.md');
const statusOf = (id) => {
  const t = read(`examples/demo-tasks/${id}/task.md`);
  const m = /^status:\s*(\S+)/m.exec(t);
  return m ? m[1] : null;
};
ok('cross-card: 8 active rows / 4 archived rows', ledgerRows.length === 8 && finishRows.length === 4, `ledger=${ledgerRows.length} finish=${finishRows.length}`);
ok('cross-card: exactly one focus', ledgerRows.filter((r) => r[3] === '★').length === 1);
ok('cross-card: every ledger row status matches card', ledgerRows.every((r) => statusOf(r[0]) === r[2]), JSON.stringify(ledgerRows.map((r) => [r[0], statusOf(r[0]), r[2]])));
ok('cross-card: every archived row is done/cancelled', finishRows.every((r) => ['done', 'cancelled'].includes(statusOf(r[0]))));
ok('cross-card: no orphan cards', ['login-page', 'db-survey', 'import-batch', 'docs-site', 'report-gen', 'perf-tune', 'api-limit', 'deploy-check', 'repo-init', 'ci-setup', 'design-r1', 'old-idea'].every((id) => ledgerRows.some((r) => r[0] === id) || finishRows.some((r) => r[0] === id)));

/* 10. Fail-closed rules added after independent audit (v2) */
const pkgDir = resolve(ROOT, 'packages/skill');
const pkgHash12 = skillHashDir(skillDir).slice(0, 12);
ok('audit: skill hash helper is deterministic', skillHashDir(skillDir) === skillHashDir(skillDir));

const twoLevel = writeTmp(
  'skeletons/two-level.md',
  `---\nkind: skeleton\nsource: {skill: wf, hash: ${pkgHash12}}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {required: true, next: S1.1}\n  S1.1: {next: end}\n---\n\n- [ ] S1 父步骤\n  - [ ] S1.1 子步骤\n`,
);
const twoLevelInst = instantiate({ skeletonPath: twoLevel, skillDir });
ok('two-level ids: nested checkbox instantiates (S1 + S1.1)', twoLevelInst.yaml.includes('S1.1: {') && twoLevelInst.boxes.length === 2);
const naturalSort = writeTmp(
  'skeletons/natural-sort.md',
  `---\nkind: skeleton\nsource: {skill: wf, hash: ${pkgHash12}}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {next: end}\n  S1.2: {next: end}\n  S1.10: {next: end}\n---\n\n- [ ] S1 父步骤\n  - [ ] S1.2 子二\n  - [ ] S1.10 子十\n`,
);
const naturalSortInst = instantiate({ skeletonPath: naturalSort, skillDir });
ok('natural sort: S1.10 follows S1.2', naturalSortInst.yaml.indexOf('S1.2:') < naturalSortInst.yaml.indexOf('S1.10:'));
const twoLevelBadIndent = writeTmp(
  'skeletons/two-level-bad.md',
  `---\nkind: skeleton\nsource: {skill: wf, hash: ${pkgHash12}}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {required: true, next: end}\n  S1.1: {next: end}\n---\n\n- [ ] S1 父步骤\n- [ ] S1.1 子步骤\n`,
);
expectThrow('two-level ids: wrong checkbox indent rejected', () => instantiate({ skeletonPath: twoLevelBadIndent, skillDir }), 'should be 2');
const shortHash = writeTmp(
  'skeletons/short-hash.md',
  `---\nkind: skeleton\nsource: {skill: wf, hash: d}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {required: true, next: end}\n---\n\n- [ ] S1 步骤\n`,
);
expectThrow('pinned hash: 1-hex-char pin rejected (prefix compare hardened)', () => instantiate({ skeletonPath: shortHash, skillDir }), '12-64 hex');
expectThrow('advance: missing next throws instead of silently ending', () => advance({ current: 'S1', S1: {} }, [], { type: 'complete', node: 'S1' }), 'no next');
expectThrow('advance: missing next not in loop body throws', () => advance({ current: 'S1', S1: {}, S2: {} }, [], { type: 'complete', node: 'S1' }), 'no next');

const noNextCard = writeCard('no-next', baseCard.replace('  S3: {from: task, next: end, required: true}', '  S3: {from: task, required: true}'));
ok('negative card: normal node without next rejected', checkCard(noNextCard).issues.some((i) => i.includes('missing next')));
const dangling = writeCard('dangling-next', baseCard.replace('S2: {from: task, next: S3, required: true}', 'S2: {from: task, next: S99, required: true}'));
ok('negative card: dangling next target rejected', checkCard(dangling).issues.some((i) => i.includes('next target S99 does not exist')));
const typoKey = writeCard('typo-key', baseCard.replace('S2: {from: task, next: S3, required: true}', 'S2: {form: task, next: S3, required: true}'));
ok('negative card: unknown node key rejected', checkCard(typoKey).issues.some((i) => i.includes('unknown key "form"')));
const endUnfinished = writeCard('end-unfinished', baseCard.replace('  current: S2', '  current: end'));
ok('negative card: current=end with unfinished steps rejected', checkCard(endUnfinished).issues.some((i) => i.includes('current=end but steps unfinished')));
const terminalEndIncomplete = writeCard('terminal-end-incomplete', baseCard.replace('status: active\n', 'status: done\n').replace('  current: S2', '  current: end'));
ok('terminal card: required step incompletion does not become structural close block', checkCard(terminalEndIncomplete).issues.length === 0);
const badYaml = writeCard('bad-yaml', baseCard.replace('title: 实现登录页（设计已定，待开发）', 'title: A, B'));
ok('negative card: unparsable YAML returns issue, does not crash', checkCard(badYaml).issues.some((i) => i.startsWith('yaml parse error') || i.startsWith('front-matter error')));
const badDecision = writeCard('bad-decision', baseCard.replace(/  S2: \{[^}]*\}/, '  S2: {type: decision, decided: D1}'));
ok('negative card: decision without branches rejected', checkCard(badDecision).issues.some((i) => i.includes('decision requires >=2 branches')));

const auditClean = auditCrossCard(
  [{ id: 'a', status: 'active', focus: '★', blocked: '—' }],
  [{ id: 'b', status: 'done' }],
  { a: { status: 'active' }, b: { status: 'done' } },
);
ok('auditCrossCard: clean ledgers pass', auditClean.length === 0);
const auditDirty = auditCrossCard(
  [{ id: 'a', status: 'paused', focus: '—', blocked: 'nope' }, { id: 'c', status: 'active', focus: '★', blocked: '—' }, { id: 'd', status: 'active', focus: '★', blocked: '—' }],
  [{ id: 'a', status: 'done' }, { id: 'z', status: 'blocked' }],
  { a: { status: 'active' }, c: { status: 'active' }, d: { status: 'active' }, orphan: { status: 'active' } },
);
ok('auditCrossCard: status mismatch / dual ledger / unknown blocked-by / archived-not-done / orphan detected', auditDirty.length >= 5, JSON.stringify(auditDirty));

/* auditCrossCard 的 blocked-by 检查（问题卡 audit-cross-card-deps）：
   指向已归档任务不误报、真正不存在的只报一条、多个依赖逐个查。 */
const auditArchivedDep = auditCrossCard(
  [{ id: 'a', status: 'active', focus: '—', blocked: 'done-task' }],
  [{ id: 'done-task', status: 'done' }],
  { a: { status: 'active', 'blocked-by': ['done-task'] }, 'done-task': { status: 'done' } },
);
ok('auditCrossCard: blocked-by 指向已归档任务不误报', auditArchivedDep.length === 0, JSON.stringify(auditArchivedDep));
const auditMissingDep = auditCrossCard(
  [{ id: 'a', status: 'active', focus: '—', blocked: 'no-such' }],
  [],
  { a: { status: 'active', 'blocked-by': ['no-such'] } },
);
ok('auditCrossCard: blocked-by 指向真正不存在的任务只报一条', auditMissingDep.filter((i) => i.includes('unknown task no-such')).length === 1, JSON.stringify(auditMissingDep));
const auditMultiDep = auditCrossCard(
  [{ id: 'a', status: 'active', focus: '—', blocked: 'b,c' }],
  [{ id: 'b', status: 'done' }, { id: 'c', status: 'done' }],
  { a: { status: 'active', 'blocked-by': ['b', 'c'] }, b: { status: 'done' }, c: { status: 'done' } },
);
ok('auditCrossCard: 多个依赖（逗号分隔）逐个查、不误报', auditMultiDep.length === 0, JSON.stringify(auditMultiDep));

const nonCurrentReceipt = applyReceipt({ current: 'S1', S1: {}, S2: {} }, [], goodBrief, { ...bkReceipt, step: 'S2' });
ok('applyReceipt: non-current step returns ok:false (no throw)', nonCurrentReceipt.ok === false && nonCurrentReceipt.issues.length > 0);

const del = parseDelegations(['- x | 委派 S2 → 子代理（attempt 1） | 成功 | — | —']);
ok('parseDelegations: 委派 line without receipt remains pending', del.length === 1 && del[0].step === 'S2' && del[0].hasReceipt === false);
const del2 = parseDelegations(['- x | 委派 S2 → 子代理（attempt 1） | 成功 | — | —', '- y | 回执 S2 已收 | 成功 | — | —']);
ok('parseDelegations: later receipt closes the delegation row', del2[0].hasReceipt === true);

/* 11. v3 audit round: shared pin check, decision/loop/parent invariants, audits */
{
  const mk = (name, body) => writeTmp(`v3/${name}.md`, body);
  const hash = skillHashDir(skillDir);
  const okHash12 = hash.slice(0, 12);
  const pin = (h) =>
    mk(
      `pin-${String(h).replace(/[^0-9a-z]/gi, '_')}`,
      `---\nkind: skeleton\nsource: {skill: wf, hash: "${h}"}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {required: true, next: end}\n---\n\n- [ ] S1 步骤\n`,
    );
  expectThrow('verify: 2-hex pin rejected (no more fail-open)', () => verifySkeleton(pin(hash.slice(0, 2)), skillDir), '12-64 hex');
  expectThrow('verify: 6-hex pin rejected', () => verifySkeleton(pin(hash.slice(0, 6)), skillDir), '12-64 hex');
  expectThrow('verify: 11-hex pin rejected', () => verifySkeleton(pin(hash.slice(0, 11)), skillDir), '12-64 hex');
  ok('verify: 12-hex prefix passes', verifySkeleton(pin(okHash12), skillDir).ok === true);
  ok('verify: full 64-hex correct passes', verifySkeleton(pin(hash), skillDir).ok === true);
  ok('verify: full 64-hex wrong is STALE', verifySkeleton(pin('a'.repeat(64)), skillDir).ok === false);
  expectThrow('pin: unquoted numeric hash rejected with readable message', () => verifySkeleton(
    mk(
      'pin-numeric',
      `---\nkind: skeleton\nsource: {skill: wf, hash: 123456789012}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {required: true, next: end}\n---\n\n- [ ] S1 步骤\n`,
    ),
    skillDir,
  ), 'must be quoted');
  ok('verifySkeleton and instantiate share one pin rule', (() => {
    try {
      instantiate({ skeletonPath: pin(hash.slice(0, 2)), skillDir });
      return false;
    } catch (e) {
      return String(e.message).includes('12-64 hex');
    }
  })());

  // decisions: reverse direction + duplicate + wrong node
  const decSkeleton = mk(
    'dec',
    `---\nkind: skeleton\nsource: {skill: wf, hash: ${okHash12}}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {required: true, next: S2}\n  S2: {type: decision, branches: [{if: A, go: S3}, {if: B, go: S4}]}\n  S3: {next: S5}\n  S4: {next: S5}\n  S5: {required: true, next: end}\n---\n\n- [ ] S1 a\n- [ ] S2 b\n- [ ] S3 c\n- [ ] S4 d\n- [ ] S5 e\n`,
  );
  expectThrow('decisions: entry for unknown node rejected', () =>
    instantiate({ skeletonPath: decSkeleton, skillDir, decisionsPath: mk('dec-bad', JSON.stringify({ D1: { node: 'S2', choice: 'A', reason: 'r' }, D2: { node: 'S9', choice: 'A', reason: 'r' } })) }), 'does not exist');
  expectThrow('decisions: two entries for one decision node rejected', () =>
    instantiate({ skeletonPath: decSkeleton, skillDir, decisionsPath: mk('dec-dup', JSON.stringify({ D1: { node: 'S2', choice: 'A', reason: 'r' }, D2: { node: 'S2', choice: 'B', reason: 'r' } })) }), 'more than one entry');
  expectThrow('params: block-style YAML rejected with readable JSON error (no stack)', () =>
    instantiate({ skeletonPath: decSkeleton, skillDir, paramsPath: mk('p-bad', 'D1:\n  node: S2\n') }), 'must be JSON');

  // template-like skeleton: both branches must not end up skipped; instance must be runnable to end
  const tplLike = instantiate({ skeletonPath: decSkeleton, skillDir, decisionsPath: mk('dec-b', JSON.stringify({ D1: { node: 'S2', choice: 'B', reason: '选择 B' } })) });
  const tplSteps = parseYaml(tplLike.yaml).steps;
  ok('decision branch B: S3 skipped, S4 live (exactly 1 live branch)', tplSteps.S3.skip === 'D1' && !tplSteps.S4.skip);
  const tplCard = writeTmp(
    'tpl-card/task.md',
    `---\nid: tpl-card\ntitle: T\nstatus: active\ncreated: 2026-11-12\nupdated: 2026-11-12\n${tplLike.yaml}\n---\n\n# T\n\n## 目标与验收\n\n- [ ] A1 x\n\n## 步骤清单\n\n- [ ] S1 a\n- [ ] S2 b\n- [ ] S3 c\n- [ ] S4 d\n- [ ] S5 e\n`,
  );
  ok('template-like instance passes check (no double-skip)', checkCard(tplCard).issues.length === 0);
  let tplState = { ...tplSteps };
  let tplDone = [];
  for (const n of ['S1', 'S2', 'S4', 'S5']) {
    const r = advance(tplState, tplDone, { type: 'complete', node: n });
    tplState = r.steps;
    tplDone = r.checked;
  }
  ok('template-like instance runs to end (branch B)', tplState.current === 'end');

  // loop body: non-last node must have next; last may omit
  const loopSkeleton = mk(
    'loop',
    `---\nkind: skeleton\nsource: {skill: wf, hash: ${okHash12}}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {type: loop, over: [a, b], body: [S2, S3], exit: end}\n  S2: {next: S3}\n  S3: {}\n---\n\n- [ ] S1 loop\n- [ ] S2 x\n- [ ] S3 y\n`,
  );
  ok('loop: last body node may omit next', instantiate({ skeletonPath: loopSkeleton, skillDir }).yaml.includes('S3: {'));
  const loopBad = mk(
    'loop-bad',
    `---\nkind: skeleton\nsource: {skill: wf, hash: ${okHash12}}\nworkflow: wf\nsteps:\n  entry: S1\n  S1: {type: loop, over: [a], body: [S2, S3], exit: end}\n  S2: {}\n  S3: {}\n---\n\n- [ ] S1 loop\n- [ ] S2 x\n- [ ] S3 y\n`,
  );
  const loopBadInst = instantiate({ skeletonPath: loopBad, skillDir });
  const loopCard = writeTmp(
    'loop-card/task.md',
    `---\nid: loop-card\ntitle: T\nstatus: active\ncreated: 2026-11-12\nupdated: 2026-11-12\n${loopBadInst.yaml}\n---\n\n# T\n\n- [ ] S1 loop\n- [ ] S2 x\n- [ ] S3 y\n`,
  );
  ok('negative card: non-last loop body node missing next rejected', checkCard(loopCard).issues.some((i) => i.includes('missing next')));
  expectThrow('resolveNext: skip node without next throws (no silent end)', () => advance({ current: 'S1', S1: { next: 'S2' }, S2: { skip: 'D1' }, S3: {} }, [], { type: 'complete', node: 'S1' }), 'no next');

  // parent/child invariant + duplicate checkbox single issue
  const parentChild = writeTmp(
    'pc-card/task.md',
    `---\nid: pc-card\ntitle: T\nstatus: active\ncreated: 2026-11-12\nupdated: 2026-11-12\nsteps:\n  entry: S1\n  current: S1.1\n  S1: {from: task, next: end}\n  S1.1: {from: task, next: end}\n---\n\n# T\n\n- [x] S1 父\n  - [ ] S1.1 子\n`,
  );
  ok('negative card: checked parent with unchecked child rejected', checkCard(parentChild).issues.some((i) => i.includes('is checked but child')));
  expectThrow('advance: parent cannot complete before children', () =>
    advance({ current: 'S1', S1: { next: 'S1.1' }, 'S1.1': { next: 'end' } }, [], { type: 'complete', node: 'S1' }), 'children not finished');
  const dupBox = writeTmp('dup-card/task.md', (() => {
    const t = read('examples/demo-tasks/login-page/task.md').replace(/\n- \[ \] S2 [^\n]*/, '\n- [ ] S2 dup\n- [ ] S2 dup2');
    return t.replace('id: login-page', 'id: dup-card');
  })());
  const dupIssues = checkCard(dupBox).issues.filter((i) => i.includes('duplicate checkbox'));
  ok('negative card: duplicate checkbox reported once', dupIssues.length === 1, JSON.stringify(dupIssues));

  // applyReceipt: all four statuses require current step (brief and receipt agree on step)
  const briefS2 = { ...goodBrief, step: 'S2' };
  const receiptS2 = { ...bkReceipt, step: 'S2' };
  ok('applyReceipt: partial on non-current step returns ok:false', applyReceipt({ current: 'S1', S1: {}, S2: {} }, [], briefS2, { ...receiptS2, status: 'partial', remaining_work: ['x'] }).ok === false);
  ok('applyReceipt: input_required on non-current step returns ok:false', applyReceipt({ current: 'S1', S1: {}, S2: {} }, [], briefS2, { ...receiptS2, status: 'input_required', question: 'q' }).ok === false);
  ok('applyReceipt: completed on non-current step returns ok:false', applyReceipt({ current: 'S1', S1: {}, S2: {} }, [], briefS2, { ...receiptS2, status: 'completed' }).ok === false);

  // auditCrossCard: archived rows and duplicate active rows
  const audit = auditCrossCard(
    [{ id: 'a', status: 'active', focus: '★', blocked: '—' }, { id: 'a', status: 'active', focus: '—', blocked: '—' }],
    [{ id: 'b', status: 'paused' }, { id: 'ghost', status: 'done' }],
    { a: { status: 'done' }, b: { status: 'done' } },
  );
  ok('auditCrossCard: duplicate active row detected', audit.some((i) => i.includes('duplicate active ledger row')));
  ok('auditCrossCard: archived row without card detected', audit.some((i) => i.includes('archived row ghost has no card')));
  ok('auditCrossCard: archived status mismatch detected', audit.some((i) => i.includes('archived status paused != card done')));
}

/* 12. Differential ("对拍") tests: check's routing verdict must match advance's ability to run.
   This is the regression net for the "two brains" finding: same steps, one verdict. */
{
  const walkToEnd = (steps, checked = [], max = 80) => {
    let st = JSON.parse(JSON.stringify(steps));
    let ck = [...checked];
    for (let i = 0; i < max; i += 1) {
      if (st.current === 'end') return { ok: true, steps: st };
      try {
        const r = advance(st, ck, { type: 'complete', node: st.current });
        st = r.steps;
        ck = r.checked;
      } catch (e) {
        return { ok: false, error: String(e.message) };
      }
    }
    return { ok: false, error: 'no termination' };
  };
  const routingIssue = (issues) =>
    issues.filter((i) =>
      /missing next|next target|branch target|live branch|unknown type|unknown key|body node|exit target|pass target|exhausted target|current points|skip\/waive node|parent .* missing/.test(i),
    );
  const cases = [
    { name: 'linear ok', steps: { current: 'S1', S1: { next: 'S2' }, S2: { next: 'end' } } },
    {
      name: 'decision one live branch',
      steps: {
        current: 'S1',
        S1: { next: 'S2' },
        S2: { type: 'decision', decided: 'D1', branches: [{ if: 'A', go: 'S3' }, { if: 'B', go: 'S4' }] },
        S3: { next: 'end', skip: 'D1' },
        S4: { next: 'end' },
      },
    },
    {
      name: 'decision two live branches (should be caught by check AND advance)',
      steps: {
        current: 'S1',
        S1: { next: 'S2' },
        S2: { type: 'decision', decided: 'D1', branches: [{ if: 'A', go: 'S3' }, { if: 'B', go: 'S4' }] },
        S3: { next: 'end' },
        S4: { next: 'end' },
      },
    },
    {
      name: 'decision zero live branches',
      steps: {
        current: 'S1',
        S1: { next: 'S2' },
        S2: { type: 'decision', decided: 'D1', branches: [{ if: 'A', go: 'S3' }, { if: 'B', go: 'S4' }] },
        S3: { next: 'end', skip: 'D1' },
        S4: { next: 'end', skip: 'D1' },
      },
    },
    { name: 'normal node missing next', steps: { current: 'S1', S1: {}, S2: { next: 'end' } } },
    { name: 'dangling next', steps: { current: 'S1', S1: { next: 'S99' }, S2: { next: 'end' } } },
    { name: 'skip node missing next', steps: { current: 'S1', S1: { next: 'S2' }, S2: { skip: 'D1' }, S3: { next: 'end' } } },
    {
      name: 'loop ok',
      steps: {
        current: 'S1',
        S1: { type: 'loop', over: ['a'], body: ['S2', 'S3'], exit: 'end' },
        S2: { next: 'S3' },
        S3: {},
      },
    },
    {
      name: 'loop non-last body node missing next',
      steps: {
        current: 'S1',
        S1: { type: 'loop', over: ['a'], body: ['S2', 'S3'], exit: 'end' },
        S2: {},
        S3: {},
      },
    },
  ];
  for (const c of cases) {
    const diag = diagnoseSteps(c.steps, 'active');
    const bad = routingIssue(diag.issues).length > 0;
    const walk = walkToEnd(c.steps);
    ok(`differential: ${c.name} — check verdict == advance outcome`, bad !== walk.ok, `checkBad=${bad} walkOk=${walk.ok} ${walk.error || ''}`);
  }
  // State-only issue (parent checked, child not) must not block routing:
  const stateCase = {
    current: 'S1.1',
    S1: { next: 'end' },
    'S1.1': { next: 'end' },
  };
  const diag = diagnoseSteps(stateCase, 'active', new Set(['S1']));
  const walk = walkToEnd(stateCase);
  ok('differential: state-only issue (parent checked) does not block routing', routingIssue(diag.issues).length === 0 && walk.ok);

  // Template test: the shipped skeleton template, both branches, must be valid and runnable.
  const templateText = read('packages/skill/templates/../skills/task-card/templates/skeleton.md');
  const okHash12 = skillHashDir(skillDir).slice(0, 12);
  for (const [choice, expect] of [
    ['<条件A>', 'S3'],
    ['<条件B>', 'S4'],
  ]) {
    const filled = templateText
      .replace(/\{\{workflow\}\}/g, 'demo-flow')
      .replace(/\{\{hash\}\}/g, okHash12)
      .replace(/<workflow-name>/g, 'demo-flow')
      .replace(/<skillHash>/g, okHash12);
    const tplPath = writeTmp(`tpl/${choice === '<条件A>' ? 'a' : 'b'}.skeleton.md`, filled);
    const decPath = writeTmp(`tpl/${choice === '<条件A>' ? 'a' : 'b'}.decisions.json`, JSON.stringify({ D1: { node: 'S2', choice, reason: '模板测试' } }));
    const inst = instantiate({ skeletonPath: tplPath, skillDir, decisionsPath: decPath });
    const cardPath = writeTmp(
      `tpl-card-${choice === '<条件A>' ? 'a' : 'b'}/task.md`,
      `---\nid: tpl-card-${choice === '<条件A>' ? 'a' : 'b'}\ntitle: T\nstatus: active\ncreated: 2026-11-12\nupdated: 2026-11-12\n${inst.yaml}\n---\n\n# T\n\n${inst.boxes.join('\n')}\n`,
    );
    const rep = checkCardReport(cardPath);
    const walk = walkToEnd(parseYaml(inst.yaml).steps);
    ok(`shipped template branch ${choice}: check PASS and advance reaches end`, rep.ok && walk.ok, JSON.stringify(rep.issues));
  }
  // Legacy check must not swallow front-matter issues (cmdCheck uses checkCardReport).
  const legacyBad = writeTmp('legacy-bad/task.md', '---\nid: legacy-bad\nstatus: doing\n---\n\n# 无标题旧卡\n');
  const rep = checkCardReport(legacyBad);
  ok('legacy card: missing title/created still reported (not swallowed)', rep.legacy === true && rep.ok === false && rep.issues.length > 0, JSON.stringify(rep.issues));
}

/* 13. framework-maintain issue-card template must produce a valid card */
{
  const tpl = read('workflows/framework-maintain/templates/issue-card.md');
  const filled = tpl
    .replace(/<issue-id>/g, 'maint-card')
    .replace(/<问题一句话：现象 \+ 期望>/g, '检查器文案：skip 节点报错写成普通节点')
    .replace(/<当前里程碑卡 id，如 task-card-m2>/g, 'task-card-m2')
    .replace(/<YYYY-MM-DD>/g, '2026-11-12')
    .replace(/<YYYY-MM-DD HH:mm>/g, '2026-11-12 18:40');
  const p = writeTmp('maint-card/task.md', filled);
  const rep = checkCard(p);
  // D2（审计 N10）：问题卡的五个步骤都按维护流程的规范做，模板里 from 写的是 framework-maintain，填好值后应原样带出来。
  // 早先模板写的是 task：照模板开的问题卡，check 不查阶段证据，维护流程做的步骤勾了也没人问证据。
  const tplSteps = parseYaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(filled)[1]).steps;
  const froms = ['S1', 'S2', 'S3', 'S4', 'S5'].map((id) => tplSteps[id]?.from);
  ok('framework-maintain template produces a valid card', rep.issues.length === 0 && froms.every((f) => f === 'framework-maintain'), JSON.stringify({ issues: rep.issues, froms }));
}

/* 14. docs: 项目文档引用（契约 §2.4） */
{
  const proj = join(TMP, 'docs-project');
  mkdirSync(join(proj, 'tasks', 'card-a'), { recursive: true });
  mkdirSync(join(proj, 'docs'), { recursive: true });
  writeFileSync(join(proj, 'task-card.config.yml'), 'tasksDir: tasks\n', 'utf8');
  writeFileSync(join(proj, 'docs', 'roadmap.md'), '# 路线图\n\n正文\n', 'utf8');
  writeFileSync(join(proj, 'docs', 'big.md'), Array.from({ length: 200 }, (_, i) => `第 ${i} 行`).join('\n'), 'utf8');
  const cardTemplate = (docsLine) => `---
id: card-a
title: 测试 docs
status: active
created: 2026-11-16
updated: 2026-11-16
${docsLine}
steps:
  entry: S1
  current: S1
  S1: {from: task, required: true, next: end}
---

# 测试 docs

## 目标与验收

一句话目标：测 docs。

- [ ] A1 测

## 已验证事实

- 2026-11-16 无

## 关键决策

- 2026-11-16 | D1 无

## 步骤清单

- [ ] S1 无

## 下一步

无。

## Resume 指针

- 做到哪：S1
- 入口：本卡
- 暂停原因：无。

## 执行史

- 2026-11-16 16:00 | 开卡 | 成功 | 无 | —
`;
  const cardPath = join(proj, 'tasks', 'card-a', 'task.md');

  writeFileSync(cardPath, cardTemplate('docs: [docs/roadmap.md]'), 'utf8');
  const okDocs = checkCardReport(cardPath);
  ok('docs: 合法引用不产生 docs 告警', okDocs.ok && !okDocs.warnings.some((w) => /docs/i.test(w)), JSON.stringify(okDocs.warnings));

  writeFileSync(cardPath, cardTemplate('docs: [docs/roadmap.md, docs/missing.md, ../outside.md, docs/roadmap.md, task.md]'), 'utf8');
  const badDocs = checkCardReport(cardPath);
  ok(
    'docs: 缺失/越界/重复/状态源都告警且不阻断',
    badDocs.ok
      && badDocs.warnings.some((w) => w.includes('文件不存在'))
      && badDocs.warnings.some((w) => w.includes('越出项目根'))
      && badDocs.warnings.some((w) => w.includes('重复引用'))
      && badDocs.warnings.some((w) => w.includes('不能指向任务卡')),
    JSON.stringify(badDocs.warnings),
  );

  writeFileSync(cardPath, cardTemplate('docs: 123'), 'utf8');
  const shapeDocs = checkCardReport(cardPath);
  ok('docs: 非法形状告警', shapeDocs.warnings.some((w) => w.includes('必须是字符串或字符串列表')), JSON.stringify(shapeDocs.warnings));

  writeFileSync(cardPath, cardTemplate('docs: [docs/big.md, docs/missing.md]'), 'utf8');
  const ctx = buildContext(cardPath, { head: 5, max: 40 }).join('\n');
  ok('context: 列清单并报告缺失', ctx.includes('## 必读文档（2）') && ctx.includes('[存在] docs/big.md') && ctx.includes('[缺失/非法] docs/missing.md'));
  ok('context: 超长文档标摘要行数', ctx.includes('摘要 5/200 行'));
  ok('context: 摘要按 head 截断', ctx.includes('第 0 行') && !ctx.includes('第 5 行'));
  ok('context: 声明文档不是状态源', ctx.includes('文档不是状态源'));

  writeFileSync(cardPath, cardTemplate('docs: []'), 'utf8');
  const ctxNone = buildContext(cardPath, {}).join('\n');
  ok('context: 无 docs 明确写未声明', ctxNone.includes('无（未声明 docs）'));

  // docs 汇总：反查「文档 → 任务」并报告缺失（A9）
  writeFileSync(cardPath, cardTemplate('docs: [docs/roadmap.md, docs/missing.md]'), 'utf8');
  const cardB = join(proj, 'tasks', 'card-b');
  mkdirSync(cardB, { recursive: true });
  writeFileSync(join(cardB, 'task.md'), cardTemplate('docs: [docs/roadmap.md]').replace('id: card-a', 'id: card-b'), 'utf8');
  const report = buildDocsReport(proj).join('\n');
  ok('docs 汇总：列出文档与引用任务', report.includes('docs/roadmap.md') && report.includes('← card-a, card-b'), report);
  ok('docs 汇总：复用计数与异常项', report.includes('复用（≥2 个任务引用）：1 份') && report.includes('[异常] docs/missing.md'), report);

  const emptyProj = join(TMP, 'docs-empty');
  mkdirSync(join(emptyProj, 'tasks', 'x'), { recursive: true });
  writeFileSync(join(emptyProj, 'task-card.config.yml'), 'tasksDir: tasks\n', 'utf8');
  writeFileSync(join(emptyProj, 'tasks', 'x', 'task.md'), cardTemplate('docs: []'), 'utf8');
  const emptyReport = buildDocsReport(emptyProj).join('\n');
  ok('docs 汇总：无声明时明确空态', emptyReport.includes('没有任务声明 docs'), emptyReport);
}

rmSync(TMP, { recursive: true, force: true });
console.log(`\nPASS ${pass} | FAIL ${fail}`);
if (fail) {
  console.error('Failures:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
