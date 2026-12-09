// Un repo cuenta como proyecto con 3 o más días y 5 o más commits; los commits totales cuentan todos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { collect } from '../src/extract.mjs';
import { repoWith } from './_gitfix.mjs';

test('los repos con menos de 3 días o menos de 5 commits no son proyectos, pero sus commits cuentan', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE }; process.env.HOME = process.env.USERPROFILE = home; delete process.env.CLAUDE_CONFIG_DIR; // USERPROFILE: os.homedir() en Windows
  try {
    const mk = (name, days) => { const r = path.join(home, name); repoWith(r, days.map((d) => ({ email: 'a@x.test', date: `2026-02-0${d}T10:00:00Z` }))); execFileSync('git', ['config', 'user.email', 'a@x.test'], { cwd: r }); return r; };
    const real = mk('real', [1, 2, 3, 3, 3]); // 5 commits, 3 días
    const pocos = mk('pocos', [1, 2, 3, 3]); // 4 commits
    const corto = mk('corto', [1, 1, 1, 1, 1, 1]); // 6 commits, 1 día
    fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ projects: { [real]: {}, [pocos]: {}, [corto]: {} } }));
    const g = collect({ year: 2026 }).git;
    assert.equal(g.reposWithCommits, 1);
    assert.equal(g.commits, 15);
  } finally { for (const [k, v] of Object.entries(old)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } fs.rmSync(home, { recursive: true, force: true }); }
});
