// Los tokens y los días salen de las sesiones cuando stats-cache.json no está o está obsoleto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect } from '../src/extract.mjs';

test('sin stats-cache, los tokens y los días salen de las sesiones (y el streaming no cuenta doble)', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE }; process.env.HOME = process.env.USERPROFILE = home; delete process.env.CLAUDE_CONFIG_DIR; // USERPROFILE: os.homedir() en Windows
  try {
    const dir = path.join(home, '.claude', 'projects', 'p'); fs.mkdirSync(dir, { recursive: true });
    const line = (id, out, ts) => JSON.stringify({ type: 'assistant', timestamp: ts, message: { id, model: 'claude-opus-5-5', content: [], usage: { input_tokens: 10, output_tokens: out, cache_read_input_tokens: 100, cache_creation_input_tokens: 5 } } });
    fs.writeFileSync(path.join(dir, 's.jsonl'), [line('m1', 5, '2026-03-02T10:00:00Z'), line('m1', 50, '2026-03-02T10:00:01Z'), line('m2', 20, '2026-03-03T10:00:00Z')].join('\n') + '\n');
    const d = collect({ year: 2026 });
    assert.equal(d.history.tokens.out, 70); // m1 vale 50 (el último), m2 vale 20
    assert.equal(d.history.activeDays, 2);
    // con un resumen al día (trae uso por modelo) no se cuenta dos veces
    fs.writeFileSync(path.join(home, '.claude', 'stats-cache.json'), JSON.stringify({ modelUsage: { 'claude-opus-5-5': { inputTokens: 1, outputTokens: 999 } } }));
    assert.equal(collect({ year: 2026 }).history.tokens.out, 999);
  } finally { for (const [k, v] of Object.entries(old)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } fs.rmSync(home, { recursive: true, force: true }); }
});
