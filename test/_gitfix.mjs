// utilidades de test: un repo de git con commits de varios autores
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
// Cada repo escribe un contenido distinto: si no, los commits de dos repos de prueba son idénticos y cuentan una vez.
export function repoWith(dir, commits) { // commits: [{ email, date }]
  fs.mkdirSync(dir, { recursive: true });
  const g = (a, env = {}) => execFileSync('git', a, { cwd: dir, stdio: 'ignore', env: { ...process.env, ...env } });
  g(['init', '-q']);
  commits.forEach((c, i) => { fs.writeFileSync(path.join(dir, 'f.txt'), path.basename(dir) + i); g(['add', '.']); g(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'c' + i], { GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: c.email, GIT_AUTHOR_DATE: c.date, GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: c.email, GIT_COMMITTER_DATE: c.date }); });
}
