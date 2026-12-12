#!/usr/bin/env node
// Skeleton tooling for the task-card skill (zero third-party dependencies).
//
// Commands:
//   hash <skillDir>                        print skillHash (references/task-format.md §3.8)
//   verify <skeleton.md> <skillDir>        compare skeleton source.hash with current skillHash
//   test                                   reproduce the contract's T1-T3 vectors
//   fingerprint <task.md>                  print the card's 12-hex steps fingerprint (task-format.md §4.7)
//   instantiate <skeleton.md> --skill <dir> [--params p.json] [--decisions d.json] [--out file]
//                                          pure function: skeleton + params + decisions -> instance fragment
//
// Instantiate output = normalized `steps:` YAML + checkbox list (the agent merges it into the card
// and appends the execution-history receipt line with the real date).
// Params/decisions are JSON files (JSON is a YAML subset), so the parser stays tiny.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const INCLUDED_ROOTS = ['SKILL.md', 'references', 'templates'];

/* ------------------------------ hashing ------------------------------ */

function collectFiles(skillDir) {
  if (!existsSync(skillDir) || !statSync(skillDir).isDirectory()) {
    throw new Error(`skill dir does not exist or is not a directory: ${skillDir}`);
  }
  if (!existsSync(join(skillDir, 'SKILL.md'))) {
    throw new Error(`skill dir has no SKILL.md: ${skillDir}`);
  }
  const out = [];
  const walk = (absDir, relDir) => {
    for (const name of readdirSync(absDir).sort()) {
      const abs = join(absDir, name);
      const rel = relDir ? `${relDir}/${name}` : name;
      const st = statSync(abs);
      if (st.isDirectory()) walk(abs, rel);
      else if (st.isFile() && rel.endsWith('.md')) out.push({ abs, rel });
    }
  };
  for (const root of INCLUDED_ROOTS) {
    const abs = join(skillDir, root);
    if (!existsSync(abs)) continue;
    if (statSync(abs).isFile()) {
      if (root.endsWith('.md')) out.push({ abs, rel: root });
    } else walk(abs, root);
  }
  return out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}

const normalizeLineEndings = (bytes) =>
  bytes.includes(0x0d) ? Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : bytes;

function skillHashFromEntries(entries) {
  const sorted = [...entries].sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  const chunks = [];
  for (const { rel, bytes } of sorted) {
    // 跨平台一致性：Git 在 core.autocrlf=true（Windows 默认）下会把工作树转成 CRLF，
    // 直接哈希工作树字节会让同一份 skill 在不同平台算出不同哈希。契约要求哈希跨平台一致，
    // 因此先做唯一的归一化：CRLF→LF；其余字节原样（不改编码、不裁剪）。
    // LF 内容的归一化结果与自身相同，存量 12 位钉版继续有效。
    const body = normalizeLineEndings(Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes));
    chunks.push(Buffer.from(rel, 'utf8'), Buffer.from([0]));
    chunks.push(Buffer.from(String(body.length), 'utf8'), Buffer.from([0]));
    chunks.push(body);
  }
  const h = createHash('sha256');
  for (const c of chunks) h.update(c);
  return h.digest('hex');
}

function skillHashDir(skillDir) {
  return skillHashFromEntries(
    collectFiles(skillDir).map(({ abs, rel }) => ({ rel, bytes: readFileSync(abs) })),
  );
}

/* --------------------------- tiny YAML subset ------------------------- */
// Supports: nested block maps, inline flow maps/lists ({a: b, c: [..]}), quoted/bare scalars,
// booleans, numbers, null, comments (# outside quotes), and flow values wrapped over lines.

function stripComment(line) {
  let inS = false;
  let inD = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (c === '#' && !inS && !inD && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).replace(/\s+$/, '');
    }
  }
  return line.replace(/\s+$/, '');
}

function bracketBalance(text) {
  let depth = 0;
  let inS = false;
  let inD = false;
  for (const c of text) {
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (!inS && !inD && (c === '{' || c === '[')) depth += 1;
    else if (!inS && !inD && (c === '}' || c === ']')) depth -= 1;
  }
  return depth;
}

function parseFlow(text) {
  let i = 0;
  const ws = () => {
    while (i < text.length && /\s/.test(text[i])) i += 1;
  };
  const scalar = () => {
    ws();
    if (text[i] === '"' || text[i] === "'") {
      const q = text[i];
      i += 1;
      let s = '';
      while (i < text.length && text[i] !== q) {
        if (q === '"' && text[i] === '\\') {
          i += 1;
          s += text[i];
        } else s += text[i];
        i += 1;
      }
      i += 1;
      return s;
    }
    let s = '';
    while (i < text.length && !',}]'.includes(text[i])) {
      s += text[i];
      i += 1;
    }
    s = s.trim();
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === 'null' || s === '') return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    return s;
  };
  const value = () => {
    ws();
    if (text[i] === '{') return map();
    if (text[i] === '[') return list();
    return scalar();
  };
  const map = () => {
    i += 1;
    const out = {};
    ws();
    if (text[i] === '}') {
      i += 1;
      return out;
    }
    for (;;) {
      ws();
      let key = '';
      if (text[i] === '"' || text[i] === "'") key = scalar();
      else {
        while (i < text.length && text[i] !== ':') key += text[i++];
        key = key.trim();
      }
      ws();
      if (text[i] !== ':') throw new Error(`flow map: expected ":" near "${text.slice(i)}"`);
      i += 1;
      out[key] = value();
      ws();
      if (text[i] === ',') {
        i += 1;
        continue;
      }
      if (text[i] === '}') {
        i += 1;
        return out;
      }
      throw new Error(`flow map: expected "," or "}" near "${text.slice(i)}"`);
    }
  };
  const list = () => {
    i += 1;
    const out = [];
    ws();
    if (text[i] === ']') {
      i += 1;
      return out;
    }
    for (;;) {
      out.push(value());
      ws();
      if (text[i] === ',') {
        i += 1;
        continue;
      }
      if (text[i] === ']') {
        i += 1;
        return out;
      }
      throw new Error(`flow list: expected "," or "]" near "${text.slice(i)}"`);
    }
  };
  const result = value();
  ws();
  if (i !== text.length) throw new Error(`flow: trailing input "${text.slice(i)}"`);
  return result;
}

function parseYaml(text) {
  const raw = text.split(/\r?\n/);
  const lines = [];
  for (let n = 0; n < raw.length; n += 1) {
    const line = stripComment(raw[n]);
    if (!line.trim()) continue;
    lines.push({ indent: line.match(/^\s*/)[0].length, text: line.trim(), n });
  }
  let idx = 0;
  const parseList = (indent) => {
    const out = [];
    while (idx < lines.length && lines[idx].indent === indent && lines[idx].text.startsWith('- ')) {
      const item = lines[idx].text.slice(2).trim();
      idx += 1;
      const m = /^([A-Za-z0-9_.@-]+):\s*(.*)$/.exec(item);
      if (!m) {
        out.push(parseFlow(item));
        continue;
      }
      const obj = {};
      let [key, rest] = [m[1], m[2]];
      if (rest.startsWith('{') || rest.startsWith('[')) {
        while (idx < lines.length && bracketBalance(rest) > 0) {
          rest += ` ${lines[idx].text}`;
          idx += 1;
        }
        obj[key] = parseFlow(rest);
      } else if (rest === '') {
        if (idx < lines.length && lines[idx].indent > indent) {
          obj[key] = lines[idx].text.startsWith('- ') ? parseList(lines[idx].indent) : parseBlock(lines[idx].indent);
        } else obj[key] = null;
      } else {
        obj[key] = parseFlow(rest);
      }
      // Continuation keys of the same list item (e.g. "- name: x\n  status: passed").
      if (idx < lines.length && lines[idx].indent > indent && !lines[idx].text.startsWith('- ')) {
        Object.assign(obj, parseBlock(lines[idx].indent));
      }
      out.push(obj);
    }
    return out;
  };
  const parseBlock = (indent) => {
    const out = {};
    while (idx < lines.length && lines[idx].indent === indent) {
      const m = /^([A-Za-z0-9_.@-]+):\s*(.*)$/.exec(lines[idx].text);
      if (!m) throw new Error(`yaml: cannot parse line ${lines[idx].n + 1}: ${lines[idx].text}`);
      const [, key, restRaw] = m;
      idx += 1;
      let rest = restRaw;
      // Flow value spanning multiple lines.
      if (rest && bracketBalance(rest) > 0) {
        while (idx < lines.length && bracketBalance(rest) > 0) {
          rest += ` ${lines[idx].text}`;
          idx += 1;
        }
      }
      if (rest === '') {
        if (idx < lines.length && lines[idx].indent > indent) {
          out[key] = lines[idx].text.startsWith('- ') ? parseList(lines[idx].indent) : parseBlock(lines[idx].indent);
        } else out[key] = null;
      } else if (rest.startsWith('{') || rest.startsWith('[')) {
        out[key] = parseFlow(rest);
      } else {
        out[key] = parseFlow(rest);
      }
    }
    return out;
  };
  const result = parseBlock(0);
  if (idx !== lines.length) throw new Error(`yaml: unexpected indentation at line ${lines[idx].n + 1}`);
  return result;
}

/* ------------------------------ skeleton ------------------------------ */

function splitFrontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error('no front-matter block (--- ... ---)');
  return { front: m[1], body: m[2] };
}

function loadSkeleton(path) {
  const { front, body } = splitFrontMatter(readFileSync(path, 'utf8'));
  const fm = parseYaml(front);
  if (fm.kind !== 'skeleton') throw new Error('front-matter kind must be "skeleton"');
  if (!fm.source || fm.source.hash === undefined || fm.source.hash === null) throw new Error('skeleton requires source.hash');
  if (typeof fm.source.hash === 'number') {
    throw new Error('source.hash must be quoted (a pure-number pin loses leading zeros / length)');
  }
  const pinned = String(fm.source.hash).toLowerCase();
  if (!/^[0-9a-f]{12,64}$/.test(pinned)) throw new Error(`invalid pinned hash "${pinned}": source.hash must be 12-64 hex chars`);
  if (!fm.workflow) throw new Error('skeleton requires workflow');
  if (!fm.steps || typeof fm.steps !== 'object') throw new Error('skeleton requires steps block');
  if (!fm.steps.entry) throw new Error('skeleton steps requires entry');
  const nodes = {};
  for (const [k, v] of Object.entries(fm.steps)) {
    if (k === 'entry' || k === 'current' || k === 'source') continue;
    if (typeof v !== 'object' || v === null) throw new Error(`step ${k} must be a map`);
    nodes[k] = v;
  }
  return { fm, body, nodes };
}

const PINNED = (v) => {
  if (v === undefined || v === null) return null;
  if (typeof v === 'number') return String(v);
  return String(v).toLowerCase();
};

/** Single source of truth for pin comparison: 12-64 hex; full 64 => exact, shorter => prefix. */
export function verifySkeleton(skeletonPath, skillDir) {
  const sk = loadSkeleton(skeletonPath);
  const current = skillHashDir(skillDir);
  const pinned = PINNED(sk.fm.source.hash);
  const ok = pinned.length === 64 ? current === pinned : current.startsWith(pinned);
  return { ok, pinned, current, skeleton: sk };
}

/* ---------------------------- instantiate ----------------------------- */

function deepClone(v) {
  return JSON.parse(JSON.stringify(v));
}

function replacePlaceholders(value, params, used, where) {
  if (typeof value === 'string') {
    const exact = /^\{\{([A-Za-z0-9_]+)\}\}$/.exec(value);
    if (exact) {
      if (!(exact[1] in params)) throw new Error(`missing param "${exact[1]}" (used by ${where})`);
      used.add(exact[1]);
      return params[exact[1]];
    }
    return value.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_, name) => {
      if (!(name in params)) throw new Error(`missing param "${name}" (used by ${where})`);
      used.add(name);
      const v = params[name];
      return Array.isArray(v) ? v.join(', ') : String(v);
    });
  }
  if (Array.isArray(value)) return value.map((x, i) => replacePlaceholders(x, params, used, `${where}[${i}]`));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = replacePlaceholders(v, params, used, `${where}.${k}`);
    return out;
  }
  return value;
}

function collectPlaceholderNames(value, out = new Set()) {
  if (typeof value === 'string') {
    for (const m of value.matchAll(/\{\{([A-Za-z0-9_]+)\}\}/g)) out.add(m[1]);
  } else if (Array.isArray(value)) value.forEach((v) => collectPlaceholderNames(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectPlaceholderNames(v, out));
  return out;
}

const isSafeBare = (s) => /^[A-Za-z0-9_./@:+()\u4e00-\u9fa5-]+$/.test(s) && !/^(true|false|null)$/.test(s);

function renderScalar(v) {
  if (v === true || v === false) return String(v);
  if (v === null) return 'null';
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return `[${v.map(renderScalar).join(', ')}]`;
  if (typeof v === 'object') return renderFlowMap(v);
  return isSafeBare(v) ? v : JSON.stringify(v);
}

function renderFlowMap(obj) {
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${k}: ${renderScalar(obj[k])}`).join(', ')}}`;
}

/** Natural order for step ids: S1 < S1.2 < S1.10 < S1.10.1 (dot segments compared numerically). */
function naturalCompare(a, b) {
  const pa = a.split('.');
  const pb = b.split('.');
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    if (pa[i] === undefined) return -1;
    if (pb[i] === undefined) return 1;
    const na = /^\d+$/.test(pa[i]);
    const nb = /^\d+$/.test(pb[i]);
    if (na && nb) {
      const diff = Number(pa[i]) - Number(pb[i]);
      if (diff !== 0) return diff;
    } else {
      const diff = pa[i] < pb[i] ? -1 : pa[i] > pb[i] ? 1 : 0;
      if (diff !== 0) return diff;
    }
  }
  return 0;
}

function renderSteps(steps) {
  const lines = ['steps:'];
  for (const key of ['source', 'entry', 'current']) {
    if (steps[key] !== undefined) lines.push(`  ${key}: ${renderScalar(steps[key])}`);
  }
  for (const id of Object.keys(steps).sort(naturalCompare)) {
    if (['source', 'entry', 'current'].includes(id)) continue;
    lines.push(`  ${id}: ${renderFlowMap(steps[id])}`);
  }
  return lines.join('\n');
}

function checkboxFromBody(body) {
  const lines = [];
  for (const line of body.split(/\r?\n/)) {
    const m = /^(\s*)-\s*\[\s*\]\s+(S[0-9A-Za-z_.]*)\s+(.*)$/.exec(line);
    if (!m) continue;
    // 保留实际缩进；层级是否匹配由覆盖检查负责（支持 S1.1.1 这类多层 id）。
    lines.push(`${m[1]}- [ ] ${m[2]} ${m[3]}`.replace(/\s+$/, ''));
  }
  return lines;
}

function instantiate({ skeletonPath, skillDir, paramsPath, decisionsPath }) {
  const { ok: pinOk, pinned, current: currentHash, skeleton: sk } = verifySkeleton(skeletonPath, skillDir);
  if (!pinOk) {
    throw new Error(
      `stale skeleton: pinned ${pinned}, current ${currentHash.slice(0, 12)} — update skeleton and re-pin before instantiating`,
    );
  }
  const readJson = (p, label) => {
    if (!p) return {};
    const text = readFileSync(p, 'utf8');
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`${label} must be JSON (YAML subset): ${e.message}`);
    }
  };
  const params = readJson(paramsPath, 'params');
  const decisions = readJson(decisionsPath, 'decisions');

  const nodes = deepClone(sk.nodes);
  const used = new Set();
  for (const [id, node] of Object.entries(nodes)) {
    nodes[id] = replacePlaceholders(node, params, used, id);
  }
  for (const name of Object.keys(params)) {
    if (!used.has(name)) throw new Error(`unused param "${name}"`);
  }
  // Source marker: skeleton-derived nodes carry from=<workflow>; task-added steps may use `task`.
  for (const node of Object.values(nodes)) {
    if (node.from === undefined) node.from = sk.fm.workflow;
  }

  // Decisions: pin decided, mark the targets of unselected branches as skipped.
  const decisionNodes = Object.entries(nodes).filter(([, n]) => n.type === 'decision').map(([id]) => id);
  const usedDecisionNodes = new Set();
  for (const [id, node] of Object.entries(nodes)) {
    if (node.type !== 'decision') continue;
    const chosen = Object.entries(decisions).find(([, d]) => d && d.node === id);
    if (!chosen) throw new Error(`decision node ${id} has no entry in decisions file`);
    const [dId, d] = chosen;
    if (usedDecisionNodes.has(id)) throw new Error(`decision node ${id} has more than one entry in decisions file`);
    usedDecisionNodes.add(id);
    if (!d.reason || !String(d.reason).trim()) throw new Error(`decision ${dId}: reason is required`);
    const choices = (node.branches || []).map((b) => b.if);
    if (!choices.includes(d.choice)) {
      throw new Error(`decision ${dId}: choice "${d.choice}" is not one of ${JSON.stringify(choices)}`);
    }
    node.decided = dId;
    for (const br of node.branches || []) {
      if (br.go === 'end') throw new Error(`decision ${dId}: branch target must be a node, not end`);
      if (!nodes[br.go]) throw new Error(`decision ${dId}: branch target ${br.go} does not exist`);
      if (br.if === d.choice) continue;
      // required + skip is allowed: skip wins (task-format.md §3.5 rule 8).
      nodes[br.go].skip = dId;
    }
    const live = liveBranches(nodes, node);
    if (live.length !== 1) throw new Error(`decision ${dId}: ${live.length} live branches after applying the decision (need exactly 1)`);
  }
  // Reverse direction: every decisions-file entry must target a real decision node, once.
  for (const [dId, d] of Object.entries(decisions)) {
    if (!d || !d.node) throw new Error(`decision ${dId}: node is required`);
    if (!nodes[d.node]) throw new Error(`decision ${dId}: node ${d.node} does not exist`);
    if (nodes[d.node].type !== 'decision') throw new Error(`decision ${dId}: node ${d.node} is not a decision node`);
    if (Object.values(decisions).filter((x) => x && x.node === d.node).length > 1) {
      throw new Error(`decision node ${d.node} has more than one entry in decisions file`);
    }
  }

  // Counters: retry max comes from the skeleton; loop iter length from the `over` list.
  for (const [id, node] of Object.entries(nodes)) {
    if (node.retry !== undefined && typeof node.retry !== 'object') {
      const max = Number(node.retry);
      if (!Number.isInteger(max) || max < 1) throw new Error(`step ${id}: retry must be a positive integer`);
      node.retry = `0/${max}`;
    }
    if (node.type === 'loop') {
      const over = node.over;
      if (!Array.isArray(over)) throw new Error(`loop ${id}: over must resolve to a list`);
      node.iter = `0/${over.length}`;
    }
  }

  // Structural coverage: entry exists; every node ↔ checkbox; indent matches depth.
  // (Required nodes cannot be "missing" here because instantiation never drops nodes;
  //  the contract documents this honestly instead of pretending it is a real check.)
  if (!nodes[sk.fm.steps.entry]) throw new Error(`coverage: entry node ${sk.fm.steps.entry} does not exist`);
  const boxes = checkboxFromBody(sk.body);
  const boxIds = boxes.map((line) => /^(\s*)- \[ \] (S[0-9A-Za-z_.]*)/.exec(line)).filter(Boolean);
  const boxIdList = boxIds.map((m) => m[2]);
  for (const id of Object.keys(nodes)) {
    if (!boxIdList.includes(id)) throw new Error(`coverage: node ${id} has no checkbox in the skeleton body`);
  }
  for (const m of boxIds) {
    const indent = m[1];
    const id = m[2];
    if (!nodes[id]) throw new Error(`coverage: checkbox ${id} has no node in the skeleton steps`);
    const depth = id.split('.').length;
    if (indent.length !== (depth - 1) * 2) {
      throw new Error(`coverage: checkbox ${id} indent ${indent.length} should be ${(depth - 1) * 2}`);
    }
  }

  const instanceSteps = { source: `${sk.fm.workflow}@${pinned}`, entry: sk.fm.steps.entry, current: sk.fm.steps.entry, ...nodes };
  const yaml = renderSteps(instanceSteps);
  return { yaml, boxes, hash: currentHash, workflow: sk.fm.workflow };
}

