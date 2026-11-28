// Memoria propia en Obsidian: se cuentan vaults y notas, y solo viajan recuentos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect } from '../src/extract.mjs';
import { publicData } from '../src/sanitize.mjs';

test('un vault de Obsidian se detecta, cuenta notas y marca si el agente trabajó dentro; no viajan nombres', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = process.env.HOME; process.env.HOME = home; delete process.env.CLAUDE_CONFIG_DIR;
  try {
    const vault = path.join(home, 'Documents', 'secreto'); fs.mkdirSync(path.join(vault, '.obsidian'), { recursive: true }); fs.mkdirSync(path.join(vault, 'sub'));
    for (const f of ['a.md', 'b.md', 'sub/c.md']) fs.writeFileSync(path.join(vault, f), '# nota');
    fs.writeFileSync(path.join(vault, '.obsidian', 'x.md'), 'config'); // lo de .obsidian no cuenta
    let d = collect({ year: 2026 });
    assert.deepEqual(d.vault, { vaults: 1, notes: 3, usedByAgent: false });
    fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ projects: { [vault]: {} } }));
    d = collect({ year: 2026 });
    assert.equal(d.vault.usedByAgent, true);
    const sent = JSON.stringify(publicData(d));
    assert.ok(!sent.includes('secreto'), 'el nombre del vault no sale del análisis');
    assert.ok(sent.includes('"notes":3'));
  } finally { process.env.HOME = old; fs.rmSync(home, { recursive: true, force: true }); }
});
