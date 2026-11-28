// Outputs sin commit: cada cosa distinta cuenta una vez, aunque se publique varias veces.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect } from '../src/extract.mjs';
import { publicData } from '../src/sanitize.mjs';

test('los outputs se cuentan por cosa distinta y no por publicación', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-home-'));
  const old = process.env.HOME; process.env.HOME = home; delete process.env.CLAUDE_CONFIG_DIR;
  try {
    const dir = path.join(home, '.claude', 'projects', 'p'); fs.mkdirSync(dir, { recursive: true });
    let n = 0; const use = (name, input) => JSON.stringify({ type: 'assistant', timestamp: '2026-04-01T10:00:00Z', message: { content: [{ type: 'tool_use', id: 't' + (n++), name, input }] } });
    fs.writeFileSync(path.join(dir, 's.jsonl'), [
      use('Artifact', { file_path: '/x/a.html' }), use('Artifact', { file_path: '/x/a.html' }), // republicado: 1
      use('Artifact', { url: 'https://claude.ai/artifact/1', file_path: '/x/a.html' }), // misma página con url: otra identidad, 1
      use('Artifact', { action: 'read', url: 'https://claude.ai/artifact/1' }), // leer no es un output
      use('SendUserFile', { files: ['a.png', 'a.png', 'b.png'] }), // 2
      use('mcp__x__notion-create-pages', {}), use('mcp__x__notion-create-pages', {}), // 2
      use('Write', { file_path: '/x/informe.docx' }), use('Write', { file_path: '/x/codigo.js' }), // 1
    ].join('\n') + '\n');
    const d = collect({ year: 2026 }).detail;
    assert.equal(d.outputs, 7); assert.equal(d.outputDays, 1);
    assert.equal(publicData({ year: 2026, history: {}, git: { top: [] }, detail: d, setup: {}, sources: {} }).detail.outputs, 7);
  } finally { process.env.HOME = old; fs.rmSync(home, { recursive: true, force: true }); }
});