/* ------------------------------ check card ---------------------------- */

const REQUIRED_CARD_KEYS = ['id', 'title', 'status', 'created', 'updated'];
const BUDGET_KEYS = new Set(['retries', 'tool_calls', 'dispatches']);
// v4 compatibility only; v5 removes this read-only legacy counter.
const DEPRECATED_BUDGET_KEYS = new Set(['wall_clock_min']);
const STATUSES = new Set(['active', 'paused', 'blocked', 'done', 'cancelled']);
/** 步骤清单的文案前缀（契约 §4.3）：以 `skill:<名字> ` 开头的步骤是从那个 skill 的正文里提取出来的。
 *  前缀与 from 是否一致（checkCard）、执行史里有没有它的收据（missingReceipts）都按这一个正则认，口径不分叉。 */
const SKILL_TEXT_PREFIX = /^skill:([a-z0-9][a-z0-9-]*)\s+/;

/** Routing/state diagnostics for a steps block — SINGLE SOURCE shared with advance().
 *  Exported so tests can differential-test it against advance() (对拍). */
export function diagnoseSteps(steps, status, checkedSet = new Set()) {
  const issues = [];
  const nodes = {};
  for (const [k, v] of Object.entries(steps)) {
    if (['source', 'entry', 'current'].includes(k)) continue;
    if (v !== null && typeof v !== 'object') {
      issues.push(`step ${k}: must be a map`);
      nodes[k] = {};
      continue;
    }
    nodes[k] = v || {};
  }
  const ids = Object.keys(nodes);
  if (!ids.length) issues.push('steps block has no nodes');
  if (steps.source && !steps.entry) issues.push('steps.entry missing (required for instantiated cards)');
  if (!steps.current) issues.push('steps.current missing');
  const currentIsEnd = steps.current === 'end';
  if (steps.current && !currentIsEnd && !nodes[steps.current]) issues.push(`current points to unknown node: ${steps.current}`);
  if (steps.entry && !nodes[steps.entry]) issues.push(`entry points to unknown node: ${steps.entry}`);

  const NODE_KEYS = new Set(['from', 'required', 'decided', 'skip', 'waive', 'block', 'next', 'type', 'branches', 'over', 'body', 'exit', 'iter', 'retry', 'pass', 'exhausted']);
  const loopBodyLast = new Set();
  for (const node of Object.values(nodes)) {
    if (node.type === 'loop' && Array.isArray(node.body) && node.body.length) {
      loopBodyLast.add(node.body[node.body.length - 1]);
    }
  }
  const targetExists = (t) => t === 'end' || Boolean(nodes[t]);

  for (const id of ids) {
    const node = nodes[id];
    const depth = id.split('.').length;
    if (depth > 5) issues.push(`node ${id}: more than 5 levels`);
    if (depth > 1) {
      const parent = id.split('.').slice(0, -1).join('.');
      if (!nodes[parent]) issues.push(`node ${id}: parent ${parent} missing`);
    }
    for (const k of Object.keys(node)) if (!NODE_KEYS.has(k)) issues.push(`node ${id}: unknown key "${k}"`);
    if (node.from !== undefined && !/^(task|[a-z0-9][a-z0-9-]*)$/.test(String(node.from))) {
      issues.push(`node ${id}: from must be <workflow-name> or task`);
    }
    if (node.type === 'decision') {
      if (!Array.isArray(node.branches) || node.branches.length < 2) issues.push(`node ${id}: decision requires >=2 branches`);
      for (const br of node.branches || []) {
        if (br.if === undefined || br.if === '') issues.push(`node ${id}: branch missing if`);
        if (br.go === 'end') issues.push(`node ${id}: branch target must be a node, not end`);
        else if (!nodes[br.go]) issues.push(`node ${id}: branch target ${br.go} does not exist`);
      }
      const live = liveBranches(nodes, node);
      if (node.branches && live.length !== 1) issues.push(`node ${id}: decision must have exactly 1 live branch (got ${live.length})`);
      if (!node.decided) issues.push(`node ${id}: decision requires decided pointer`);
    } else if (node.type === 'loop') {
      if (!Array.isArray(node.body) || !node.body.length) issues.push(`node ${id}: loop requires non-empty body`);
      for (const b of node.body || []) if (!nodes[b]) issues.push(`node ${id}: body node ${b} missing`);
      if (node.over === undefined) issues.push(`node ${id}: loop requires over`);
      if (!targetExists(node.exit)) issues.push(`node ${id}: loop requires exit target`);
    } else if (node.type !== undefined) {
      issues.push(`node ${id}: unknown type "${node.type}"`);
    }
    if (node.next !== undefined) {
      if (!targetExists(node.next)) issues.push(`node ${id}: next target ${node.next} does not exist`);
    } else if (!node.type && !loopBodyLast.has(id) && !node.pass) {
      const kind = isSkipped(node) ? 'skip/waive node' : 'normal node';
      issues.push(`node ${id}: missing next (${kind} requires next; only last loop-body node may omit)`);
    }
    for (const outKey of ['pass', 'exhausted']) {
      if (node[outKey] !== undefined && !targetExists(node[outKey])) issues.push(`node ${id}: ${outKey} target ${node[outKey]} does not exist`);
    }
    if (node.branches !== undefined && node.type !== 'decision') issues.push(`node ${id}: branches only allowed on decision nodes`);
    if (node.skip !== undefined && !/^D[0-9]+$/.test(String(node.skip))) issues.push(`node ${id}: skip must be a decision pointer D#`);
    if (node.waive !== undefined && !/^D[0-9]+$/.test(String(node.waive))) issues.push(`node ${id}: waive must be a decision pointer D#`);
    if (node.retry !== undefined && !/^\d+\/\d+$/.test(String(node.retry))) issues.push(`node ${id}: retry must be <used>/<max>`);
    if (node.iter !== undefined && !/^\d+\/\d+$/.test(String(node.iter))) issues.push(`node ${id}: iter must be <used>/<max>`);
  }

  if (steps.current && !currentIsEnd && nodes[steps.current] && isSkipped(nodes[steps.current])) {
    issues.push(`current points to a skip/waive node: ${steps.current}`);
  }

  for (const id of ids) {
    if (!checkedSet.has(id)) continue;
    // 直接子节点即可递归保证「父勾 ⇒ 所有后代已勾」；避免多层重复报同一问题。
    const children = ids.filter((c) => c.split('.').slice(0, -1).join('.') === id);
    for (const c of children) {
      if (!checkedSet.has(c) && !isSkipped(nodes[c])) issues.push(`node ${id} is checked but child ${c} is not`);
    }
  }

  const unfinished = ids.filter((id) => !checkedSet.has(id) && !isSkipped(nodes[id]));
  if (currentIsEnd && !['done', 'cancelled'].includes(status) && unfinished.length) {
    issues.push(`current=end but steps unfinished: ${unfinished.join(', ')}`);
  }
  return { issues, nodes, ids };
}

const FLOW_KINDS = new Set(['defined', 'skill', 'ad-hoc']);

function checkFlowYaml(path, steps, warnings, issues) {
  const flowPath = join(dirname(path), 'flow.yaml');
  if (!existsSync(flowPath)) return false;
  let flow;
  try {
    flow = parseYaml(readFileSync(flowPath, 'utf8'));
  } catch (e) {
    issues.push(`flow.yaml parse error: ${e.message}`);
    return false;
  }
  if (!flow || typeof flow !== 'object' || Array.isArray(flow)) {
    issues.push('flow.yaml must be a map');
    return false;
  }
  for (const key of ['workflow', 'kind', 'ref']) {
    if (typeof flow[key] !== 'string' || !flow[key].trim()) issues.push(`flow.yaml missing ${key}`);
  }
  if (typeof flow.kind === 'string' && !FLOW_KINDS.has(flow.kind)) {
    issues.push(`flow.yaml invalid kind: ${flow.kind} (defined | skill | ad-hoc)`);
  }
  const current = flow.current_stage;
  if (current !== undefined && current !== null && String(current).trim()) {
    const value = String(current).trim();
    if (/^S[0-9A-Za-z_.]*$/.test(value)) {
      if (!steps[value]) issues.push(`flow.yaml current_stage ${value} is not a step in steps`);
    } else {
      warnings.push(`flow.yaml current_stage "${value}" is a legacy label (not a step id); migrate to a step id when convenient`);
    }
  }
  return true;
}

function checkStageEvidence(path, nodes, boxes, body, warnings, issues, strict) {
  const checked = boxes.filter((b) => b.checked);
  if (!checked.length) return;
  const sections = sectionMap(body);
  const evidenceText = [sections.get('验证记录'), sections.get('执行史')].filter(Boolean).join('\n');
  const lines = evidenceText.split(/\r?\n/);
  const markers = /产物|文件|命令|exit|用户|验证人|证据|回执|evidence/i;
  const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mentions = (line, id) => new RegExp(`(?:^|[^0-9A-Za-z_.])${escape(id)}(?:[^0-9A-Za-z_.]|$)`).test(line);
  for (const box of checked) {
    const node = nodes[box.id];
    if (!node) continue;
    const from = node.from === undefined || node.from === null ? '' : String(node.from);
    if (!from || from === 'task') continue;
    const relevant = lines.filter((line) => {
      if (!line.trim() || /<[^>]+>/.test(line)) return false;
      return mentions(line, box.id) && markers.test(line);
    });
    if (!relevant.length) {
      const msg = `阶段步骤 ${box.id}（from: ${from}）已勾选，但「验证记录」/「执行史」没有可核对证据（产物/命令/exit/用户点头）`;
      if (strict) issues.push(msg);
      else warnings.push(msg);
      continue;
    }
    for (const line of relevant) {
      // 「产物：」「文件：」只有落在一个字段的开头才算：行首（可带 `- [..]` 标记），或竖线、分号、逗号之后。
      // 写在括号等说明里的（例如 `exit=0（含「打开文件：某个断言名」一组）`）不是在声称产物，不当成路径去核对。
      // 判断错了的症状：写在别处的真产物不被核对（漏报）——存量证据行已用新旧两版逐条对比，取到的产物完全一致。
      const m = /(?:^-\s*(?:\[[^\]]*\]\s*)?|[|;；,，]\s*)(?:产物|文件)\s*[:：]\s*([^\s|，,；;（）、]+)/.exec(line);
      if (!m) continue;
      const artifact = m[1].trim();
      if (!artifact || artifact.startsWith('<') || /^https?:/i.test(artifact) || /[*?]/.test(artifact)) continue;
      const candidates = [
        resolve(dirname(path), artifact),
        resolve(projectRootForCard(path), artifact),
      ];
      if (candidates.some((p) => existsSync(p))) continue;
      const msg = `阶段步骤 ${box.id} 的证据产物不存在：${artifact}（按卡目录/项目根解析）`;
      if (strict) issues.push(msg);
      else warnings.push(msg);
    }
  }
}

function checkCard(path, options = {}) {
  const strict = Boolean(options && options.strict);
  const warnings = [];
  let front;
  let body;
  try {
    const parts = splitFrontMatter(readFileSync(path, 'utf8'));
    front = parts.front;
    body = parts.body;
  } catch (e) {
    return { legacy: false, issues: [`front-matter error: ${e.message}`], warnings };
  }
  let fm;
  try {
    fm = parseYaml(front);
  } catch (e) {
    return { legacy: false, issues: [`yaml parse error: ${e.message}`], warnings };
  }
  const issues = [];
  for (const k of REQUIRED_CARD_KEYS) if (fm[k] === undefined || fm[k] === null) issues.push(`missing key: ${k}`);
  if (fm.status && !STATUSES.has(fm.status)) issues.push(`invalid status: ${fm.status}`);
  if (fm.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.id)) issues.push(`invalid id: ${fm.id}`);
  if (fm.id && fm.id !== basename(dirname(path))) issues.push(`id (${fm.id}) must equal directory name (${basename(dirname(path))})`);
  if (fm.title !== undefined && (typeof fm.title !== 'string' || !fm.title.trim())) issues.push('title must be a non-empty string');
  for (const k of ['created', 'updated']) {
    if (fm[k] !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(fm[k]))) issues.push(`${k} must be YYYY-MM-DD`);
  }
  if (fm.created && fm.updated && String(fm.updated) < String(fm.created)) issues.push('updated must not be earlier than created');
  if (fm.status === 'blocked' && !(fm['blocked-by']?.length || fm['blocked-reason'])) {
    issues.push('status=blocked requires blocked-by or blocked-reason');
  }
  if (fm.budget !== undefined && fm.budget !== null) {
    if (!fm.budget || typeof fm.budget !== 'object' || Array.isArray(fm.budget)) {
      issues.push('budget must be a map');
    } else {
      for (const key of Object.keys(fm.budget)) {
        if (DEPRECATED_BUDGET_KEYS.has(key)) {
          warnings.push(`budget.${key} is deprecated since v4; read-only compatibility through v4, removed in v5`);
        } else if (!BUDGET_KEYS.has(key)) {
          issues.push(`budget has unknown counter: ${key}`);
        }
        const counter = fm.budget[key];
        if (!counter || typeof counter !== 'object' || Array.isArray(counter)) {
          issues.push(`budget.${key} must be a map with used and limit`);
          continue;
        }
        for (const field of ['used', 'limit']) {
          if (!Number.isInteger(counter[field]) || counter[field] < 0) {
            issues.push(`budget.${key}.${field} must be a non-negative integer`);
          }
        }
        if (Number.isInteger(counter.used) && Number.isInteger(counter.limit) && counter.used > counter.limit) {
          issues.push(`budget.${key}.used exceeds limit`);
        }
      }
    }
  }

  checkDocsAgainst(fm, path, warnings);

  const steps = fm.steps;
  if (!steps) return { legacy: true, issues, warnings };
  checkFlowYaml(path, steps, warnings, issues);
  // New-card rules (legacy cards above are exempt).
  for (const forbidden of ['type', 'workflow']) {
    if (fm[forbidden] !== undefined) issues.push(`${forbidden} must not be written on new cards (legacy-only field)`);
  }
  if (steps.source !== undefined && steps.source !== null) {
    if (!/^[a-z0-9-]+@[0-9a-f]{12,64}$/.test(String(steps.source))) {
      issues.push(`steps.source must look like <workflow>@<hash12+>: ${steps.source}`);
    }
  }

  /* --- checkbox ↔ node coverage (checkbox may be indented; indent must match id depth) --- */
  const boxes = [];
  for (const line of body.split(/\r?\n/)) {
    const m = /^(\s*)-\s*\[([ xX])\]\s+(S[0-9A-Za-z_.]*)\s+(.*)$/.exec(line);
    if (m) boxes.push({ id: m[3], checked: m[2].toLowerCase() === 'x', indent: m[1].length, text: m[4].trim() });
  }
  const checkedSet = new Set(boxes.filter((b) => b.checked).map((b) => b.id));

  /* --- routing/state diagnostics: single source shared with advance() --- */
  const d = diagnoseSteps(steps, fm.status, checkedSet);
  issues.push(...d.issues);
  const { nodes, ids } = d;

  /* --- checkbox ↔ node coverage --- */
  const boxIds = new Set(boxes.map((b) => b.id));
  for (const id of ids) if (!boxIds.has(id)) issues.push(`checkbox missing for node: ${id}`);
  const dupIds = new Set();
  for (const b of boxes) {
    if (!nodes[b.id]) issues.push(`checkbox without node: ${b.id}`);
    const depth = b.id.split('.').length;
    const expectIndent = (depth - 1) * 2;
    if (b.indent !== expectIndent) issues.push(`checkbox ${b.id}: indent ${b.indent} should be ${expectIndent} (must match id depth)`);
    if (boxes.filter((x) => x.id === b.id).length > 1) dupIds.add(b.id);
  }
  for (const id of dupIds) issues.push(`duplicate checkbox: ${id}`);

  for (const b of boxes) {
    const node = nodes[b.id];
    if (!node) continue;
    const skillPrefix = SKILL_TEXT_PREFIX.exec(b.text ?? '');
    if (skillPrefix) {
      const from = node.from === undefined || node.from === null ? '' : String(node.from);
      if (from !== skillPrefix[1]) {
        issues.push(`checkbox ${b.id}: skill prefix "${skillPrefix[1]}" does not match from "${from}"`);
      }
    }
    if (isSkipped(node) && b.checked) issues.push(`node ${b.id} is skip/waive but checkbox is checked`);
    if (!['done', 'cancelled'].includes(fm.status) && b.id === steps.current && b.checked) {
      issues.push(`current node ${b.id} is already checked`);
    }
  }
  // v4.3：不再以卡旁有没有 flow.yaml 为前提；卡里有「按某 skill 做」的已勾步骤就查（gate-rules.md §2b）。
  checkStageEvidence(path, nodes, boxes, body, warnings, issues, strict);

  const exhausted = fm.budget && Object.entries(fm.budget)
    .filter(([, counter]) => counter && typeof counter === 'object' && !Array.isArray(counter) &&
      Number.isInteger(counter.used) && Number.isInteger(counter.limit) && counter.used >= counter.limit)
    .map(([key]) => key);
  if (exhausted?.length && !['done', 'cancelled'].includes(fm.status)) {
    issues.push(`budget_exhausted: ${exhausted.join(', ')}; pause and report before continuing`);
  }
  const unreachable = unreachableBeforeCurrent(steps, nodes, checkedSet);
  if (unreachable.length && !['done', 'cancelled'].includes(fm.status)) {
    warnings.push(`当前步骤 ${steps.current} 之前的路线上有没勾也没跳过的步骤：${unreachable.join(', ')}。路线不经过它们，到收尾才报未完成；把当前步骤移过去，或给它们标跳过`);
  }
  checkSkillEval(path, steps, nodes, ids, boxes, body, warnings);
  checkStepHistoryConsistency(fm, body, warnings);

  return { legacy: false, issues, warnings, ids, boxes };
}

