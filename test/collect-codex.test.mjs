// Días con Codex: solo cuentan las sesiones tuyas (no las que lanza otra herramienta ni las de subagentes).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect } from '../src/extract.mjs';

test('los días de Codex suman a los días activos, sin contar codex_exec ni subagentes', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE }; process.env.HOME = process.env.USERPROFILE = home; delete process.env.CLAUDE_CONFIG_DIR; delete process.env.CODEX_HOME; // USERPROFILE: os.homedir() en Windows
  try {
    const dir = path.join(home, '.codex', 'sessions', '2026', '03'); fs.mkdirSync(dir, { recursive: true });
    const meta = (name, payload) => fs.writeFileSync(path.join(dir, name), JSON.stringify({ type: 'session_meta', payload }) + '\n' + JSON.stringify({ type: 'event_msg' }) + '\n');
    meta('a.jsonl', { originator: 'Codex Desktop', source: 'vscode', timestamp: '2026-03-02T10:00:00Z' });
    meta('b.jsonl', { originator: 'codex_exec', source: 'exec', timestamp: '2026-03-03T10:00:00Z' });
    meta('c.jsonl', { originator: 'Codex Desktop', source: { subagent: {} }, timestamp: '2026-03-04T10:00:00Z' });
    const d = collect({ year: 2026 });
    assert.equal(d.history.codexDays, 1);
    assert.equal(d.history.activeDays, 1);
  } finally { for (const [k, v] of Object.entries(old)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } fs.rmSync(home, { recursive: true, force: true }); }
});
