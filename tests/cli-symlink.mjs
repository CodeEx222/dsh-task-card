#!/usr/bin/env node
// Regression: running the CLI through a symlink/junction must still execute main().
// Without realpath comparison, argv[1] (link path) !== import.meta.url (real path)
// and the process exits 0 with no output.

import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const binDir = join(repoRoot, 'packages', 'skill', 'bin');
const temp = mkdtempSync(join(tmpdir(), 'task-card-cli-link-'));
const link = join(temp, 'bin-link');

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

try {
  symlinkSync(binDir, link, process.platform === 'win32' ? 'junction' : 'dir');
  const run = spawnSync(process.execPath, [join(link, 'instantiate-skeleton.mjs'), '--help'], {
    encoding: 'utf8',
  });
  ok('link 路径下 exit 0', run.status === 0, `status=${run.status} stderr=${run.stderr}`);
  ok('link 路径下主入口执行（有 usage）', run.stdout.includes('Usage:'), run.stdout.slice(0, 80));
} catch (e) {
  // Windows 没开开发者模式时 junction 一般仍可用；真不支持就跳过，不制造假失败。
  if (e && ['EPERM', 'EACCES', 'ENOTSUP'].includes(e.code)) {
    console.log(`SKIP symlink/junction 不可用：${e.code}`);
  } else {
    throw e;
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}

console.log(`cli-symlink: PASS ${pass} | FAIL ${fail}`);
if (fail > 0) process.exit(1);