/** 状态与执行史的一致性（只告警）：blocked 却已开工、完成记录与 current 对不上。 */
function checkStepHistoryConsistency(fm, body, warnings) {
  if (['done', 'cancelled'].includes(fm.status)) return;
  const section = sectionMap(body).get('执行史') ?? '';
  const lines = section.split(/\r?\n/).filter((l) => /^\s*-\s+/.test(l));
  if (!lines.length) return;
  const last = lines[lines.length - 1];
  if (fm.status === 'blocked' && /(步骤 \S+ 完成|开始步骤)/.test(last) && !/状态 \S+→blocked/.test(last)) {
    warnings.push('status=blocked 但最后一条执行史是执行动作：可能已开工却没转 active（SKILL.md 开工门；先 --status active 再继续）');
  }
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const m = /步骤 (S[\w.]+) 完成/.exec(lines[i]);
    if (!m) continue;
    const node = fm.steps?.[m[1]];
    if (!node) break;
    const expect = node.next;
    const cur = fm.steps?.current;
    if (expect && cur !== expect && cur !== 'end') {
      warnings.push(`执行史最后一条完成记录是 ${m[1]}，但 current 是 ${cur}（应为 ${expect}）：可能只写了一半`);
    }
    break;
  }
}

/* ------------------ 步骤归属评估记录与步骤指纹（契约 §4.7） ------------------ */
// 这里只做机械部分：认记录、算指纹、核对 from 的合法范围、落盘前校验。
// skill 是否适用由评估和用户判断，脚本不判断（契约 §11 第 8 条）。流程见 gate-rules.md §1c。

const EVAL_SKIP_BY_USER = '跳过（用户决定）';
const EVAL_RESULTS = new Set(['已确认', '已否决', EVAL_SKIP_BY_USER, '跳过（本卡不再评估）', '无 skill 可评']);
const EVAL_SKIP_RESULTS = new Set([EVAL_SKIP_BY_USER, '跳过（本卡不再评估）']);
const EVAL_NO_SKILL_RESULT = '无 skill 可评';
const STEP_TOP_KEYS = new Set(['entry', 'current', 'source']);
// 指纹不取的节点键：这些在运行时会合法地变（跳过、放弃、决策指针、阻塞原因、重试与循环计数）。
const FINGERPRINT_SKIP_KEYS = new Set(['skip', 'waive', 'decided', 'block', 'retry', 'iter']);

function checkboxTexts(boxes) {
  const texts = new Map();
  for (const b of boxes || []) if (!texts.has(b.id)) texts.set(b.id, String(b.text ?? '').trim());
  return texts;
}

/** 一个节点进指纹的部分：不取的键以外的全部键，按字母序，加上勾选框整行文案。 */
function nodeSignature(node, text) {
  const n = node && typeof node === 'object' ? node : {};
  const keys = Object.keys(n).filter((k) => !FINGERPRINT_SKIP_KEYS.has(k)).sort();
  return `${keys.map((k) => `${k}=${JSON.stringify(n[k] ?? null)}`).join(',')}|${String(text ?? '').trim()}`;
}

const ROUTE_KEYS = ['next', 'pass', 'exhausted', 'exit'];

/** 一个节点沿路由指向哪些节点：next/pass/exhausted/exit，决策节点的 branches[].go，循环节点的 body[]。 */
function routeTargets(node) {
  const outs = [];
  for (const rk of ROUTE_KEYS) if (typeof node[rk] === 'string') outs.push(node[rk]);
  if (Array.isArray(node.branches)) for (const b of node.branches) if (b && typeof b.go === 'string') outs.push(b.go);
  if (Array.isArray(node.body)) for (const x of node.body) if (typeof x === 'string') outs.push(x);
  return outs;
}

/** 一个节点的前驱和后继（只算两边都存在的节点，新增的不算）。用来认「先后顺序」有没有变。 */
function neighbors(allSteps, id, known) {
  const preds = new Set();
  const succs = new Set();
  if (allSteps.entry === id) preds.add('<entry>');
  for (const [k, n] of Object.entries(allSteps)) {
    if (STEP_TOP_KEYS.has(k) || !n || typeof n !== 'object') continue;
    for (const o of routeTargets(n)) {
      if (o === id && known.has(k)) preds.add(k);
      if (k === id && known.has(o)) succs.add(o);
    }
  }
  return `${[...preds].sort().join(',')}→${[...succs].sort().join(',')}`;
}

/**
 * 从 start 沿路由走得到的所有节点（不含 start 自己；走到过的不再走，防环）。
 * 这是结构上的可达：决策的全部分支、循环体和出口都算，不看当前哪条分支是活的。
 */
function reachableFrom(allSteps, start) {
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const node = allSteps[stack.pop()];
    if (!node || typeof node !== 'object') continue;
    for (const o of routeTargets(node)) {
      if (seen.has(o) || !allSteps[o] || typeof allSteps[o] !== 'object' || STEP_TOP_KEYS.has(o)) continue;
      seen.add(o);
      stack.push(o);
    }
  }
  seen.delete(start);
  return seen;
}

/** 落盘前校验用来认「这一步改动过没有」：路由键和不取的键以外的全部键、前驱后继、勾选框整行文案。 */
function stepSignature(node, text, allSteps, id, known) {
  const n = node && typeof node === 'object' ? node : {};
  const keys = Object.keys(n).filter((k) => !FINGERPRINT_SKIP_KEYS.has(k) && !ROUTE_KEYS.includes(k)).sort();
  return `${keys.map((k) => `${k}=${JSON.stringify(n[k] ?? null)}`).join(',')}|${neighbors(allSteps, id, known)}|${String(text ?? '').trim()}`;
}

/** 步骤指纹（契约 §4.7 第 2 条）：编号和层级、from、先后顺序、勾选框整行文案。返回 12 位十六进制。 */
export function stepsFingerprint(steps, boxes) {
  const s = steps && typeof steps === 'object' ? steps : {};
  const texts = checkboxTexts(boxes);
  const parts = [`entry=${String(s.entry ?? '')}`, `source=${String(s.source ?? '')}`];
  for (const id of Object.keys(s).filter((k) => !STEP_TOP_KEYS.has(k)).sort()) {
    parts.push(`${id}(${nodeSignature(s[id], texts.get(id))})`);
  }
  return createHash('sha256').update(parts.join('\n'), 'utf8').digest('hex').slice(0, 12);
}

/** 一张卡当前的步骤指纹（契约 §4.7 第 2 条）。没有 steps 块的旧格式卡返回 null。 */
export function fingerprintOf(cardPath) {
  const r = checkCard(cardPath);
  if (r.legacy) return null;
  return stepsFingerprint(parseYaml(splitFrontMatter(readFileSync(cardPath, 'utf8')).front).steps, r.boxes);
}

/** 动作段的合法写法：恰好「skill 评估」，中间空白随意。 */
const EVAL_ACTION_EXACT = /^skill\s*评估$/;

/**
 * 执行史里的「skill 评估」行：只认执行史节、动作段、结果段（契约 §4.7 第 1 条）。
 * 动作段要以「skill 评估」开头才算评估行；合法还要动作段恰好是它、结果段是五种之一。
 * 以它开头的其他写法（如「skill 评估（自评）」）算评估行但不合法——按"评估未完成"处理，不能冒充评过。
 * 不再认「步骤归属评估」这个说法：动作段宽一截，结果段却按五种判，一行自评就能冒充评估记录。
 */
export function parseSkillEvals(body) {
  const rows = [];
  for (const raw of String(sectionMap(body).get('执行史') ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith('-')) continue;
    const cells = line.slice(1).split('|').map((c) => c.trim());
    if (cells.length < 5) continue;
    const [time, action, result, artifact, evidence] = cells;
    if (!/^skill\s*评估/.test(action)) continue;
    const fp = /steps=([0-9a-f]+)/i.exec(evidence);
    rows.push({ time, action, result, artifact, fingerprint: fp ? fp[1].toLowerCase() : null, legal: EVAL_ACTION_EXACT.test(action) && EVAL_RESULTS.has(result) });
  }
  return rows;
}

/** 评估行不合法的原因（给告警和恢复摘要用）：动作段不是恰好「skill 评估」、结果段不是五种之一，或两者都有。 */
function illegalWhy(row) {
  const why = [];
  if (!EVAL_ACTION_EXACT.test(row.action)) why.push('动作段不是恰好「skill 评估」');
  if (!EVAL_RESULTS.has(row.result)) why.push(`结果段不是五种之一（写的是「${row.result || '空'}」）`);
  return why.join('，');
}

function skillEvalState(body) {
  const rows = parseSkillEvals(body);
  const legal = rows.filter((r) => r.legal);
  const lastRow = rows[rows.length - 1];
  const incomplete = Boolean(rows.length && !lastRow.legal);
  return {
    rows,
    last: legal.length ? legal[legal.length - 1] : null,
    incomplete,
    incompleteWhy: incomplete ? illegalWhy(lastRow) : null,
  };
}

/** 结论表（templates/skill-eval.md）「清单」一节的 skill 名；读不出返回 null。 */
export function readEvalRoster(evalPath) {
  let text;
  try {
    text = readFileSync(evalPath, 'utf8');
  } catch {
    return null;
  }
  const names = new Set();
  let inRoster = false;
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    if (/^##\s/.test(raw)) {
      inRoster = /清单/.test(raw);
      continue;
    }
    if (!inRoster) continue;
    // skill 名两端的反引号（Markdown 行内代码）不算名字的一部分：结论表里很常见，照写不该被当成"读不出"。
    const m = /^\|\s*`?([a-z0-9][a-z0-9-]*)`?\s*\|/.exec(raw);
    if (m && m[1] !== 'skill') names.add(m[1]);
  }
  return names.size ? names : null;
}

