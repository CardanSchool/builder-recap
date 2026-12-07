// Genera `src/app/cardin.js`: Cardin, la mascota de Cardan School, incrustado en la página (base64), para la edición
// Live. Así la página no carga nada de fuera. Las imágenes salen de la web de Cardan School (repo del curso,
// public/images/live/cardin-firma.webp y public/images/builder-sense/cardin-celebra.webp).
//   node src/cardin.mjs <cardin-firma.webp> <cardin-celebra.webp>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [firma, celebra] = process.argv.slice(2);
if (!firma || !celebra || ![firma, celebra].every((f) => fs.existsSync(f))) { console.error('Uso: node src/cardin.mjs <cardin-firma.webp> <cardin-celebra.webp>'); process.exit(1); }
const uri = (f) => 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'app', 'cardin.js');
fs.writeFileSync(out, '// Generado con `node src/cardin.mjs` desde las imágenes de Cardin de Cardan School. No editar a mano.\n'
  + '// Cardin es de Cardan School y no entra en la licencia MIT del código.\n'
  + `window.CARDIN = ${JSON.stringify({ firma: uri(firma), celebra: uri(celebra) })};\n`);
console.log(`Cardin → ${out} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
