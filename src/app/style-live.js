// ---------- Estilo de la edición Live: «el cuaderno del curso, corregido con rotulador» ----------
// Aprobado por Ramiro el 2026-12-04 (prototipo en el repo del curso, prototypes/builder-recap/live/). Va después de
// style-kit.js y sustituye su marco, su fondo y su transición con EDITION_SKIN (engine-run.js lo usa si existe):
// · tarjetas en naranja y tinta (el crema queda para la carta final)
// · fondo de cuaderno: pauta, línea de margen y garabatos que flotan
// · las cifras se escriben de izquierda a derecha y el rotulador las rodea; la frase clave, con fosforito
// · sellos de goma en lugar de pegatinas; casillas con ✓ en lugar de barra de historias
// · transición: la hoja anterior se arranca hacia arriba (borde dentado)
const CARDIN_IMG = {};
for (const [k, src] of Object.entries(window.CARDIN || {})) { const im = new Image(); im.onload = () => { CARDIN_IMG[k] = im; }; im.src = src; }
// Paleta: el naranja de la marca, con texto en tinta y acento crema.
Object.assign(TH.orange, { bg: ORANGE, fg: INKC, mute: '#5A2E18', line: '#C96D3D', acc: CREAM, mark: 'markInk' });

// ✓ dibujada a mano (k de 0 a 1: cuánto se ha trazado).
function lvCheck(x, y, s, k, col, lw = 5) {
  if (k <= 0) return; const p = [[x + 0.16 * s, y + 0.55 * s], [x + 0.42 * s, y + 0.8 * s], [x + 0.88 * s, y + 0.18 * s]];
  const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), d = clamp(k) * (l1 + l2);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...p[0]);
  if (d <= l1) ctx.lineTo(p[0][0] + (p[1][0] - p[0][0]) * d / l1, p[0][1] + (p[1][1] - p[0][1]) * d / l1);
  else { ctx.lineTo(...p[1]); const e = (d - l1) / l2; ctx.lineTo(p[1][0] + (p[2][0] - p[1][0]) * e, p[1][1] + (p[2][1] - p[1][1]) * e); }
  ctx.stroke(); ctx.restore();
}
// Círculo de rotulador: una vuelta y un poco, temblando como hecho a mano.
function lvScribble(cx, cy, rx, ry, k, col, lw = 7, seed = 1) {
  if (k <= 0) return; const a0 = -2.3 + seed * 0.4, span = (Math.PI * 2 + 0.6) * ease(k);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.92; ctx.beginPath();
  for (let s = 0; s <= 60; s++) { const a = a0 + span * (s / 60), w = 1 + 0.045 * Math.sin(a * 3 + seed) + 0.02 * (s / 60); const x = cx + Math.cos(a) * rx * w, y = cy + Math.sin(a) * ry * w - (s / 60) * 10; s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke(); ctx.restore();
}
// La cifra enorme, escrita de izquierda a derecha y rodeada con el rotulador.
function lvNum(txt, ref, x, y, size, color, t, t0, o = {}) {
  ctx.save(); ctx.font = SERIF6(size); const w = ctx.measureText(ref).width; ctx.restore();
  const k = pr(t, t0, 0.6); if (k <= 0) return w;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 30, y - size, (w + 60) * ease(k), size * 1.3); ctx.clip();
  ctx.font = SERIF6(size); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.fillText(txt, x, y); ctx.restore();
  if (o.circle !== false) { const rx = Math.min(w / 2 + 44, W / 2 - 30), cx = Math.max(rx + 24, Math.min(W - rx - 24, x + w / 2 + (o.dx || 0))); lvScribble(cx, y - size * 0.36, rx, size * 0.39 + 8, pr(t, t0 + 0.55, 0.65), CUR_TH.acc === CUR_TH.fg ? ORANGE : CUR_TH.acc, 8, o.seed || 1); hit(t0 + 0.65, 2.5); }
  return w;
}
// Línea con fosforito: la banda se pinta de izquierda a derecha y el texto aparece encima.
function lvHi(txt, x, y, size, t, t0) {
  ctx.save(); ctx.font = SERIF6(size); const w = ctx.measureText(txt).width; ctx.restore();
  const k = pr(t, t0, 0.45); if (k <= 0) return;
  const col = CUR_TH.acc; ctx.save(); ctx.fillStyle = col; ctx.beginPath();
  const x0 = x - 12, x1 = x0 + (w + 24) * ease(k), top = y - size * 0.78, bot = y + size * 0.2;
  ctx.moveTo(x0, top + 6); ctx.lineTo(x1, top); ctx.lineTo(x1 + 4, bot - 4); ctx.lineTo(x0 - 2, bot); ctx.closePath(); ctx.fill(); ctx.restore();
  text(txt, x, y, SERIF6(size), on(col), { alpha: clamp(k * 2.2) });
}
// Titular: primera parte en el color del texto; la segunda, con fosforito.
function lvL2(a, b, y, size, t, t0) {
  ctx.save(); ctx.font = SERIF6(size); const la = wrap(a, CW), lb = wrap(b, CW - 30); ctx.restore(); let yy = y, j = 0;
  for (const l of la) { up(l, M, yy, SERIF6(size), null, t, t0 + j++ * 0.12); yy += size * 1.12; }
  for (const l of lb) { lvHi(l, M, yy, size, t, t0 + 0.2 + j++ * 0.22); yy += size * 1.12; }
  return yy - size * 1.12;
}
// Sello de goma: doble filete, tinta gastada; cae grande y se queda torcido.
function lvStamp(txt, x, y, rot, t, t0, right = false, size = 22, col) {
  const k = pr(t, t0, 0.3); if (k <= 0) return; hit(t0 + 0.28, 4); col = col || (CUR_TH.acc === CREAM ? INKC : ORANGE);
  ctx.save(); ctx.font = '700 ' + size + 'px ' + MONO; try { ctx.letterSpacing = (size * 0.16) + 'px'; } catch {}
  const label = UP(txt), w = ctx.measureText(label).width + size * 1.8, hh = size * 2.5, s = 1 + (1 - ease(k)) * 0.9;
  ctx.translate(right ? x - w / 2 : x + w / 2, y); ctx.rotate(rot * Math.PI / 180); ctx.scale(s, s); ctx.globalAlpha *= clamp(k * 3) * 0.95;
  ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-w / 2, -hh / 2, w, hh, 10); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(-w / 2 + 7, -hh / 2 + 7, w - 14, hh - 14, 6); ctx.stroke();
  ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(label, 0, 2);
  ctx.fillStyle = CUR_TH.bg; for (let j = 0; j < 40; j++) { ctx.globalAlpha = 0.5; ctx.fillRect((rnd(j, 21) - 0.5) * w, (rnd(j, 22) - 0.5) * hh, 2 + rnd(j, 23) * 4, 2 + rnd(j, 24) * 3); } // tinta gastada
  ctx.restore();
}
function lvStampW(txt, size = 22) { ctx.save(); ctx.font = '700 ' + size + 'px ' + MONO; try { ctx.letterSpacing = (size * 0.16) + 'px'; } catch {} const w = ctx.measureText(UP(txt)).width + size * 1.8; ctx.restore(); return w; }
// Garabatos del margen: ✓, estrellas, flechas y cruces, muy suaves, flotando.
function doodle(kind, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (kind === 0) { ctx.moveTo(-s * 0.4, 0); ctx.lineTo(-s * 0.1, s * 0.3); ctx.lineTo(s * 0.45, -s * 0.35); }
  else if (kind === 1) { for (let j = 0; j <= 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? s * 0.22 : s * 0.5; j ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } }
  else if (kind === 2) { ctx.moveTo(-s * 0.5, s * 0.2); ctx.quadraticCurveTo(0, -s * 0.5, s * 0.5, 0); ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.2, -s * 0.12); ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.3, s * 0.25); }
  else { ctx.moveTo(-s * 0.3, -s * 0.3); ctx.lineTo(s * 0.3, s * 0.3); ctx.moveTo(s * 0.3, -s * 0.3); ctx.lineTo(-s * 0.3, s * 0.3); }
  ctx.stroke(); ctx.restore();
}
function liveBack(th, c, t) {
  ctx.fillStyle = th.bg; ctx.fillRect(-40, -40, W + 80, FH + 80);
  const i = CARDS.indexOf(c), clock = CLOCK;
  // Pauta y margen de cuaderno.
  ctx.save(); ctx.globalAlpha = 0.09 * rise(t, 0, 0.6); ctx.strokeStyle = th.fg; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let y = 232; y < FH - 60; y += 64) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); } ctx.stroke(); ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = th.acc === CREAM ? INKC : ORANGE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(M - 34, 0); ctx.lineTo(M - 34, FH * rise(t, 0, 0.9)); ctx.stroke(); ctx.restore();
  // Agujeros de anilla en el borde izquierdo.
  for (let y = 300; y < FH - 200; y += 260) { ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = th.fg; ctx.beginPath(); ctx.arc(26, y, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  for (let j = 0; j < 9; j++) {
    const x = 120 + rnd(j + i * 9, 31) * (W - 200), y0 = 260 + rnd(j + i * 9, 32) * (FH - 520), y = y0 + Math.sin(clock * 0.7 + j * 1.7) * 14, s = 34 + rnd(j, 33) * 40;
    ctx.save(); ctx.globalAlpha = (j % 3 ? 0.08 : 0.16) * rise(t, 0.3 + j * 0.05, 0.6); ctx.translate(x, y); ctx.rotate(Math.sin(clock * 0.5 + j) * 0.15); doodle(j % 4, 0, 0, s, j % 3 ? th.fg : th.acc); ctx.restore();
  }
}
// Marco: ocho casillas que se marcan con ✓ (la barra de historias), cabecera y pie con la fuente.
function liveFrame(th, i, t, c) {
  const n = CARDS.length, bs = 34, gap = 14;
  for (let s = 0; s < n; s++) {
    const x = M + s * (bs + gap), y = 58;
    ctx.save(); ctx.strokeStyle = th.fg; ctx.globalAlpha = s <= i ? 0.9 : 0.35; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, bs, bs); ctx.restore();
    if (s < i) lvCheck(x, y - 4, bs + 6, 1, th.fg, 5); else if (s === i) lvCheck(x, y - 4, bs + 6, clamp(t / c.dur), th.acc === CREAM ? INKC : ORANGE, 5);
  }
  mono(String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'), W - M, 84, 22, th.mute, { align: 'right', track: 0.16 });
  mono(c.head ? c.head() : 'Cardan School · Live', M, 152, 22, th.mute, { track: 0.2 });
  mono(D.live.label, W - M, 152, 22, th.mute, { align: 'right', track: 0.16 });
  const foot = c.foot || c.sources; let fy = 1832;
  if (c.www) [].concat(c.www).reverse().forEach((l) => { mono(l, M, fy, 21, th.acc === CREAM ? INKC : th.acc, { track: 0.12, weight: 700 }); fy -= 34; });
  [...foot].reverse().forEach((l) => { mono(l, M, fy, 21, th.mute, { track: 0.12 }); fy -= 32; });
  const mk = imgs[th.mark]; if (mk) ctx.drawImage(mk, W - M - 52, 1832 - 40, 52, 52);
}
// Transición: la hoja anterior se arranca hacia arriba, con el borde dentado.
function liveWipe(i, t) {
  const prev = CARDS[i - 1]; if (!prev || t > 0.62) return;
  const off = FH * ease(pr(t, 0.04, 0.55)), yb = FH - off, tooth = 34, th = TH[prev.theme];
  ctx.save(); ctx.fillStyle = th.bg; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(W + 10, -10); ctx.lineTo(W + 10, yb);
  for (let j = 0, x = W; x >= -tooth; j++, x -= tooth) ctx.lineTo(x - tooth / 2, yb + (j % 2 ? 18 : -6) + rnd(j, 41) * 10);
  ctx.closePath(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fill(); ctx.restore();
}
const EDITION_SKIN = { back: liveBack, frame: liveFrame, wipe: liveWipe };
// El panel (tecla P): lo que no aplica a esta edición, fuera (gimbal, nombres de proyectos, consumo y formato).
for (const id of ['vGimbal', 'vNames', 'vCost', 'vFormat']) {
  const el = document.getElementById(id); if (!el) continue; el.style.display = 'none';
  const lb = document.querySelector('label[for="' + id + '"]'); if (lb) lb.style.display = 'none';
}