/** 「skill 评估」行产物段写的结论表位置：按卡目录、项目根两处解析。占位符或空值不算。 */
function resolveEvalFile(cardPath, artifact) {
  const a = String(artifact ?? '').trim();
  if (!a || /^[<（(—-]/.test(a)) return null;
  const candidates = [resolve(dirname(resolve(cardPath)), a), resolve(projectRootForCard(cardPath), a)];
  return candidates.find((p) => existsSync(p) && statSync(p).isFile()) ?? null;
}

/** 记录的指纹与当前指纹一致。指纹固定 12 位十六进制，两边都要是完整的 12 位，不接受前缀（同骨架钉版的规矩）。 */
function fingerprintMatches(recorded, current) {
  return /^[0-9a-f]{12}$/.test(recorded ?? '') && recorded === current;
}

const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 缺收据的告警（check 用；落盘前校验也经 checkCard 的告警原样带出）。 */
const receiptReminder = (skill) =>
  `步骤清单里有从 ${skill} 提取的步骤（文案带 skill:${skill} 前缀），执行史里找不到它的收据（展开 … → ${skill} 或 实例化 ${skill}@…）：补一行收据（workflows.md §3、§3.1）`;

/** 缺收据的提示（落盘前校验用）。与上面的告警互补而不重复：告警说"找不到"，这里说"落盘时怎么补、不补会怎样"。 */
const receiptNote = (skill) =>
  `步骤清单里有从 ${skill} 提取的步骤（文案带 skill:${skill} 前缀）：落盘时在执行史补一行收据（展开 <节点> → ${skill}（<n> 步），或 实例化 ${skill}@…；workflows.md §3、§3.1），否则落盘后 check 会告警`;

/**
 * 清单里有从某 skill 提取的步骤（文案带 skill:<名字> 前缀）、执行史里却找不到它收据的 skill 名。
 * 收据认两种写法（gate-rules.md §1c 第 3 步）：`展开 <节点> → <skill>（<n> 步）`；`实例化 <workflow>@<hash 或 prose>`。
 * 只看执行史节。骨架实例化的步骤文案不带 skill: 前缀，不在其内。
 */
export function missingReceipts(steps, boxes, body) {
  const s = steps && typeof steps === 'object' ? steps : {};
  const nodeIds = new Set(Object.keys(s).filter((k) => !STEP_TOP_KEYS.has(k)));
  const history = String(sectionMap(body).get('执行史') ?? '');
  const missing = new Set();
  for (const b of boxes || []) {
    if (!nodeIds.has(b.id)) continue;
    const m = SKILL_TEXT_PREFIX.exec(String(b.text ?? '').trim());
    if (!m || missing.has(m[1])) continue;
    const name = escapeRegExp(m[1]);
    // 名字后面不能再接 skill 名的字符：dev-feature 的收据不能拿 dev-feature-extra 来充数。
    const hasReceipt = new RegExp(`展开\\s+\\S+?\\s*→\\s*${name}(?![a-z0-9-])`).test(history)
      || new RegExp(`实例化\\s+${name}@[0-9A-Za-z]`).test(history);
    if (!hasReceipt) missing.add(m[1]);
  }
  return [...missing].sort();
}

/** 本卡来源里的工作流名：steps.source 形如 <workflow>@<hash> 或 <workflow>@prose；没有来源返回 null。 */
const sourceWorkflow = (steps) => (/^([a-z0-9][a-z0-9-]*)@/.exec(typeof steps?.source === 'string' ? steps.source : '') || [])[1] ?? null;

/** from 的合法范围：task、结论表清单里的 skill 名、本卡来源里的工作流名，加上用户点名的。 */
function fromDomain(steps, roster, extra) {
  const allowed = new Set(['task']);
  const wf = sourceWorkflow(steps);
  if (wf) allowed.add(wf);
  for (const n of roster ?? []) allowed.add(n);
  for (const n of extra ?? []) if (n) allowed.add(String(n));
  return allowed;
}

/** 落盘后核对（只告警，契约 §4.7 第 4 条）：记录、指纹、from 的合法范围；另提醒缺收据。 */
export function checkSkillEval(path, steps, nodes, ids, boxes, body, warnings) {
  const state = skillEvalState(body);
  if (state.incomplete) {
    warnings.push(`执行史里最新的「skill 评估」行${state.incompleteWhy}：按「评估未完成」处理，不算评过`);
  }
  if (!state.last) {
    // "只提醒、不拦"而不是"旧卡只提醒"：带步骤块的新卡没有记录时出的也是这一条，说"旧卡"不准。
    warnings.push('卡上没有「skill 评估」记录：这张卡没做过步骤归属评估。只提醒、不拦；继续、恢复、加步骤、重开时先问用户要不要补评（recovery.md §1.2）');
    return state;
  }
  // 收据提醒只对评估过的卡做：没有评估记录的存量卡是 v4.3 之前建的，那时还没有收据的规矩（上面已经返回）。
  // 两种跳过的卡同样受提醒——跳过的是"要不要展开"，不是"落盘要不要留收据"。
  for (const skill of missingReceipts(steps, boxes, body)) warnings.push(receiptReminder(skill));
  if (EVAL_SKIP_RESULTS.has(state.last.result)) return state;
  const current = stepsFingerprint(steps, boxes);
  if (!fingerprintMatches(state.last.fingerprint, current)) {
    warnings.push(state.last.fingerprint
      ? `步骤在评估之后被改过（记录的指纹 ${state.last.fingerprint}，当前 ${current}）：改步骤要走 gate-rules.md §1c，重新评估并更新记录`
      : '「skill 评估」行的证据段没有 steps=<指纹>：无法核对步骤在评估之后有没有被改过');
  }
  let roster = new Set();
  if (state.last.result !== EVAL_NO_SKILL_RESULT) {
    const file = resolveEvalFile(path, state.last.artifact);
    if (!file) {
      warnings.push(`「skill 评估」记录指向的结论表找不到（${state.last.artifact || '没写位置'}）：评估记录不完整；再次触发时按全评`);
      return state;
    }
    roster = readEvalRoster(file);
    if (!roster) {
      warnings.push(`结论表 ${file} 的「清单」一节读不出 skill 名：无法核对 from`);
      return state;
    }
  }
  const allowed = fromDomain(steps, roster);
  for (const id of ids) {
    const from = nodes[id]?.from;
    const value = from === undefined || from === null ? '' : String(from).trim();
    if (value && value !== 'task' && !allowed.has(value)) {
      warnings.push(`步骤 ${id} 的 from「${value}」不在评估清单里：skill 名写错，或没评过`);
    }
  }
  return state;
}

/** 当前步骤之前的路线上，没勾也没跳过的步骤（dependency.md §3.2 的位置规则）。当前步骤的上级不算。 */
export function unreachableBeforeCurrent(steps, nodes, checkedSet) {
  const cur = steps?.current;
  if (!cur || cur === 'end' || !nodes[cur]) return [];
  const ancestors = new Set();
  const parts = String(cur).split('.');
  for (let i = parts.length - 1; i > 0; i -= 1) ancestors.add(parts.slice(0, i).join('.'));
  const isSkipped = (n) => Boolean(n && (n.skip !== undefined || n.waive !== undefined));
  const seen = new Set();
  const blocked = [];
  let id = steps.entry;
  while (id && id !== 'end' && nodes[id] && !seen.has(id)) {
    seen.add(id);
    if (id === cur) return blocked;
    const node = nodes[id];
    if (node.type === 'decision' || node.type === 'loop') return blocked;
    if (!checkedSet.has(id) && !isSkipped(node) && !ancestors.has(id)) blocked.push(id);
    id = node.next;
  }
  return blocked;
}

/** from 的归一写法：没写或为空视同 task（契约里 from 一行：没写的按 task 看）。 */
const fromOf = (node) => {
  const v = node && typeof node === 'object' ? node.from : undefined;
  const s = v === undefined || v === null ? '' : String(v).trim();
  return s || 'task';
};

/**
 * 已勾的步骤不得改动（dependency.md §3.4）。对现有卡里已勾的每一步 X，草稿要同时满足：
 *   ① 还在；② from 没变；③ 原有步骤之间的先后关系不变；④ X 后面的原有步骤都还能从 X 走到。
 * "原有步骤"指现有卡里就有的节点，新加的节点不算。所以在已勾的步骤后面插新步骤、返工时挂在它下面的新子步骤、
 * 标了跳过的新阶段步骤，都不算调顺序。
 * ③ 比的是"每个原有步骤 Y 原来走不走得到 X、现在还走不走得到"，不是直接前驱是谁（复审 N-01、N-02）：
 *   比直接前驱的话，返工 S1（反勾、下挂 S1.1）会让后面已勾的 S2 的前驱从 S1 变成 S1.1，被误判成调了顺序。
 * 草稿里把 X 反勾（返工）不算违规：这里只认"现有卡里已勾"，不看草稿的勾选状态。
 */
function checkedStepProblems(baseSteps, baseBoxes, steps, draftIds) {
  const problems = [];
  const inDraft = new Set(draftIds);
  const baseNodes = Object.keys(baseSteps).filter((k) => !STEP_TOP_KEYS.has(k) && baseSteps[k] && typeof baseSteps[k] === 'object');
  const inBase = new Set(baseNodes);
  // 两张可达表，各算一次，不在循环里重复算：现有卡里每个原有步骤走得到哪些节点；
  // 草稿里还活着的原有步骤各走得到哪些节点（被删的不在表里，查的时候按"走不到"算）。
  const wasReach = new Map(baseNodes.map((y) => [y, reachableFrom(baseSteps, y)]));
  const nowReach = new Map(baseNodes.filter((y) => inDraft.has(y)).map((y) => [y, reachableFrom(steps, y)]));
  for (const id of baseBoxes.filter((b) => b.checked).map((b) => b.id)) {
    // 现有卡里"有勾选框却没有节点"是它自己的结构问题，归 check 报告；这里没有"原值"可比，跳过。
    if (!inBase.has(id)) continue;
    if (!inDraft.has(id)) {
      problems.push(`已勾的步骤 ${id} 被删了：已完成的步骤不改编号`);
      continue; // 节点都没了，后面三件没有可比的对象
    }
    if (fromOf(baseSteps[id]) !== fromOf(steps[id])) {
      problems.push(`已勾的步骤 ${id} 的 from 被改了（原 ${fromOf(baseSteps[id])}，现 ${fromOf(steps[id])}）：已完成的步骤不改 from`);
    }
    // ③ 原有步骤之间的先后关系不变：原来走得到 X 的还要走得到，原来走不到的不能排到它前面。
    for (const y of baseNodes) {
      if (y === id) continue;
      const was = wasReach.get(y).has(id);
      const now = nowReach.get(y)?.has(id) === true;
      if (was === now) continue;
      problems.push(`已勾的步骤 ${id} 的前后位置变了（原有步骤 ${y} ${was ? '原来在它前面，现在走不到它了' : '原来不在它前面，现在排到了它前面'}）：已完成的步骤不调顺序`);
    }
    // ④ 取现有卡里从它走得到的全部原有步骤，不只直接后继：只看直接后继的话，把更远的步骤挪成走不到就拦不住。
    //   被删的原有步骤也算"走不到"——否则删掉后续步骤就能绕过这条核对。
    const reach = nowReach.get(id);
    for (const y of wasReach.get(id)) {
      if (!reach.has(y)) problems.push(`已勾的步骤 ${id} 后面的原有步骤 ${y} 走不到了：已完成的步骤不调顺序`);
    }
  }
  return problems;
}

/**
 * 落盘前校验（契约 §4.7 第 3 条）：不过不落盘。
 * base = 磁盘上的现有卡；给了就只查本次新增或改动过的步骤，没给按新卡查（每个节点都要写 from）；
 *        另查现有卡里已勾的步骤没被改动、「跳过（用户决定）」之后加步骤要重评（dependency.md §3.4）。
 * eval = 结论表位置；allowSkills = 用户在审核时点名的 skill。
 * 返回 { ok, problems, notes, warnings }：problems 有一条就不通过；notes、warnings 只提醒，不影响 ok——
 * 前者是"落盘后会被 check 告警"的事（点名的 skill 要补进清单、缺收据），后者是草稿本身的结构告警（如位置告警）。
 * 这两样早先不返回：校验通过时人看不到位置告警，落盘后才冒出来（独立复审 I-18）。
 */
export function preflight(draftPath, options = {}) {
  const problems = [];
  const notes = [];
  const warnings = [];
  const done = () => ({ ok: problems.length === 0, problems, notes, warnings });
  // 点名的 skill 落盘后要进结论表清单，否则 check 一直告警它不在清单里（gate-rules.md §1c 第 4 步）。
  // 只提醒：清单是人写的，脚本不替人改。放在最前面：它说的是"落盘后要处理的事"，与草稿本身过不过无关。
  const extra = typeof options.allowSkills === 'string' ? [options.allowSkills] : options.allowSkills || [];
  const named = [...new Set(extra.filter(Boolean).map(String))];
  if (named.length) notes.push(`用户点名的 skill（${named.join('、')}）要补进结论表「清单」一节，否则落盘后 check 会告警`);
  if (options.base && !existsSync(options.base)) {
    return { ok: false, problems: [`--base 指向的现有卡不存在：${options.base}`], notes, warnings };
  }
  const r = checkCard(draftPath);
  warnings.push(...(r.warnings ?? []));
  for (const i of r.issues) {
    if (!/must equal directory name/.test(i)) problems.push(`结构：${i}`);
  }
  if (r.legacy) {
    problems.push('结构：草稿没有 steps 块（新卡必须有步骤）');
    return done();
  }
  if (problems.length) return done();

  const { front, body } = splitFrontMatter(readFileSync(draftPath, 'utf8'));
  const fm = parseYaml(front);
  const steps = fm.steps;
  const state = skillEvalState(body);
  if (state.incomplete || !state.last) {
    problems.push('没有结果段合法的「skill 评估」行：先按 gate-rules.md §1c 评估、让用户确认并留痕');
    return done();
  }
  const skipped = EVAL_SKIP_RESULTS.has(state.last.result);
  // 缺收据只提醒（gate-rules.md §1c 第 3 步）：没有它步骤照样能做，但落盘后没人记得补。
  for (const skill of missingReceipts(steps, r.boxes, body)) notes.push(receiptNote(skill));

  if (!skipped) {
    const current = stepsFingerprint(steps, r.boxes);
    if (!state.last.fingerprint) problems.push('「skill 评估」行的证据段没有 steps=<指纹>：无法证明这份草稿就是评估过的那份');
    else if (!fingerprintMatches(state.last.fingerprint, current)) {
      problems.push(`步骤指纹对不上（记录 ${state.last.fingerprint}，草稿 ${current}）：草稿在评估之后被改过，重新评估，或改回评估过的版本`);
    }
  }

  let roster = new Set();
  if (!skipped && state.last.result !== EVAL_NO_SKILL_RESULT) {
    const evalPath = options.eval || resolveEvalFile(draftPath, state.last.artifact);
    const file = evalPath && existsSync(evalPath) && statSync(evalPath).isFile() ? evalPath : null;
    if (!file) {
      problems.push(`找不到评估清单（结论表）：${options.eval || state.last.artifact || '「skill 评估」行没写结论表位置'}；草稿阶段用 --eval 指定`);
    } else {
      // 用 --eval 指定了别处的结论表，清单是找到了的（复审 N-03）。checkCard 按评估行产物段在草稿目录里找不到，
      // 报的那条"结论表找不到：评估记录不完整"跟这里的"通过"打架，照着"要处理"去做会白忙——落盘后结论表进了卡目录，它自然消失。
      // 去掉那条告警，换一句提示说清落盘时要把结论表放到哪。
      if (options.eval) {
        const i = warnings.findIndex((w) => w.includes('结论表找不到'));
        if (i >= 0) warnings.splice(i, 1);
        notes.push(state.last.artifact
          ? `落盘时把结论表放到评估行写的位置（${state.last.artifact}）`
          : '落盘时把结论表放进卡目录，并把位置写进评估行的产物段');
      }
      roster = readEvalRoster(file);
      if (!roster) {
        roster = new Set();
        problems.push(`结论表 ${evalPath} 的「清单」一节读不出 skill 名`);
      }
    }
  }
  const allowed = fromDomain(steps, roster, extra);

  let changed = null; // null = 不带 --base：不区分新旧步骤，每个都查
  if (options.base) {
    const base = checkCard(options.base);
    if (base.legacy) {
      problems.push('--base 指向的现有卡没有 steps 块，无法对比');
      return done();
    }
    const baseSteps = parseYaml(splitFrontMatter(readFileSync(options.base, 'utf8')).front).steps || {};
    const baseTexts = checkboxTexts(base.boxes);
    const draftTexts = checkboxTexts(r.boxes);
    const known = new Set(r.ids.filter((id) => baseSteps[id] !== undefined));
    changed = new Set();
    for (const id of r.ids) {
      if (!known.has(id) || stepSignature(baseSteps[id], baseTexts.get(id), baseSteps, id, known) !== stepSignature(steps[id], draftTexts.get(id), steps, id, known)) changed.add(id);
    }
    // 入口变了等于整体调了顺序：每一步都算改动过（from 都要查，也够不上"步骤没动"）
    if (String(baseSteps.entry ?? '') !== String(steps.entry ?? '')) changed = new Set(r.ids);
    problems.push(...checkedStepProblems(baseSteps, base.boxes, steps, r.ids));
    // 说过"这次不评估"不等于以后加步骤也不用评估（recovery.md §1.2 两种跳过的区别）：
    // 「跳过（用户决定）」的卡一旦新增或改动了步骤，就要照常评估并留新的评估行；「跳过（本卡不再评估）」不拦。
    if (state.last.result === EVAL_SKIP_BY_USER && changed.size > 0) {
      problems.push('这张卡上次是「跳过（用户决定）」：加步骤或改步骤要照常评估，先评估并留新的评估行');
    }
  }
  for (const id of r.ids) {
    if (changed && !changed.has(id)) continue;
    const from = steps[id]?.from;
    const value = from === undefined || from === null ? '' : String(from).trim();
    if (!value) problems.push(`步骤 ${id} 没写 from：新步骤都要写明这一步按谁的规范做（任务自有写 task）`);
    else if (!allowed.has(value)) problems.push(`步骤 ${id} 的 from「${value}」不在合法范围：只能是 task、评估清单里的 skill 名，或本卡来源里的工作流名；用户点名的用 --allow-skill 传入`);
  }
  return done();
}

function cmdPreflight(args) {
  const draft = args[0];
  if (!draft) return usage();
  const allowSkills = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--allow-skill' && args[i + 1]) allowSkills.push(args[++i]);
  }
  const r = preflight(draft, { base: argOf(args, '--base'), eval: argOf(args, '--eval'), allowSkills });
  if (r.ok) console.log(`PASS preflight ${draft}`);
  else {
    console.error(`FAIL preflight ${draft}`);
    for (const p of r.problems) console.error(`  - ${p}`);
  }
  // 告警不改判定（草稿的结构告警，例如位置告警）；提示是落盘后要处理的事。FAIL 时也照打：人得一次看全。
  for (const w of r.warnings ?? []) console.log(`  告警：${w}`);
  for (const n of r.notes ?? []) console.log(`  提示：${n}`);
  // 只设退出码、不调 process.exit()：Windows 上 stdout 接管道时是异步写的，exit() 会把还没写完的输出丢掉。
  if (!r.ok) process.exitCode = 1;
}

function cmdFingerprint(args) {
  const file = args[0];
  if (!file) return usage();
  const fp = fingerprintOf(file);
  if (fp === null) {
    console.error('这张卡没有 steps 块，没有步骤指纹');
    process.exitCode = 1; // 同 cmdPreflight：只设退出码，保证上面那句 stderr 写得完
    return;
  }
  console.log(fp);
}

function cmdDrafts(args) {
  const root = args[0] || process.cwd();
  const drafts = listDrafts(root);
  if (!drafts.length) {
    console.log(`没有待确认的开卡草稿（${join(resolveConfig(root).config.tasksDir, '.drafts')} 不存在或为空）`);
    return;
  }
  for (const d of drafts) console.log(`${d.id}：${d.hasCard ? '有草稿 task.md' : '没有 task.md'} → ${d.dir}`);
}

/** 项目里放 skill 的目录：与安装器的项目级目标根一致（宿主内置的 skill 不在这些目录里）。 */
const PROJECT_SKILL_ROOTS = ['.agents/skills', '.dsh/skills', '.claude/skills', '.codex/skills'];

/** 某个 skill 在项目的 skill 目录里找不找得到（只看目录在不在）。名字不像 skill 名的一律算找不到，也不拿去拼路径。 */
export function skillInProject(root, name) {
  const n = String(name ?? '').trim();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(n)) return false;
  return PROJECT_SKILL_ROOTS.some((rel) => {
    try {
      return statSync(join(resolve(root), rel, n)).isDirectory();
    } catch {
      return false;
    }
  });
}

/** 数据根 .drafts/ 下的开卡草稿（契约 §1）：还没落盘、等用户确认的卡。只认子目录，点开头的目录本身不参与任务扫描。 */
export function listDrafts(root) {
  const { config } = resolveConfig(root);
  const dir = join(root, config.tasksDir, '.drafts');
  const entries = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()) : [];
  return entries
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => ({ id: e.name, hasCard: existsSync(join(dir, e.name, 'task.md')), dir: join(dir, e.name) }));
}

