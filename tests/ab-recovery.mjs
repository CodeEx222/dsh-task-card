#!/usr/bin/env node
// S3 (M1.3): recovery-protocol A/B — **proxy measurement, not real token counting**.
//
//   A = field-partitioned read set: front-matter + 目标与验收 + 已验证事实 +
//       关键决策(近3) + 下一步 + Resume 指针
//   B = "read recent history": the whole card (including full 执行史)
//
// Metrics are character counts and a stated token estimate (chars/3, mixed CJK),
// plus a sufficiency check: does A retain everything the next action needs?
// Design calls this a 建议门 (small sample): real-project sampling remains optional.
//
// Run: node tests/ab-recovery.mjs

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TASKS = ['login-page', 'import-batch', 'api-limit'];

function sectionsOf(md) {
  const body = md.replace(/^---[\s\S]*?---\r?\n/, '');
  const out = {};
  let current = null;
  for (const line of body.split(/\r?\n/)) {
    const m = /^## (.+)$/.exec(line);
    if (m) {
      current = m[1].trim();
      out[current] = [];
    } else if (current) out[current].push(line);
  }
  return out;
}

function buildA(md) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md);
  const sec = sectionsOf(md);
  const decisions = (sec['关键决策'] || []).filter((l) => /^- /.test(l)).slice(-3);
  const parts = [
    fm ? fm[0] : '',
    '## 目标与验收',
    ...(sec['目标与验收'] || []),
    '## 已验证事实',
    ...(sec['已验证事实'] || []),
    '## 关键决策（近 3 条）',
    ...decisions,
    '## 下一步',
    ...(sec['下一步'] || []),
    '## Resume 指针',
    ...(sec['Resume 指针'] || []),
  ];
  return parts.join('\n');
}

const rows = [];
let ok = true;
for (const id of TASKS) {
  const md = readFileSync(join(ROOT, `examples/demo-tasks/${id}/task.md`), 'utf8');
  const sec = sectionsOf(md);
  const a = buildA(md);
  const b = md;
  const charsA = [...a].length;
  const charsB = [...b].length;
  const nextAction = (sec['下一步'] || []).join('').trim();
  const currentStep = /^\s*current:\s*(\S+)/m.exec(md)?.[1];
  const acceptance = (sec['目标与验收'] || []).filter((l) => /^- \[[ x]\] A\d+/.test(l)).length;
  const sufficiency = {
    nextAction: nextAction.length > 0 && a.includes(nextAction),
    currentStep: Boolean(currentStep) && a.includes(`current: ${currentStep}`),
    acceptance: acceptance > 0 && a.includes('A1'),
    historyExcluded: !/^\s*-\s*2026-\d\d-\d\d \d\d:\d\d \|/m.test(a),
  };
  // Structural properties (constructive, not an efficiency measurement):
  const structural = {
    aStrictSubsetOfB: charsA < charsB,
    bKeepsHistory: b.includes('执行史'),
    aDropsHistory: !a.includes('## 执行史'),
  };
  const pass = Object.values(sufficiency).every(Boolean) && Object.values(structural).every(Boolean);
  if (!pass) ok = false;
  rows.push({
    id,
    charsA,
    charsB,
    tokensA: Math.ceil(charsA / 3),
    tokensB: Math.ceil(charsB / 3),
    ratio: (charsA / charsB).toFixed(2),
    sufficiency,
    structural,
    pass,
  });
}

console.log('恢复协议 A/B（代理指标：字符数；tokens ≈ chars/3，仅用于同量级对比）\n');
console.log('| 任务 | A 字符 | B 字符 | A 估算 tokens | B 估算 tokens | A/B | 必读区充分性 | 判定 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  const suff = Object.entries(r.sufficiency).map(([k, v]) => `${k}:${v ? 'ok' : 'MISS'}`).join(' ');
  console.log(`| ${r.id} | ${r.charsA} | ${r.charsB} | ${r.tokensA} | ${r.tokensB} | ${r.ratio} | ${suff} | ${r.pass ? 'PASS' : 'FAIL'} |`);
}

const avgA = Math.round(rows.reduce((s, r) => s + r.tokensA, 0) / rows.length);
const avgB = Math.round(rows.reduce((s, r) => s + r.tokensB, 0) / rows.length);
console.log(`\n平均估算 tokens：A=${avgA} / B=${avgB}（A/B=${(avgA / avgB).toFixed(2)}）`);
console.log('性质判据（**构造性**，非效率测量）：A 是 B 的真子集、A 含下一步/当前步骤/验收、A 排除执行史、B 保留执行史 → 通过。');
console.log('诚实标注：A/B 比值是**构造上界**（A 按约定只取四个必读节，必然小于全文），不是真实 token 收益；真实项目抽样为可选复验，不作为效率证明。');
if (!ok) {
  console.error(`FAIL: ${rows.filter((r) => !r.pass).map((r) => r.id).join(',')}`);
  process.exit(1);
}
console.log(`PASS ${rows.filter((r) => r.pass).length} | FAIL 0 | 任务数 ${rows.length}`);
