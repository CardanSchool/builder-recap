// --repos-dir: los repos de una carpeta cuentan aunque no los hayas abierto con Claude Code.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { collect } from '../src/extract.mjs';
import { repoWith } from './_gitfix.mjs';

test('con --repos-dir se cuentan los repos de la carpeta; sin él, no', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE }; process.env.HOME = process.env.USERPROFILE = home; delete process.env.CLAUDE_CONFIG_DIR; // USERPROFILE: os.homedir() en Windows
  try {
    const base = path.join(home, 'Projects'); const repo = path.join(base, 'uno');
    repoWith(repo, [{ email: 'a@x.test', date: '2026-02-01T10:00:00Z' }, { email: 'a@x.test', date: '2026-02-02T10:00:00Z' }]);
    execFileSync('git', ['config', 'user.email', 'a@x.test'], { cwd: repo });
    fs.mkdirSync(path.join(base, 'no-es-un-repo'));
    assert.equal(collect({ year: 2026 }).git.commits, 0);
    const d = collect({ year: 2026, reposDirs: [base] });
    assert.equal(d.git.commits, 2);
    assert.equal(d.git.repos, 1);
  } finally { for (const [k, v] of Object.entries(old)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } fs.rmSync(home, { recursive: true, force: true }); }
});