function currentStepBlock(fm, body, cardPath) {
  const steps = fm.steps;
  const cur = steps ? steps.current : undefined;
  const out = ['## 当前步骤'];
  if (cur === undefined || cur === null || cur === '') out.push('（这张卡没有步骤块，或没写 current）');
  else if (cur === 'end') out.push('当前步骤路径已结束（current: end）。');
  else if (!steps[cur]) out.push(`current 指向的步骤 ${cur} 不存在。`);
  else {
    let text = null;
    for (const line of body.split(/\r?\n/)) {
      const m = /^\s*-\s*\[[ xX]\]\s+(S[0-9A-Za-z_.]*)\s+(.*)$/.exec(line);
      if (m && m[1] === cur) {
        text = m[2].trim();
        break;
      }
    }
    const from = steps[cur].from === undefined || steps[cur].from === null ? '' : String(steps[cur].from).trim();
    out.push(`${cur} ${text ?? '（勾选框文案缺失）'}：${!from || from === 'task' ? '任务自有' : `按 ${from} 规范`}`);
    // from 是本卡来源里的工作流名（骨架实例化）：这一步是卡内实例，不是 skill。契约 §3.2 说运行时不重读工作流，
    // 所以既不去 skill 目录找它，也不叫人"执行时加载它"——那两句是针对 skill 的，套在实例上就是误报（审计 W6）。
    if (from && from !== 'task' && from === sourceWorkflow(steps)) {
      out.push('这一步来自骨架实例化：读卡内实例，不重读工作流，不重新推导步骤（契约 §3.2）。');
    } else {
      if (from && from !== 'task' && !skillInProject(projectRootForCard(cardPath), from)) {
        out.push(`当前步骤按 ${from} 规范做，但在项目的 skill 目录里找不到它（找过 ${PROJECT_SKILL_ROOTS.join('、')}）：可能已下线或名字写错，也可能它由宿主内置提供；动手前先确认。`);
      }
      out.push('恢复时只读这一行，不去读那个 skill。执行到这一步时才按它的规范做：只是点了名、没有展开的，执行时加载它；已经展开成子步骤的（文案带 skill: 前缀），做每个子步骤时读它的对应小节，不重新推导步骤。');
    }
  }
  const handoff = join(dirname(resolve(cardPath)), '.handoff');
  if (existsSync(handoff) && statSync(handoff).isDirectory()) {
    const files = readdirSync(handoff).filter((f) => /\.(md|ya?ml)$/i.test(f));
    // .handoff/ 里也放委派证据（契约 §1），不只有评估：一口咬定"有没确认完的评估"会把人引去重评（审计 N9）。
    if (files.length) out.push(`卡目录的 .handoff/ 里有 ${files.length} 个暂存文件（${files.slice(0, 3).join('、')}${files.length > 3 ? '…' : ''}）：可能是委派证据，也可能是等确认的评估；先确认有没有没做完的评估，不从头再评。`);
  }
  // 步骤归属评估的状态（recovery.md §1.2）：恢复时靠这几行发现「旧卡」和「跳过的卡」，不靠人去翻执行史。只提示，不拦。
  // 没有步骤块的旧格式卡没有步骤可评（契约 §4.7 第 4 条），这一段整个不输出，也不用问。
  const state = skillEvalState(body);
  if (!steps || typeof steps !== 'object') {
    // 旧格式卡：不做步骤归属核对，也不提示
  } else if (!state.rows.length) {
    out.push('此卡未做 skill 评估（卡上没有「skill 评估」记录）：继续、恢复、加步骤、重开时先问用户要不要补评；检查点不问（recovery.md §1.2）。');
  } else {
    if (state.incomplete) out.push(`此卡的 skill 评估没做完（执行史里最新的「skill 评估」行${state.incompleteWhy}）：不能当评过，重试或改由主 agent 做。`);
    if (state.last && EVAL_SKIP_RESULTS.has(state.last.result)) {
      out.push('此卡未做 skill 评估（用户已决定跳过）：只提示，不拦；以后还评不评按那条记录办（recovery.md §1.2）。');
    }
  }
  out.push('');
  return out.join('\n');
}

/** One card check result for CLI/tests: legacy cards still enforce front-matter basics. */
export function checkCardReport(path, options = {}) {
  const r = checkCard(path, options);
  const ok = r.issues.length === 0;
  return { ...r, ok, legacySkip: r.legacy && ok };
}

function cmdCheck(args) {
  const strict = args.includes('--strict');
  const paths = args.filter((a) => a !== '--strict');
  if (!paths.length) return usage();
  let failed = 0;
  for (const p of paths) {
    const r = checkCardReport(p, { strict });
    for (const warning of r.warnings ?? []) console.log(`WARN ${p}: ${warning}`);
    if (r.legacy) {
      if (r.issues.length) {
        failed += 1;
        console.error(`FAIL(legacy) ${p}`);
        for (const i of r.issues) console.error(`  - ${i}`);
      } else {
        console.log(`SKIP(legacy) ${p} — no steps block; front-matter basics OK`);
      }
      continue;
    }
    if (r.issues.length) {
      failed += 1;
      console.error(`FAIL ${p}`);
      for (const i of r.issues) console.error(`  - ${i}`);
    } else {
      console.log(`PASS ${p} (${r.ids.length} steps, ${r.boxes.length} checkboxes)`);
    }
  }
  if (failed) process.exit(1);
}

function cmdStep(args) {
  const card = args[0];
  if (!card) return usage();
  const actionFlags = ['--done', '--start', '--block', '--unblock', '--status'].filter((f) => args.includes(f));
  if (actionFlags.length !== 1) {
    console.error('step: exactly one of --done/--start/--block/--unblock/--status is required');
    return usage();
  }
  const action = actionFlags[0].slice(2);
  const opts = {
    action,
    node: action === 'status' ? undefined : argOf(args, `--${action}`),
    status: action === 'status' ? argOf(args, '--status') : undefined,
    evidence: argOf(args, '--evidence'),
    reason: argOf(args, '--reason'),
    at: argOf(args, '--at'),
    dryRun: args.includes('--dry-run'),
  };
  try {
    const r = applyStep(card, opts);
    console.log(`OK ${r.action} | current: ${r.current} | 剩余 ${r.remaining} 步`);
    for (const w of r.warnings ?? []) console.log(`WARN ${w}`);
    if (r.dryRun) console.log(r.text);
    if (r.current === 'end') console.log('全部步骤已结束：走关单门禁（gate-rules.md §3）');
  } catch (e) {
    console.error(`FAIL ${card}: ${e.message}`);
    process.exit(1);
  }
}

/* --------------------------- config resolution ------------------------- */

const CONFIG_DEFAULTS = {
  tasksDir: 'tasks',
  ledgerName: 'TASKS.md',
  archiveName: 'TASKFINISH.md',
  stateFile: null,
};

function readConfigFile(dir) {
  const p = join(dir, 'task-card.config.yml');
  if (!existsSync(p)) return null;
  const raw = parseYaml(readFileSync(p, 'utf8'));
  const cfg = { ...CONFIG_DEFAULTS };
  for (const k of Object.keys(CONFIG_DEFAULTS)) {
    if (k in raw && raw[k] !== undefined) cfg[k] = raw[k];
  }
  return { cfg, path: p };
}

