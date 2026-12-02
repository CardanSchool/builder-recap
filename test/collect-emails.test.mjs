// --email: los commits de varios correos de git (por ejemplo, el del trabajo y el personal) cuentan como tuyos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect } from '../src/extract.mjs';
import { repoWith } from './_gitfix.mjs';

test('sin --email solo cuenta el correo del repo; con --email suma los demás', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE }; process.env.HOME = process.env.USERPROFILE = home; delete process.env.CLAUDE_CONFIG_DIR; // USERPROFILE: os.homedir() en Windows
  try {
    const repo = path.join(home, 'proj');
    repoWith(repo, [{ email: 'a@work.test', date: '2026-02-01T10:00:00Z' }, { email: 'b@home.test', date: '2026-02-02T10:00:00Z' }, { email: 'b@home.test', date: '2026-02-03T10:00:00Z' }]);
    execGit(repo, ['config', 'user.email', 'a@work.test']);
    fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ projects: { [repo]: {} } }));
    assert.equal(collect({ year: 2026 }).git.commits, 1);
    assert.equal(collect({ year: 2026, emails: ['a@work.test', 'b@home.test'] }).git.commits, 3);
    // --email se suma al correo del repo, no lo sustituye
    assert.equal(collect({ year: 2026, emails: ['b@home.test'] }).git.commits, 3);
  } finally { for (const [k, v] of Object.entries(old)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } fs.rmSync(home, { recursive: true, force: true }); }
});
import { execFileSync } from 'node:child_process';
const execGit = (cwd, a) => execFileSync('git', a, { cwd, stdio: 'ignore' });