function findGitRoot(start) {
  let dir = start;
  for (;;) {
    if (existsSync(join(dir, '.git'))) return dir;
    const parent = join(dir, '..');
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Resolve effective config: cwd -> git root -> built-in defaults (contract §7). */
export function resolveConfig(cwd) {
  const here = readConfigFile(cwd);
  if (here) return { config: here.cfg, source: 'cwd', path: here.path };
  const gitRoot = findGitRoot(cwd);
  if (gitRoot && gitRoot !== cwd) {
    const atRoot = readConfigFile(gitRoot);
    if (atRoot) return { config: atRoot.cfg, source: 'git-root', path: atRoot.path };
  }
  return { config: { ...CONFIG_DEFAULTS }, source: 'default', path: null };
}

/* --------------------------- project docs (docs) ----------------------- */
// 契约 §2.4：docs 是「推进前必读的项目文档」路径数组。这里是唯一实现：
// check 只告警（不阻断），context 输出恢复包。路径校验不猜：非法条目保留原值并报告。

const DOCS_DEFAULT_HEAD = 40;
const DOCS_MAX_TOTAL_LINES = 300;

/**
 * 从卡路径向上定位项目根。
 * 配置可能不代表这张卡：只有 `<dir>/<tasksDir>/<id>/task.md` 结构匹配时 `dir` 才算根，
 * 否则继续向上（避免 examples/ 这类「演示配置」把根错定在配置所在目录）。
 */
function projectRootForCard(cardPath) {
  const abs = resolve(cardPath);
  const start = dirname(abs);
  let dir = start;
  for (;;) {
    const cfg = readConfigFile(dir);
    if (cfg) {
      const tasksDir = typeof cfg.cfg.tasksDir === 'string' ? cfg.cfg.tasksDir : 'tasks';
      const dataDir = resolve(dir, tasksDir);
      const rel = relative(dataDir, abs);
      if (rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)) return dir;
    }
    if (existsSync(join(dir, '.git'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(start, '..', '..');
}

/** 归一化 docs：string -> [string]；数组原样；其他形状返回 null（调用方报诊断）。 */
function normalizeDocs(raw) {
  if (raw === undefined || raw === null) return [];
  if (typeof raw === 'string') return [raw];
  if (Array.isArray(raw)) return raw;
  return null;
}

/** 解析单条 docs 引用：成功返回 {rel, abs, lineCount}，失败返回 {error}。 */
function resolveDocRef(root, entry, ledgerName, archiveName) {
  if (typeof entry !== 'string' || !entry.trim()) return { error: '是空值' };
  const rel = entry.trim();
  if (rel.includes('\\')) return { error: '请用 / 分隔路径' };
  if (isAbsolute(rel) || /^[A-Za-z]:/.test(rel)) return { error: '必须是相对项目根的路径' };
  if (!rel.toLowerCase().endsWith('.md')) return { error: '必须是 .md 文件' };
  const abs = resolve(root, rel);
  const back = relative(root, abs);
  if (back.startsWith('..') || isAbsolute(back)) return { error: '越出项目根' };
  const base = basename(abs);
  if (base === 'task.md') return { error: '不能指向任务卡（状态源）' };
  if (base === ledgerName || base === archiveName) return { error: '不能指向总账/归档表（状态源）' };
  if (!existsSync(abs)) return { error: '文件不存在' };
  if (!statSync(abs).isFile()) return { error: '不是文件' };
  const lineCount = readFileSync(abs, 'utf8').replace(/\r\n/g, '\n').split('\n').length;
  return { rel: back.replace(/\\/g, '/'), abs, lineCount };
}

/** check 用：只告警，不阻断（契约 §2.4 / §12）。 */
function checkDocsAgainst(fm, cardPath, warnings) {
  const list = normalizeDocs(fm.docs);
  if (list === null) {
    warnings.push('docs 必须是字符串或字符串列表（契约 §2.4）');
    return;
  }
  if (list.length === 0) return;
  const root = projectRootForCard(cardPath);
  const { config } = resolveConfig(root);
  const seen = new Set();
  for (const entry of list) {
    const ref = resolveDocRef(root, entry, config.ledgerName, config.archiveName);
    if (ref.error) {
      warnings.push(`docs ${ref.error}：${String(entry)}`);
      continue;
    }
    if (seen.has(ref.rel)) {
      warnings.push(`docs 重复引用：${ref.rel}`);
      continue;
    }
    seen.add(ref.rel);
  }
}

/* --------------------------- receipt validation ------------------------ */

const RECEIPT_STATUSES = new Set(['completed', 'partial', 'failed', 'input_required']);
const CHECK_STATUSES = new Set(['passed', 'failed', 'not_run']);

export function validateReceipt(receipt, brief) {
  const issues = [];
  if (!receipt || typeof receipt !== 'object') return ['receipt is not an object'];
  for (const k of ['task', 'step', 'attempt', 'status', 'summary', 'checks', 'artifacts']) {
    if (receipt[k] === undefined || receipt[k] === null) issues.push(`missing field: ${k}`);
  }
  if (brief) {
    for (const k of ['task', 'step', 'attempt']) {
      if (receipt[k] !== undefined && String(receipt[k]) !== String(brief[k])) {
        issues.push(`identity mismatch: ${k} (receipt=${receipt[k]}, brief=${brief[k]})`);
      }
    }
  }
  if (receipt.status !== undefined && !RECEIPT_STATUSES.has(receipt.status)) {
    issues.push(`invalid status: ${receipt.status}`);
  }
  if (receipt.summary !== undefined && typeof receipt.summary !== 'string') issues.push('summary must be a string');
  if (receipt.checks !== undefined) {
    if (!Array.isArray(receipt.checks)) issues.push('checks must be a list');
    else {
      receipt.checks.forEach((c, i) => {
        if (!c || typeof c !== 'object') return issues.push(`checks[${i}] must be a map`);
        if (!c.name) issues.push(`checks[${i}].name missing`);
        if (!CHECK_STATUSES.has(c.status)) issues.push(`checks[${i}] invalid status: ${c.status}`);
      });
    }
  }
  if (receipt.artifacts !== undefined && !Array.isArray(receipt.artifacts)) issues.push('artifacts must be a list');
  if (receipt.status === 'partial' && (!Array.isArray(receipt.remaining_work) || !receipt.remaining_work.length)) {
    issues.push('status=partial requires non-empty remaining_work');
  }
  if (receipt.status === 'input_required' && !receipt.question) {
    issues.push('status=input_required requires a question');
  }
  return issues;
}

/* --------------------- step machine simulation (advance) ---------------- */
// Pure simulation of contract §3.4/§3.5 runtime rules. Used by tests and by
// `advance` to check a card's next state without mutating the file.

function parseCounter(v, fallbackMax) {
  if (typeof v === 'number') return [0, v];
  if (typeof v === 'string' && /^\d+\/\d+$/.test(v)) return v.split('/').map(Number);
  return [0, fallbackMax];
}

function renderCounter([used, max]) {
  return `${used}/${max}`;
}

/* Single source of step semantics (used by checkCard, advance and instantiate).
   Keeping these in one place is the fix for the "two brains" audit finding. */
const END = 'end';
const isSkipped = (node) => Boolean(node && (node.skip || node.waive));

function requireNext(node, id) {
  if (node && node.next !== undefined) return node.next;
  throw new Error(`node ${id} has no next (normal/skip/waive nodes must declare routing)`);
}

function isLiveBranch(steps, br) {
  if (!br || br.go === END) return false;
  const target = steps[br.go];
  return Boolean(target) && !isSkipped(target);
}

function liveBranches(steps, node) {
  return (node.branches || []).filter((br) => isLiveBranch(steps, br));
}

function decisionTarget(steps, node, id) {
  const live = liveBranches(steps, node);
  if (live.length !== 1) throw new Error(`decision ${id} has ${live.length} live branches (need exactly 1)`);
  return live[0].go;
}

function resolveNext(steps, id) {
  let cur = id;
  for (let guard = 0; guard < 100; guard += 1) {
    if (cur === END || cur === null || cur === undefined) return END;
    const node = steps[cur];
    if (!node) throw new Error(`unknown node: ${cur}`);
    if (isSkipped(node)) {
      cur = requireNext(node, cur);
      continue;
    }
    return cur;
  }
  throw new Error('routing guard exceeded (cycle?)');
}

/** Node status with the contract's priority: done > skipped/waived > failed > blocked > doing > pending. */
export function nodeStatus(steps, checked, id) {
  const node = steps[id];
  if (!node) throw new Error(`unknown node: ${id}`);
  const isChecked = checked.has ? checked.has(id) : checked.includes(id);
  if (isChecked) return 'done';
  if (node.skip) return 'skipped';
  if (node.waive) return 'waived';
  if (node.failed) return 'failed';
  if (node.retry) {
    const [used, max] = parseCounter(node.retry, 1);
    if (used >= max) return 'failed';
  }
  if (node.block) return 'blocked';
  if (steps.current === id) return 'doing';
  return 'pending';
}

/** Apply one event: complete | fail | block | unblock. Returns a new state (input untouched). */
export function advance(stepsIn, checkedIn, event) {
  const steps = JSON.parse(JSON.stringify(stepsIn));
  const checked = new Set(checkedIn);
  if (!event || !event.type) throw new Error('event.type is required');
  const nodeId = event.node;
  if (!nodeId || !steps[nodeId]) throw new Error(`event.node must reference an existing node: ${nodeId}`);

  if (event.type === 'complete') {
    if (steps.current !== nodeId) {
      throw new Error(`complete ${nodeId}: node is not current (current=${steps.current})`);
    }
    const node = steps[nodeId];
    if (isSkipped(node)) throw new Error(`complete ${nodeId}: skip/waive nodes are transparent and cannot be completed`);
    if (node.block) throw new Error(`complete ${nodeId}: node is blocked (unblock before completing)`);
    // Parent/child invariant: a parent cannot complete before its children (contract §3.3).
    const children = Object.keys(steps).filter((k) => k.startsWith(`${nodeId}.`));
    const unfinishedChildren = children.filter((c) => !checked.has(c) && !steps[c].skip && !steps[c].waive);
    if (unfinishedChildren.length) {
      throw new Error(`complete ${nodeId}: children not finished: ${unfinishedChildren.join(', ')}`);
    }
    // Loop body: the last body node is routed by the loop itself, not by `next`.
    const loopId = Object.keys(steps).find((k) => steps[k].type === 'loop' && (steps[k].body || []).includes(nodeId));
    if (loopId) {
      const loop = steps[loopId];
      const body = loop.body;
      if (body[body.length - 1] === nodeId) {
        checked.add(nodeId);
        if (node.retry) node.retry = renderCounter([0, parseCounter(node.retry, 1)[1]]);
        const [used, max] = parseCounter(loop.iter, body.length);
        const nextIter = used + 1;
        if (nextIter >= max) {
          checked.add(loopId);
          loop.iter = renderCounter([max, max]);
          return finish(steps, checked, resolveNext(steps, loop.exit), `loop ${loopId} finished (${max}/${max})`);
        }
        loop.iter = renderCounter([nextIter, max]);
        return finish(steps, checked, resolveNext(steps, body[0]), `loop ${loopId} iteration ${nextIter + 1}/${max}`);
      }
    }
    let target;
    if (node.type === 'loop') {
      const [iter] = parseCounter(node.iter, 0);
      target = resolveNext(steps, node.body[0]);
      if (iter === 0) return finish(steps, checked, target, `enter loop body ${target}`);
      return finish(steps, checked, target, `continue loop (iter ${renderCounter(parseCounter(node.iter, 0))})`);
    }
    if (node.type === 'decision') {
      if (!node.decided) throw new Error(`complete ${nodeId}: decision node has no decided pointer`);
      target = resolveNext(steps, decisionTarget(steps, node, nodeId));
    } else if (node.pass) {
      // Retry-capable node: normal completion leaves through its pass exit.
      target = resolveNext(steps, node.pass);
    } else if (node.next !== undefined) {
      target = resolveNext(steps, node.next);
    } else {
      // Fail-closed: a missing `next` must never be silently treated as "plan finished".
      throw new Error(`complete ${nodeId}: no next defined (normal node requires next; only last loop-body node may omit)`);
    }
    checked.add(nodeId);
    if (node.retry) node.retry = renderCounter([0, parseCounter(node.retry, 1)[1]]);
    return finish(steps, checked, target, `advance ${nodeId} → ${target}`);
  }

  if (event.type === 'fail') {
    if (steps.current !== nodeId) {
      throw new Error(`fail ${nodeId}: node is not current (current=${steps.current})`);
    }
    const node = steps[nodeId];
    if (!node.retry) {
      node.failed = true;
      return finish(steps, checked, steps.current, `failed ${nodeId} (no retry declared; needs decision)`);
    }
    const [used, max] = parseCounter(node.retry, 1);
    const next = used + 1;
    if (next >= max) {
      node.retry = renderCounter([max, max]);
      const target = node.exhausted ? resolveNext(steps, node.exhausted) : null;
      return finish(steps, checked, target ?? steps.current, `retry exhausted on ${nodeId} → ${target ?? 'no route (needs decision)'}`);
    }
    node.retry = renderCounter([next, max]);
    return finish(steps, checked, nodeId, `retry ${next}/${max} on ${nodeId}`);
  }

  if (event.type === 'block') {
    steps[nodeId].block = event.reason || 'blocked';
    return finish(steps, checked, steps.current, `blocked ${nodeId}`);
  }
  if (event.type === 'unblock') {
    delete steps[nodeId].block;
    return finish(steps, checked, steps.current, `unblocked ${nodeId}`);
  }
  throw new Error(`unknown event type: ${event.type}`);
}

function finish(steps, checked, current, action) {
  steps.current = current; // 'end' is a legal sentinel (task-format.md §3.1)
  return { steps, checked: [...checked], current: steps.current, action };
}

/* ------------------------ step write-back (v4.5) ----------------------- */
// `step` 命令：advance() 算新状态，这里只把差异写回卡文件。
// 边界（task-format.md §3.9）：只改运行时状态（current/checkbox/block/retry/iter/status/执行史/updated），
// 不改步骤结构、目标、验收；写完先对临时文件跑 checkCard，通过才原子替换原文件。

const STEP_ACTIONS = new Set(['done', 'start', 'block', 'unblock', 'status']);
const STEP_WRITABLE_STATUSES = new Set(['active', 'paused', 'blocked']);
const FLOW_LINE_RE = /^(\s*)([A-Za-z0-9_.]+):\s*(\{.*\})\s*$/;

function stepStamp(at) {
  if (at !== undefined && at !== null && String(at).trim() !== '') {
    const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?$/.exec(String(at).trim());
    if (!m) throw new Error(`--at must look like YYYY-MM-DD or "YYYY-MM-DD HH:mm": ${at}`);
    return { date: m[1], time: m[2] || '00:00' };
  }
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function stepCheckedIds(body) {
  const out = [];
  for (const line of body.split('\n')) {
    const m = /^\s*-\s*\[([xX])\]\s+(S[0-9A-Za-z_.]*)\s+/.exec(line);
    if (m) out.push(m[2]);
  }
  return out;
}

function replaceStepKey(front, key, value) {
  const re = new RegExp(`^(\\s*)${escapeRegExp(key)}:\\s*.*$`, 'm');
  if (!re.test(front)) throw new Error(`front-matter missing key: ${key}`);
  return front.replace(re, (m, indent) => `${indent}${key}: ${value}`);
}

function upsertStepKey(front, key, value) {
  const re = new RegExp(`^${escapeRegExp(key)}:.*$`, 'm');
  if (re.test(front)) return front.replace(re, `${key}: ${value}`);
  const sre = /^status:.*$/m;
  if (!sre.test(front)) throw new Error('front-matter missing status line (cannot insert key)');
  return front.replace(sre, (m) => `${m}\n${key}: ${value}`);
}

function renderFlowValue(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return `[${v.map(renderFlowValue).join(', ')}]`;
  if (typeof v === 'object') {
    return `{${Object.entries(v).map(([k, x]) => `${k}: ${renderFlowValue(x)}`).join(', ')}}`;
  }
  const s = String(v);
  if (/^[A-Za-z0-9_.@/-]+$/.test(s) && !['true', 'false', 'null'].includes(s.toLowerCase())) return s;
  return JSON.stringify(s);
}

function findFlowNodeLine(front, id) {
  const lines = front.split('\n');
  const idx = lines.findIndex((line) => {
    const m = FLOW_LINE_RE.exec(line);
    return m && m[2] === id;
  });
  if (idx < 0) {
    throw new Error(`steps node ${id} is not a single-line flow map; edit it by hand (step 只写单行节点)`);
  }
  return { lines, idx };
}

function writeFlowNode(front, id, node, keys) {
  const { lines, idx } = findFlowNodeLine(front, id);
  const m = FLOW_LINE_RE.exec(lines[idx]);
  const map = parseFlow(m[3]);
  for (const k of keys) {
    if (node[k] === undefined) delete map[k];
    else map[k] = node[k];
  }
  lines[idx] = `${m[1]}${id}: ${renderFlowValue(map)}`;
  return lines.join('\n');
}

function setStepCheckbox(body, id, checked) {
  const re = new RegExp(`^(\\s*-\\s*\\[)([ xX])(\\]\\s+${escapeRegExp(id)}\\s+)`, 'm');
  if (!re.test(body)) throw new Error(`checkbox not found: ${id}`);
  return body.replace(re, (m, a, b, c) => `${a}${checked ? 'x' : ' '}${c}`);
}

function appendStepSection(body, title, line) {
  const lines = body.split('\n');
  const idx = lines.findIndex((l) => new RegExp(`^##\\s+${escapeRegExp(title)}\\s*$`).test(l));
  if (idx < 0) {
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    lines.push('', `## ${title}`, '', line);
    return lines.join('\n');
  }
  let lastNonEmpty = idx;
  for (let i = idx + 1; i < lines.length; i += 1) {
    if (/^##\s+/.test(lines[i])) break;
    if (lines[i].trim()) lastNonEmpty = i;
  }
  lines.splice(lastNonEmpty + 1, 0, line);
  return lines.join('\n');
}

function stepEvidenceKind(text) {
  return /(产物|文件|命令)：|exit=\d+|用户：/.test(String(text ?? ''));
}

/** 执行史一行是 5 段竖线分隔；证据/原因里的竖线换成全角，避免多出字段。 */
function stepCell(text) {
  const s = String(text ?? '').trim();
  return (s || '—').replace(/\|/g, '｜').replace(/\r?\n/g, ' ');
}

function setResumePause(body, text) {
  const lines = body.split('\n');
  const idx = lines.findIndex((l) => /^##\s+Resume 指针\s*$/.test(l));
  if (idx < 0) return body;
  for (let i = idx + 1; i < lines.length; i += 1) {
    if (/^##\s+/.test(lines[i])) break;
    if (/^\s*-\s*暂停原因：/.test(lines[i])) {
      lines[i] = `- 暂停原因：${text}`;
      return lines.join('\n');
    }
  }
  lines.splice(idx + 1, 0, `- 暂停原因：${text}`);
  return lines.join('\n');
}

function countStepRemaining(steps, checked) {
  const done = new Set(checked);
  let n = 0;
  for (const [id, node] of Object.entries(steps)) {
    if (['entry', 'current', 'source'].includes(id)) continue;
    if (!node || typeof node !== 'object') continue;
    if (node.skip || node.waive) continue;
    if (Object.keys(steps).some((k) => k.startsWith(`${id}.`))) continue;
    if (!done.has(id)) n += 1;
  }
  return n;
}

/**
 * 把一次步骤/状态变化写回任务卡。成功返回摘要；失败抛错且不改原文件。
 * opts: { action: done|start|block|unblock|status, node?, reason?, evidence?, status?, at?, dryRun? }
 */
export function applyStep(cardPath, opts = {}) {
  const action = String(opts.action ?? '');
  if (!STEP_ACTIONS.has(action)) throw new Error(`unknown step action: ${action || '(empty)'}`);
  const raw = readFileSync(cardPath, 'utf8');
  const crlf = raw.includes('\r\n');
  const text = raw.replace(/\r\n/g, '\n');
  const { front, body } = splitFrontMatter(text);
  const fm = parseYaml(front);
  if (!fm.steps || typeof fm.steps !== 'object') throw new Error('legacy card: no steps block; run the checklist by hand');
  if (['done', 'cancelled'].includes(fm.status)) {
    throw new Error(`card is ${fm.status}; reopen it first (gate-rules.md §1b)`);
  }
  const stamp = stepStamp(opts.at);
  const changes = [];
  const warnings = [];
  let newFront = front;
  let newBody = body;
  let current = fm.steps.current;
  let state = null;

  if (action !== 'status' && fm.status !== 'active') {
    throw new Error(`status is ${fm.status}; run --status active first (开工门：执行前卡必须是 active)`);
  }

  if (action === 'done') {
    const node = String(opts.node ?? '');
    if (!node) throw new Error('--done requires a node id');
    if (!fm.steps[node] || typeof fm.steps[node] !== 'object') throw new Error(`unknown node: ${node}`);
    const from = fm.steps[node].from ?? 'task';
    const evidence = String(opts.evidence ?? '').trim();
    if (String(from) !== 'task' && !evidence) {
      throw new Error(`step ${node} is from "${from}"; --evidence is required (gate-rules.md §2b)`);
    }
    if (evidence && !stepEvidenceKind(evidence)) {
      throw new Error('--evidence must name 产物/文件/命令/exit/用户 (gate-rules.md §2b)');
    }
    state = advance(fm.steps, stepCheckedIds(body), { type: 'complete', node });
    for (const [id, nodeMap] of Object.entries(state.steps)) {
      if (['entry', 'current', 'source'].includes(id)) continue;
      if (JSON.stringify(nodeMap) !== JSON.stringify(fm.steps[id])) {
        newFront = writeFlowNode(newFront, id, nodeMap, ['retry', 'iter', 'block', 'failed']);
      }
    }
    newFront = replaceStepKey(newFront, 'current', state.current);
    current = state.current;
    newBody = setStepCheckbox(newBody, node, true);
    if (evidence) newBody = appendStepSection(newBody, '验证记录', `- [${node}] ${evidence}`);
    newBody = appendStepSection(
      newBody,
      '执行史',
      `- ${stamp.date} ${stamp.time} | 步骤 ${node} 完成 | ${stepCell(state.action)} | ${stepCell(evidence)} | —`,
    );
    changes.push(`done ${node}`);
  } else if (action === 'start') {
    const node = String(opts.node ?? '');
    if (!node) throw new Error('--start requires a node id');
    if (!fm.steps[node] || typeof fm.steps[node] !== 'object') throw new Error(`unknown node: ${node}`);
    if (stepCheckedIds(body).includes(node)) {
      throw new Error(`step ${node} is already checked; reopen it by hand first (返工要反勾并记执行史)`);
    }
    if (fm.steps[node].block) throw new Error(`step ${node} is blocked; --unblock it first`);
    if (current === node) throw new Error(`step ${node} is already current`);
    newFront = replaceStepKey(newFront, 'current', node);
    newBody = appendStepSection(
      newBody,
      '执行史',
      `- ${stamp.date} ${stamp.time} | 开始步骤 ${node} | current ${current} → ${node} | — | —`,
    );
    current = node;
    changes.push(`start ${node}`);
  } else if (action === 'block') {
    const node = String(opts.node ?? '');
    const reason = String(opts.reason ?? '').trim();
    if (!node) throw new Error('--block requires a node id');
    if (!reason) throw new Error('--block requires --reason');
    state = advance(fm.steps, stepCheckedIds(body), { type: 'block', node, reason });
    newFront = writeFlowNode(newFront, node, state.steps[node], ['block']);
    newBody = appendStepSection(
      newBody,
      '执行史',
      `- ${stamp.date} ${stamp.time} | 步骤 ${node} 阻塞 | ${stepCell(reason)} | — | —`,
    );
    changes.push(`block ${node}`);
  } else if (action === 'unblock') {
    const node = String(opts.node ?? '');
    if (!node) throw new Error('--unblock requires a node id');
    if (!fm.steps[node] || typeof fm.steps[node] !== 'object') throw new Error(`unknown node: ${node}`);
    if (!fm.steps[node].block) throw new Error(`step ${node} is not blocked`);
    state = advance(fm.steps, stepCheckedIds(body), { type: 'unblock', node });
    newFront = writeFlowNode(newFront, node, state.steps[node], ['block']);
    newBody = appendStepSection(
      newBody,
      '执行史',
      `- ${stamp.date} ${stamp.time} | 步骤 ${node} 解除阻塞 | ${stepCell(opts.reason)} | — | —`,
    );
    changes.push(`unblock ${node}`);
  } else {
    const next = String(opts.status ?? '');
    if (!STEP_WRITABLE_STATUSES.has(next)) {
      throw new Error('--status accepts active|paused|blocked; done/cancelled go through the close gate (gate-rules.md §3)');
    }
    if (next === fm.status) throw new Error(`status is already ${next}`);
    const reason = String(opts.reason ?? '').trim();
    if (next === 'blocked') {
      const hasDep = Array.isArray(fm['blocked-by']) && fm['blocked-by'].length > 0;
      if (!hasDep && !reason) throw new Error('status=blocked requires blocked-by or --reason');
      if (reason && !hasDep) newFront = upsertStepKey(newFront, 'blocked-reason', JSON.stringify(reason));
    }
    if (fm.status === 'blocked' && next === 'active') {
      warnings.push('blocked→active：先确认 blocked-by 全部 done 或外部条件已解除（本命令不读总账；规则见 task-format.md §2.2）');
    }
    newFront = replaceStepKey(newFront, 'status', next);
    newBody = setResumePause(
      newBody,
      next === 'active' ? '无（进行中）' : reason || (next === 'blocked' ? '任务依赖未完成（见 blocked-by）' : '用户暂停'),
    );
    newBody = appendStepSection(
      newBody,
      '执行史',
      `- ${stamp.date} ${stamp.time} | 状态 ${fm.status}→${next} | ${stepCell(reason)} | — | —`,
    );
    changes.push(`status ${fm.status}→${next}`);
  }

  newFront = replaceStepKey(newFront, 'updated', stamp.date);

  let newText = `---\n${newFront}\n---\n${newBody}`;
  newText = newText.replace(/\n+$/, '\n');
  if (crlf) newText = newText.replace(/\n/g, '\r\n');

  const tmp = join(dirname(cardPath), `.${basename(cardPath)}.${process.pid}.tmp`);
  writeFileSync(tmp, newText, 'utf8');
  let report;
  try {
    report = checkCardReport(tmp, { strict: false });
  } catch (e) {
    unlinkSync(tmp);
    throw new Error(`refused: written card cannot be checked: ${e.message}`);
  }
  if (report.issues.length) {
    unlinkSync(tmp);
    throw new Error(`refused: the write would make check fail:\n- ${report.issues.join('\n- ')}`);
  }
  if (opts.dryRun) {
    unlinkSync(tmp);
    return {
      ok: true,
      dryRun: true,
      action,
      current,
      remaining: countStepRemaining(state ? state.steps : fm.steps, state ? state.checked : stepCheckedIds(body)),
      changes,
      warnings,
      text: newText,
    };
  }
  try {
    renameSync(tmp, cardPath);
  } catch (e) {
    try { unlinkSync(tmp); } catch { /* ignore */ }
    throw new Error(`write failed (original card unchanged): ${e.message}`);
  }
  return {
    ok: true,
    action,
    current,
    remaining: countStepRemaining(state ? state.steps : fm.steps, state ? state.checked : stepCheckedIds(newBody)),
    changes,
    warnings,
  };
}

/** Reconcile R1/R2/R3/R4 (delegation.md §5): actions only, never mutates.
 *  delegations: [{step, hasReceipt}] — rows from the execution history (委派行 without 回执 → R4). */
export function reconcile(steps, checkedIn, evidence = {}, delegations = []) {
  const checked = new Set(checkedIn);
  const actions = [];
  for (const id of Object.keys(steps)) {
    if (['source', 'entry', 'current'].includes(id)) continue;
    const node = steps[id];
    if (node.skip || node.waive) continue;
    if (checked.has(id)) {
      if (!evidence[id]) actions.push({ rule: 'R3', node: id, action: 'warn: done without evidence' });
      continue;
    }
    if (steps.current !== id) continue; // R1/R2 apply to the doing node only
    if (evidence[id]) actions.push({ rule: 'R2', node: id, action: 'committable: mark done and label 补记' });
    else actions.push({ rule: 'R1', node: id, action: 'must not tick: no evidence' });
  }
  for (const d of delegations) {
    if (d.hasReceipt) continue;
    if (checked.has(d.step)) {
      // gate-rules §4 invariant: a step must not be checked while its delegation has no receipt.
      actions.push({ rule: 'R5', node: d.step, action: 'invariant: checked step has a pending delegation (no receipt)' });
      continue;
    }
    actions.push({ rule: 'R4', node: d.step, action: 'delegation pending: no receipt yet, do not re-dispatch' });
  }
  return actions;
}

/* ------------------------ integration map / brief ---------------------- */
// Project-side data: which third-party skill stages to put into a card, and
// what verifiable result each stage must return. task-card stays workflow-agnostic.

export function parseIntegrationMap(text) {
  const issues = [];
  const warnings = [];
  let raw;
  try {
    raw = parseYaml(text);
  } catch (e) {
    return { map: null, issues: [`map parse error: ${e.message}`], warnings };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { map: null, issues: ['map must be a map'], warnings };
  }
  const skill = typeof raw.skill === 'string' ? raw.skill.trim() : '';
  if (!skill) issues.push('map missing skill');
  const workflow = raw.workflow === undefined || raw.workflow === null ? null : String(raw.workflow).trim();
  const stages = Array.isArray(raw.stages) ? raw.stages : null;
  if (!stages || !stages.length) issues.push('map requires non-empty stages');
  const seen = new Set();
  const out = [];
  for (const [i, stage] of (stages || []).entries()) {
    const where = `stages[${i}]`;
    if (!stage || typeof stage !== 'object' || Array.isArray(stage)) {
      issues.push(`${where} must be a map`);
      continue;
    }
    const id = typeof stage.id === 'string' ? stage.id.trim() : '';
    if (!/^S[0-9A-Za-z_.]*$/.test(id)) issues.push(`${where}.id must look like S1 / S1.2`);
    else if (seen.has(id)) issues.push(`${where}.id duplicate: ${id}`);
    seen.add(id);
    const name = typeof stage.name === 'string' ? stage.name.trim() : '';
    if (!name) issues.push(`${where}.name required`);
    const evidence = Array.isArray(stage.evidence) ? stage.evidence : null;
    if (!evidence || !evidence.length) issues.push(`${where}.evidence requires at least one item`);
    const ev = [];
    for (const [j, item] of (evidence || []).entries()) {
      const ew = `${where}.evidence[${j}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        issues.push(`${ew} must be a map`);
        continue;
      }
      const type = item.type;
      if (!['file', 'command', 'user'].includes(type)) {
        issues.push(`${ew}.type must be file|command|user`);
        continue;
      }
      if (type === 'file') {
        const path = typeof item.path === 'string' ? item.path.trim() : '';
        if (!path) issues.push(`${ew}.path required`);
        else {
          ev.push({ type, path });
          if (/<[^>]+>/.test(path)) warnings.push(`${ew}.path still has a placeholder: ${path}`);
        }
      } else if (type === 'command') {
        const run = typeof item.run === 'string' ? item.run.trim() : '';
        if (!run) issues.push(`${ew}.run required`);
        else {
          ev.push({ type, run, expect: item.expect ? String(item.expect).trim() : 'exit=0' });
          if (/<[^>]+>/.test(run)) warnings.push(`${ew}.run still has a placeholder: ${run}`);
        }
      } else {
        ev.push({ type, note: item.note ? String(item.note).trim() : '用户明确点头' });
      }
    }
    out.push({ id, name, evidence: ev });
  }
  if (issues.length) return { map: null, issues, warnings };
  return { map: { skill, workflow, stages: out }, issues: [], warnings };
}

export function buildIntegrationSteps(map) {
  const steps = {};
  const boxes = [];
  map.stages.forEach((stage, i) => {
    const next = i + 1 < map.stages.length ? map.stages[i + 1].id : 'end';
    steps[stage.id] = { from: map.skill, required: true, next };
    boxes.push(`- [ ] ${stage.id} ${stage.name}（按 ${map.skill}）`);
  });
  return { steps, boxes };
}

function evidenceLine(ev) {
  if (ev.type === 'file') return `产物：${ev.path}`;
  if (ev.type === 'command') return `命令：${ev.run} | ${ev.expect || 'exit=0'}`;
  return `用户：${ev.note || '用户明确点头'}`;
}

export function buildIntegrationBrief(map, card = null) {
  const lines = [];
  lines.push(`## 任务卡交接（task-card → ${map.skill}；只读，不是状态副本）`);
  lines.push('');
  if (card) {
    lines.push(`- 任务：${card.id} / ${card.title}`);
    lines.push(`- 卡：${card.path}（唯一任务状态）`);
    const current = card.current || '<Sx>';
    lines.push(`- 当前步骤：${current}（来自卡）`);
    if (map.workflow) lines.push(`- 工作流：${map.workflow}`);
    const stage = map.stages.find((s) => s.id === current);
    lines.push('- 本步预期结果：');
    if (stage) {
      for (const ev of stage.evidence) lines.push(`  - ${evidenceLine(ev)}`);
    } else {
      lines.push(`  - 警告：当前步骤 ${current} 不在映射阶段中；按卡内步骤文案执行，不猜。`);
    }
  } else {
    lines.push('- 任务：<id> / <title>');
    lines.push('- 卡：<task.md>（唯一任务状态）');
    lines.push('- 当前步骤：<Sx>（来自卡）');
    if (map.workflow) lines.push(`- 工作流：${map.workflow}`);
    lines.push('- 本步预期结果：');
    for (const stage of map.stages) {
      lines.push(`  - ${stage.id} ${stage.name}`);
      for (const ev of stage.evidence) lines.push(`    - ${evidenceLine(ev)}`);
    }
  }
  lines.push('- 你的本地文件（`task_plan.md`/`active.md` 等）只用于你自己的执行；不要写卡；不要用你的状态替代卡。');
  lines.push('- 结束时返回：status / artifacts / checks / user_approval / 建议步骤变更。');
  lines.push('');
  lines.push('## 回执后（所有者动作；skill 不执行）');
  lines.push('1. 核对回执中的产物/命令 exit/用户节点；缺证据不勾卡。');
  lines.push('2. 在卡内勾选当前阶段步骤，并在 `## 验证记录` 写一行证据（产物/命令/exit/验证人）。');
  lines.push('3. 卡未更新前，不进入下一阶段；skill 的 `task_plan`/`active` 完成不算任务完成。');
  return lines.join('\n');
}

/* ------------------------ delegation bookkeeping ----------------------- */

const BRIEF_KEYS = ['task', 'step', 'attempt', 'assignment', 'scope', 'non_goals', 'acceptance', 'expected_evidence'];

/** Validate a delegation brief (delegation.md §3.1): 8 required + 1 optional. */
export function validateBrief(brief) {
  const issues = [];
  if (!brief || typeof brief !== 'object') return ['brief is not an object'];
  for (const k of BRIEF_KEYS) {
    const v = brief[k];
    if (v === undefined || v === null || v === '') issues.push(`missing field: ${k}`);
    else if (['scope', 'non_goals', 'expected_evidence'].includes(k) && (!Array.isArray(v) || v.length === 0)) {
      issues.push(`${k} must be a non-empty list`);
    }
  }
  if (brief.contract !== undefined && !/^[a-z0-9-]+@[0-9a-f]{12,64}$/.test(String(brief.contract))) {
    issues.push(`contract must look like <workflow>@<hash>: ${brief.contract}`);
  }
  return issues;
}

/** Apply the receipt → bookkeeping mapping (delegation.md §4). Pure; returns a new state. */
export function applyReceipt(steps, checkedIn, brief, receipt) {
  const issues = [...validateBrief(brief), ...validateReceipt(receipt, brief)];
  if (issues.length) return { ok: false, issues };
  if (receipt.step !== steps.current) {
    return { ok: false, issues: [`receipt step ${receipt.step} is not current (current=${steps.current})`] };
  }
  const base = { steps: JSON.parse(JSON.stringify(steps)), checked: [...checkedIn], current: steps.current };
  const run = (fn) => {
    try {
      return { ok: true, state: fn() };
    } catch (e) {
      return { ok: false, issues: [String(e && e.message ? e.message : e)] };
    }
  };
  switch (receipt.status) {
    case 'completed': {
      const r = run(() => advance(base.steps, base.checked, { type: 'complete', node: receipt.step }));
      return r.ok ? { ...r, action: 'completed: verify evidence -> advance', detail: r.state.action } : r;
    }
    case 'failed': {
      const r = run(() => advance(base.steps, base.checked, { type: 'fail', node: receipt.step }));
      return r.ok ? { ...r, action: 'failed: retry or decision', detail: r.state.action } : r;
    }
    case 'partial':
      return { ok: true, state: base, action: 'partial: stay doing', detail: (receipt.remaining_work || [])[0] || '' };
    case 'input_required':
      return { ok: true, state: base, action: 'input_required: ask user, stay doing', detail: receipt.question };
    default:
      return { ok: false, issues: [`unmapped status: ${receipt.status}`] };
  }
}

/** Extract delegation rows from execution-history lines (delegation.md §2): 委派 line without a later 回执 line => pending. */
export function parseDelegations(lines) {
  const out = [];
  let idx = 0;
  for (const line of lines) {
    idx += 1;
    const m = /委派\s+(S[0-9A-Za-z_.]*)\s*→/.exec(line);
    if (m) {
      out.push({ step: m[1], hasReceipt: false, at: idx });
      continue;
    }
    const r = /回执\s+(S[0-9A-Za-z_.]*)/.exec(line);
    if (r) {
      const hit = out.find((d) => d.step === r[1] && !d.hasReceipt);
      if (hit) hit.hasReceipt = true;
    }
  }
  return out;
}

/* ------------------------ cross-card consistency ----------------------- */

/** Audit ledgers against card front-matter (contract §11.5). Pure; returns issues. */
export function auditCrossCard(activeRows, archivedRows, cardsById) {
  const issues = [];
  const byId = Object.fromEntries(activeRows.map((r) => [r.id, r]));
  const archivedIds = new Set(archivedRows.map((r) => r.id));
  const activeCounts = {};
  for (const r of activeRows) activeCounts[r.id] = (activeCounts[r.id] || 0) + 1;
  for (const [id, n] of Object.entries(activeCounts)) if (n > 1) issues.push(`duplicate active ledger row: ${id}`);
  for (const [id, row] of Object.entries(byId)) {
    const card = cardsById[id];
    if (!card) {
      issues.push(`ledger row ${id} has no card`);
      continue;
    }
    if (card.status !== row.status) issues.push(`${id}: card status ${card.status} != ledger ${row.status}`);
    if (archivedIds.has(id)) issues.push(`${id}: appears in both active ledger and archive`);
  }
  for (const row of archivedRows) {
    const card = cardsById[row.id];
    if (!card) {
      issues.push(`archived row ${row.id} has no card`);
      continue;
    }
    if (card.status !== row.status) issues.push(`${row.id}: archived status ${row.status} != card ${card.status}`);
  }
  for (const [id, card] of Object.entries(cardsById)) {
    if (!byId[id] && !archivedIds.has(id)) issues.push(`${id}: card missing from both ledgers`);
    if (archivedIds.has(id) && !['done', 'cancelled'].includes(card.status)) issues.push(`${id}: archived but status is ${card.status}`);
  }
  // blocked-by must resolve against active OR archived tasks; ledger column must match the card.
  for (const r of activeRows) {
    const card = cardsById[r.id];
    if (!card) continue;
    const cardBlocked = Array.isArray(card['blocked-by']) ? card['blocked-by'] : [];
    for (const dep of cardBlocked) {
      if (!byId[dep] && !archivedIds.has(dep)) issues.push(`${r.id}: blocked-by points to unknown task ${dep}`);
    }
    if (r.blocked !== undefined) {
      const ledgerBlocked = r.blocked === '—' || r.blocked === '' ? [] : String(r.blocked).split(',').map((s) => s.trim()).filter(Boolean);
      if (JSON.stringify([...cardBlocked].sort()) !== JSON.stringify([...ledgerBlocked].sort())) {
        issues.push(`${r.id}: ledger blocked-by ${JSON.stringify(ledgerBlocked)} != card ${JSON.stringify(cardBlocked)}`);
      }
    }
  }
  const focus = activeRows.filter((r) => r.focus === '★');
  if (focus.length > 1) issues.push(`multiple focus rows: ${focus.map((r) => r.id).join(', ')}`);
  return issues;
}

/* ------------------------- next-task candidates ------------------------ */

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

/** Next-task candidates (dependency.md §1): active + all blocked-by done; ★ -> priority -> updated desc. */
export function nextCandidates(tasks) {
  const status = Object.fromEntries(tasks.map((t) => [t.id, t.status]));
  return tasks
    .filter((t) => t.status === 'active' && (t.blockedBy || []).every((d) => status[d] === 'done'))
    .sort((a, b) => {
      const fa = a.focus === '★' ? 0 : 1;
      const fb = b.focus === '★' ? 0 : 1;
      if (fa !== fb) return fa - fb;
      const pa = PRIORITY_RANK[a.priority] ?? 3;
      const pb = PRIORITY_RANK[b.priority] ?? 3;
      if (pa !== pb) return pa - pb;
      return String(b.updated || '').localeCompare(String(a.updated || ''));
    })
    .map((t) => t.id);
}

/* -------------------------------- context ----------------------------- */
// 恢复包：卡必读区（目标/下一步/Resume）+ docs 清单 + 头部摘要（recovery.md §1.1 的机械入口）。
// 只输出相对项目根的路径；缺失/非法条目照实报告，不填充、不当作已读。

function sectionMap(body) {
  const out = new Map();
  let cur = null;
  let buf = [];
  const flush = () => {
    if (cur !== null) out.set(cur, buf.join('\n').trim());
    buf = [];
  };
  for (const line of body.replace(/\r\n/g, '\n').split('\n')) {
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      flush();
      cur = m[1].trim();
      continue;
    }
    if (cur !== null) buf.push(line);
  }
  flush();
  return out;
}

/** 读总账与归档表的 id→状态（只用于恢复包的阻塞提示；卡仍是权威）。 */
function readLedgerStatuses(root, config) {
  const out = new Map();
  const tasksDir = isAbsolute(config.tasksDir) ? config.tasksDir : join(root, config.tasksDir);
  const read = (file, archive) => {
    const p = join(tasksDir, file);
    if (!existsSync(p)) return;
    for (const line of readFileSync(p, 'utf8').replace(/\r\n/g, '\n').split('\n')) {
      if (!/^\|/.test(line)) continue;
      const cols = line.split('|').map((s) => s.trim());
      if (cols.length < 4) continue;
      const id = cols[1];
      if (!id || id === 'id' || /^-+$/.test(id)) continue;
      if (archive) out.set(id, /\(cancelled\)/.test(cols[3]) ? 'cancelled' : 'done');
      else out.set(id, cols[3]);
    }
  };
  read(config.ledgerName, false);
  read(config.archiveName, true);
  return out;
}

/** blocked 卡的恢复提示：依赖是否已全部 done（只读，不改状态）。 */
function blockedHints(fm, root, config) {
  if (fm.status !== 'blocked') return [];
  const deps = Array.isArray(fm['blocked-by']) ? fm['blocked-by'].map(String) : [];
  const reason = fm['blocked-reason'];
  if (!deps.length) return [`阻塞原因：${reason ?? '（缺失）'}`];
  const statuses = readLedgerStatuses(root, config);
  const pending = deps.filter((d) => !['done', 'cancelled'].includes(statuses.get(d)));
  if (!pending.length) {
    return [`可解阻塞：依赖已全部完成（${deps.join(', ')}）；开工前先 step --status active 并记执行史（blocked→active）`];
  }
  return [`仍阻塞：等待 ${pending.map((d) => `${d}（${statuses.get(d) ?? '未知'}）`).join(', ')}`];
}

function firstParagraph(text) {
  const lines = (text || '').split('\n').map((line) => line.trim());
  const start = lines.findIndex((line) => line !== '');
  if (start < 0) return null;
  const out = [];
  for (let i = start; i < lines.length; i += 1) {
    if (lines[i] === '') break;
    out.push(lines[i]);
  }
  return out.join('\n');
}

function docHeadLines(text, limit) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (const line of lines) {
    if (out.length > 0 && /^##\s+/.test(line)) break;
    out.push(line);
    if (out.length >= limit) break;
  }
  return out;
}

// 恢复包必须带齐卡的必读区（recovery.md §1「二级」）：验收清单原样列出；已验证事实、关键决策只取最近的几条，
// 注明更早的还有几条。早先只输出目标第一段、当前步骤、下一步，靠它恢复的人拿不到验收、事实和决策，
// 与"和手工读卡结果等价"的说法不符（独立判卷人按规则原文判了不通过）。
const CONTEXT_FACTS_SHOWN = 10;
const CONTEXT_DECISIONS_SHOWN = 5;

/** 把一节切成条目：行首「- 」开新条目，后面的缩进续行跟着它。没有条目时整节算一条。 */
function splitItems(text) {
  const items = [];
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    if (/^-\s/.test(raw)) items.push([raw]);
    else if (raw.trim() && items.length) items[items.length - 1].push(raw);
  }
  return items.length ? items : (String(text ?? '').trim() ? [[String(text).trim()]] : []);
}

/** 「## 标题（最近 n 条 / 共 m 条；更早的 k 条见任务卡）」+ 条目原文。 */
function recentSection(title, text, shown) {
  const items = splitItems(text);
  if (!items.length) return [`## ${title}`, '（缺失）', ''];
  const rest = Math.max(0, items.length - shown);
  const pick = items.slice(rest);
  const note = items.length > shown ? `（最近 ${pick.length} 条 / 共 ${items.length} 条；更早的 ${rest} 条见任务卡）` : `（共 ${items.length} 条）`;
  return [`## ${title}${note}`, ...pick.flat(), ''];
}

/** 验收清单：目标与验收节里所有编号验收行，连同勾选状态原样列出。 */
function acceptanceSection(text) {
  const rows = String(text ?? '').split(/\r?\n/).filter((l) => /^-\s+\[[xX ]\]\s*A\d/.test(l));
  return ['## 验收', ...(rows.length ? rows : ['- （没有编号的验收行）']), ''];
}

export function buildContext(cardPath, options = {}) {
  const headLimit = Math.max(1, Number(options.head) || DOCS_DEFAULT_HEAD);
  const maxLines = Math.max(headLimit, Number(options.max) || DOCS_MAX_TOTAL_LINES);
  const text = readFileSync(cardPath, 'utf8');
  const { front, body } = splitFrontMatter(text);
  const fm = parseYaml(front);
  const sections = sectionMap(body);
  const id = fm.id === undefined ? basename(dirname(resolve(cardPath))) : String(fm.id);
  const lines = [];
  lines.push(`# 任务上下文：${id}`);
  lines.push(`标题：${fm.title ?? '（缺失）'}`);
  lines.push(`状态：${fm.status ?? '（缺失）'} | 更新：${fm.updated ?? '（缺失）'}`);
  {
    const blockRoot = projectRootForCard(cardPath);
    const blockConfig = resolveConfig(blockRoot).config;
    lines.push(...blockedHints(fm, blockRoot, blockConfig));
  }
  lines.push('');
  lines.push('## 目标');
  lines.push(firstParagraph(sections.get('目标与验收')) ?? '（缺失）');
  lines.push('');
  lines.push(currentStepBlock(fm, body, cardPath));
  lines.push(...acceptanceSection(sections.get('目标与验收')));
  lines.push(...recentSection('已验证事实', sections.get('已验证事实'), CONTEXT_FACTS_SHOWN));
  lines.push(...recentSection('关键决策', sections.get('关键决策'), CONTEXT_DECISIONS_SHOWN));
  lines.push('## 下一步');
  lines.push(firstParagraph(sections.get('下一步')) ?? '（缺失）');
  lines.push('');
  lines.push('## Resume');
  lines.push((sections.get('Resume 指针') || '（缺失）').split('\n').slice(0, 12).join('\n'));
  lines.push('');

  const root = projectRootForCard(cardPath);
  const { config } = resolveConfig(root);
  const rawList = normalizeDocs(fm.docs);
  const list = rawList === null ? [] : rawList;
  lines.push(`## 必读文档（${list.length}）`);
  if (rawList === null) lines.push('- 诊断：docs 必须是字符串或字符串列表（契约 §2.4）');
  else if (list.length === 0) lines.push('- 无（未声明 docs）');

  const refs = [];
  const seen = new Set();
  for (const entry of list) {
    const ref = resolveDocRef(root, entry, config.ledgerName, config.archiveName);
    if (ref.error) {
      lines.push(`- [缺失/非法] ${String(entry)}（${ref.error}）`);
      continue;
    }
    if (seen.has(ref.rel)) {
      lines.push(`- [重复] ${ref.rel}`);
      continue;
    }
    seen.add(ref.rel);
    const mode = ref.lineCount <= 120 ? `整篇 ${ref.lineCount} 行` : `摘要 ${headLimit}/${ref.lineCount} 行`;
    lines.push(`- [存在] ${ref.rel}（${mode}）`);
    refs.push(ref);
  }
  lines.push('');

  if (refs.length > 0) {
    lines.push('## 预读摘要');
    lines.push('');
    let used = 0;
    for (const ref of refs) {
      const head = docHeadLines(readFileSync(ref.abs, 'utf8'), headLimit);
      let take = head;
      if (used + head.length > maxLines) {
        take = head.slice(0, Math.max(0, maxLines - used));
        lines.push(`### ${ref.rel}（本次只输出 ${take.length} 行，其余按需续读）`);
      } else {
        lines.push(`### ${ref.rel}`);
      }
      lines.push(...take);
      lines.push('');
      used += take.length;
      if (used >= maxLines) {
        lines.push(`（预读摘要已达上限 ${maxLines} 行；其余文档按需读，不当作已读。）`);
        break;
      }
    }
  }

  lines.push('## 预读统计');
  const missing = Math.max(0, list.length - refs.length);
  // 行数按最终输出的文本算：先占上位、等末行也推进去再数（命令行就是 join 后打印的）。
  // 不能数数组元素：有的元素本身跨多行（"当前步骤"一节、Resume 指针），数元素会少算好几行。
  // 口径与 --max 一致，都是含空行的行数。
  const statIndex = lines.length;
  lines.push('');
  lines.push('文档不是状态源：与任务卡/总账冲突时以卡为准；读完把预读结果写进 Resume 指针。');
  const total = lines.join('\n').split('\n').length;
  lines[statIndex] = `存在 ${refs.length} 份 / 缺失·非法·重复 ${missing} 份；本输出 ${total} 行（含空行；预读摘要上限 ${maxLines} 行，同一口径）。`;
  return lines;
}

function cmdContext(args) {
  const cardPath = args[0];
  if (!cardPath) return usage();
  console.log(buildContext(cardPath, { head: argOf(args, '--head'), max: argOf(args, '--max') }).join('\n'));
}

/* ------------------------------ docs 汇总 ----------------------------- */
// 反查视图：从所有任务卡的 docs 聚合出「文档 → 引用任务」，并报告缺失/非法项。
// 只读；不扫描未被引用的文档（野文档不归框架管，也不进本表）。

/** 汇总用的项目根：优先 cwd（配置在 cwd 时），否则 git 根。 */
function docsScanRoot(dir) {
  const resolved = resolve(dir);
  const cfg = resolveConfig(resolved);
  if (cfg.source === 'cwd') return resolved;
  return findGitRoot(resolved) ?? resolved;
}

export function buildDocsReport(dir = process.cwd()) {
  const root = docsScanRoot(dir);
  const { config } = resolveConfig(root);
  const dataDir = resolve(root, config.tasksDir);
  const lines = [];
  if (!existsSync(dataDir)) {
    lines.push(`数据目录不存在：${config.tasksDir}`);
    return lines;
  }
  const entries = new Map();
  let taskCount = 0;
  let declared = 0;
  for (const dirent of readdirSync(dataDir, { withFileTypes: true })) {
    if (!dirent.isDirectory() || dirent.name.startsWith('.')) continue;
    const cardPath = join(dataDir, dirent.name, 'task.md');
    if (!existsSync(cardPath)) continue;
    let fm;
    try {
      fm = parseYaml(splitFrontMatter(readFileSync(cardPath, 'utf8')).front);
    } catch {
      continue; // 坏卡归 check 报告，汇总只跳过
    }
    const list = normalizeDocs(fm.docs);
    if (list === null) {
      const key = `（${dirent.name} 的 docs 形状非法）`;
      const cur = entries.get(key) ?? { refs: [], error: 'docs 形状非法', lines: null };
      cur.refs.push(dirent.name);
      entries.set(key, cur);
      continue;
    }
    if (list.length === 0) continue;
    taskCount += 1;
    declared += list.length;
    for (const raw of list) {
      const ref = resolveDocRef(root, raw, config.ledgerName, config.archiveName);
      const key = ref.error ? String(raw) : ref.rel;
      const cur = entries.get(key) ?? { refs: [], error: null, lines: null };
      if (!cur.refs.includes(dirent.name)) cur.refs.push(dirent.name);
      if (ref.error) cur.error = ref.error;
      else cur.lines = ref.lineCount;
      entries.set(key, cur);
    }
  }
  const ok = [...entries.entries()].filter(([, value]) => !value.error).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const bad = [...entries.entries()].filter(([, value]) => value.error).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  lines.push(`# 项目文档引用汇总（${ok.length} 份可用 / ${bad.length} 份异常）`);
  if (entries.size === 0) {
    lines.push(`数据目录：${config.tasksDir}；没有任务声明 docs（无需管理）。`);
    return lines;
  }
  lines.push(`数据目录：${config.tasksDir}；${taskCount} 个任务声明了 ${declared} 条引用。`);
  for (const [rel, info] of ok) {
    lines.push(`${rel}${info.lines === null ? '' : `（${info.lines} 行）`}`);
    lines.push(`  ← ${info.refs.join(', ')}`);
  }
  for (const [rel, info] of bad) {
    lines.push(`[异常] ${rel}（${info.error}）`);
    lines.push(`  ← ${info.refs.join(', ')}`);
  }
  const reused = ok.filter(([, value]) => value.refs.length > 1).length;
  lines.push('');
  lines.push(`复用（≥2 个任务引用）：${reused} 份；未声明 docs 的任务不在本表。`);
  return lines;
}

function cmdDocs(args) {
  console.log(buildDocsReport(args[0] ?? process.cwd()).join('\n'));
}

/* -------------------------------- CLI -------------------------------- */

function usage() {
  console.log(`Usage:
  node instantiate-skeleton.mjs hash   <skillDir>
  node instantiate-skeleton.mjs verify <skeleton.md> <skillDir>
  node instantiate-skeleton.mjs test
  node instantiate-skeleton.mjs instantiate <skeleton.md> --skill <dir> [--params p.json] [--decisions d.json] [--out file]
  node instantiate-skeleton.mjs check <task.md> [<task.md> ...] [--strict]
  node instantiate-skeleton.mjs preflight <draft task.md> [--base <existing task.md>] [--eval <skill-eval.md>] [--allow-skill <name>]
  node instantiate-skeleton.mjs fingerprint <task.md>   # 打印步骤指纹（写评估行用）
  node instantiate-skeleton.mjs drafts [dir]
  node instantiate-skeleton.mjs map <map.yaml> [--card <task.md>] [--step Sx] [--steps] [--brief] [--json]
  node instantiate-skeleton.mjs context <task.md> [--head 40] [--max 300]
  node instantiate-skeleton.mjs docs [dir]
  node instantiate-skeleton.mjs config [dir]
  node instantiate-skeleton.mjs check-receipt <receipt.yml|json> [brief.yml|json]
  node instantiate-skeleton.mjs advance <task.md> --event '{"type":"complete","node":"S1"}'
  node instantiate-skeleton.mjs step <task.md> --done S1 [--evidence "命令：npm test | exit=0"] [--at "2026-12-12 16:00"] [--dry-run]
  node instantiate-skeleton.mjs step <task.md> --start S2 | --block S2 --reason "..." | --unblock S2
  node instantiate-skeleton.mjs step <task.md> --status active --reason "解阻塞：依赖已完成"
`);
}

function argOf(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function cmdMap(args) {
  const mapPath = args[0];
  if (!mapPath) return usage();
  const cardPath = argOf(args, '--card');
  const stepArg = argOf(args, '--step');
  const asJson = args.includes('--json');
  const stepsOnly = args.includes('--steps');
  const briefOnly = args.includes('--brief');

  let parsed;
  try {
    parsed = parseIntegrationMap(readFileSync(mapPath, 'utf8'));
  } catch (e) {
    console.error(`FAIL ${mapPath}: ${e.message}`);
    process.exit(1);
  }
  if (parsed.issues.length) {
    console.error(`FAIL ${mapPath}`);
    for (const issue of parsed.issues) console.error(`  - ${issue}`);
    process.exit(1);
  }
  for (const warning of parsed.warnings) console.warn(`WARN ${mapPath}: ${warning}`);

  const map = parsed.map;
  const { steps, boxes } = buildIntegrationSteps(map);
  let card = null;
  if (cardPath) {
    try {
      const text = readFileSync(cardPath, 'utf8');
      const { front } = splitFrontMatter(text);
      const fm = parseYaml(front);
      card = {
        id: fm.id ?? basename(dirname(resolve(cardPath))),
        title: fm.title ?? '（缺失）',
        path: cardPath,
        current: stepArg || (fm.steps && fm.steps.current) || null,
        steps: fm.steps || null,
      };
      if (card.steps) {
        for (const id of Object.keys(steps)) {
          if (card.steps[id]) console.warn(`WARN ${mapPath}: stage ${id} already exists in card steps`);
        }
      }
    } catch (e) {
      console.error(`card read error: ${e.message}`);
      process.exit(1);
    }
  }

  const brief = buildIntegrationBrief(map, card);
  if (asJson) {
    console.log(JSON.stringify({ map, steps, boxes, brief }, null, 2));
    return;
  }

  const showSteps = stepsOnly || (!briefOnly);
  const showBrief = briefOnly || (!stepsOnly);
  if (showSteps) {
    console.log('# 加到卡 front-matter 的 steps:');
    for (const [id, node] of Object.entries(steps)) {
      console.log(`${id}: {from: ${node.from}, required: ${node.required}, next: ${node.next}}`);
    }
    console.log('\n# 加到 ## 步骤清单:');
    for (const box of boxes) console.log(box);
  }
  if (showSteps && showBrief) console.log('\n---\n');
  if (showBrief) console.log(brief);
}

function runMain() {
  const [command, ...rest] = process.argv.slice(2);
  switch (command) {
    case 'hash': {
      if (!rest[0]) return usage();
      console.log(skillHashDir(rest[0]));
      return;
    }
    case 'verify': {
      const [skeleton, skillDir] = rest;
      if (!skeleton || !skillDir) return usage();
      const r = verifySkeleton(skeleton, skillDir);
      if (!r.ok) {
        console.error(`STALE: skeleton pinned ${r.pinned}, current ${r.current.slice(0, 12)}`);
        process.exit(1);
      }
      console.log(`OK: skeleton pinned ${r.pinned} matches current skillHash`);
      return;
    }
    case 'test': {
      const expected = {
        T1: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        T2: 'c76c0a237189043844d75b5572219dfb28be9675d4211ead29cdb83d660ed3f8',
        T3: 'e7ea030086400e74ed88a6e9d026c68542e58265c02d7cd0b4bc55fe1100b928',
      };
      const got = {
        T1: skillHashFromEntries([]),
        T2: skillHashFromEntries([{ rel: 'SKILL.md', bytes: Buffer.from('---\nname: task-card\n---\n', 'utf8') }]),
        T3: skillHashFromEntries([
          { rel: 'references/a.md', bytes: Buffer.from('a\n', 'utf8') },
          { rel: 'SKILL.md', bytes: Buffer.from('---\nname: task-card\n---\n', 'utf8') },
        ]),
      };
      let failed = 0;
      for (const k of Object.keys(expected)) {
        const ok = got[k] === expected[k];
        if (!ok) failed += 1;
        console.log(`${ok ? 'PASS' : 'FAIL'} ${k}${ok ? '' : ` expected ${expected[k]} got ${got[k]}`}`);
      }
      if (failed) {
        console.error(`${failed} vector(s) failed — implementation does not match task-format.md §3.8`);
        process.exit(1);
      }
      console.log('all vectors passed');
      return;
    }
    case 'instantiate': {
      const skeletonPath = rest[0];
      const skillDir = argOf(rest, '--skill');
      if (!skeletonPath || !skillDir) return usage();
      const { yaml, boxes, workflow } = instantiate({
        skeletonPath,
        skillDir,
        paramsPath: argOf(rest, '--params'),
        decisionsPath: argOf(rest, '--decisions'),
      });
      const out = `${yaml}\n\n${boxes.join('\n')}\n`;
      const outPath = argOf(rest, '--out');
      if (outPath) {
        writeFileSync(outPath, out, 'utf8');
        console.error(`wrote ${outPath} (workflow ${workflow}, ${boxes.length} checkboxes)`);
      } else process.stdout.write(out);
      return;
    }
    case 'check': {
      cmdCheck(rest);
      return;
    }
    case 'map': {
      cmdMap(rest);
      return;
    }
    case 'context': {
      cmdContext(rest);
      return;
    }
    case 'preflight': {
      cmdPreflight(rest);
      return;
    }
    case 'fingerprint': {
      cmdFingerprint(rest);
      return;
    }
    case 'drafts': {
      cmdDrafts(rest);
      return;
    }
    case 'docs': {
      cmdDocs(rest);
      return;
    }
    case 'advance': {
      const card = rest[0];
      const eventArg = argOf(rest, '--event');
      if (!card || !eventArg) return usage();
      const { front, body } = splitFrontMatter(readFileSync(card, 'utf8'));
      const fm = parseYaml(front);
      const checked = [];
      for (const line of body.split(/\r?\n/)) {
        const m = /^\s*-\s*\[[xX]\]\s+(S[0-9A-Za-z_.]*)\s+/.exec(line);
        if (m) checked.push(m[2]);
      }
      const state = advance(fm.steps, checked, JSON.parse(eventArg));
      console.log(JSON.stringify({ action: state.action, current: state.current, checked: state.checked }, null, 2));
      return;
    }
    case 'step': {
      cmdStep(rest);
      return;
    }
    case 'config': {
      const r = resolveConfig(rest[0] || process.cwd());
      console.log(JSON.stringify(r, null, 2));
      return;
    }
    case 'check-receipt': {
      const [receiptPath, briefPath] = rest;
      if (!receiptPath) return usage();
      const receipt = parseYaml(readFileSync(receiptPath, 'utf8'));
      const brief = briefPath ? parseYaml(readFileSync(briefPath, 'utf8')) : undefined;
      const issues = validateReceipt(receipt, brief);
      if (issues.length) {
        console.error(`FAIL ${receiptPath}`);
        for (const i of issues) console.error(`  - ${i}`);
        process.exit(1);
      }
      console.log(`PASS ${receiptPath}`);
      return;
    }
    case undefined:
    case '-h':
    case '--help':
      return usage();
    default:
      console.error(`Unknown command: ${command}`);
      usage();
      process.exit(2);
  }
}

function main() {
  try {
    runMain();
  } catch (e) {
    console.error(`ERROR: ${e && e.message ? e.message : e}`);
    process.exit(1);
  }
}

export { skillHashDir, skillHashFromEntries, instantiate, checkCard, parseYaml };

// symlink 安装（如本地 link 插件）下，argv[1] 是链接路径，import.meta.url 是真路径；
// 直接比较永远不相等，会静默 exit 0。两边都 realpath 后再比。
function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) main();