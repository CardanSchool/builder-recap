// ---------- Edición Live · Nivel, personajes y tarjetas ----------
// El resumen del AI Product Engineer Path · Live de cada alumno. Sus cifras las calcula la web de Cardan School (repo
// del curso) con la sesión del alumno: solo recuentos, nada de sus respuestas ni de sus dudas. Estilo: style-live.js.
// Fórmula del nivel y umbrales de los personajes, provisionales (2026-12-04).
// Datos (window.RECAP): { edition: 'live', year, lang?, user (nombre de pila), options: { hours: 'ambas' | 'directo',
//   cmp: 'arriba' | 'si' | 'no' } (los elige admin en el Live), live: { label, weeks, hour (hora del directo),
//   hoursPer, liveHours, totalHours, sessions: [[día, mes]], attended: [i], recordings: [i] }, courses: [{ name, videos: [hechos, total],
//   ex: [hechos, total] }], videoHours (null si no hay duraciones), questions: { asked, resolved },
//   quiz: { answered, firstTry (0-1) }, exams: { taken, avg, best, podium }, sense: { answered, bestStreak },
//   rhythm: { peakHour, day, activeDays, hours: [24] }, cohort: { people, exAvg, exP90, examAvg },
//   learn: { sessions: [{ course, title, concepts: [..], built: [trainings entregados], commands: [..] }], tools: [..],
//     layers: [{ name, detail }] } } — lo aprendido: solo las sesiones que hizo, con su temario (desde la 0.4.0).
// `options` y `cohort` siguen llegando, pero desde la 0.4.0 ninguna tarjeta los usa.
const SPIN = { dur: 1, turns: 1 };
const LV = D.live, CO = D.courses, QZ = D.quiz, EXM = D.exams, SEN = D.sense, RY = D.rhythm, COH = D.cohort, DQ = D.questions;
const sumc = (f) => CO.reduce((a, c) => a + f(c), 0);
const vidDone = sumc((c) => c.videos[0]), vidTot = sumc((c) => c.videos[1]), exDone = sumc((c) => c.ex[0]), exTot = sumc((c) => c.ex[1]);
const part = (a, b) => (b ? a / b : 0);
const hasExam = EXM.taken > 0;
const coursesFull = CO.filter((c) => c.videos[1] && c.videos[0] >= c.videos[1] && c.ex[0] >= c.ex[1]).length;
const att = LV.attended.length, tot = LV.sessions.length;
// Horas reales de los directos (el taller y el Demo Day duran más); sin ellas, una media por directo.
const liveH = LV.liveHours ?? Math.round(att * LV.hoursPer);
const cap = (v, max) => clamp(v / max);
const AXES = [
  { k: tl('lv.ax.learn'), v: 70 * part(vidDone, vidTot) + 30 * part(coursesFull, CO.length) },
  { k: tl('lv.ax.practice'), v: 45 * part(exDone, exTot) + 25 * QZ.firstTry + 30 * (hasExam ? cap(EXM.avg, 10) : 0) },
  { k: tl('lv.ax.join'), v: 50 * part(att, tot) + 25 * cap(DQ.asked, 8) + 25 * cap(SEN.bestStreak, 21) },
].map((a) => ({ ...a, v: Math.round(a.v) }));
const LEVELS = tl('lvl');
const score = AXES.reduce((a, x) => a + x.v, 0) / AXES.length;
const level = score >= 75 ? 3 : score >= 50 ? 2 : score >= 25 ? 1 : 0;
const peak = RY.peakHour;
// Personajes: el primero que se cumple es el titular; los demás que se cumplan son pegatinas. Nombres sin género.
const ARCH = [
  { id: 'completo', a: tl('lv.arch.completo'), b: tl('lv.c.completo'), ok: CO.length > 0 && coursesFull === CO.length },
  { id: 'trainings', a: tl('lv.arch.trainings'), b: tl('lv.c.trainings', exDone), ok: part(exDone, exTot) >= 0.8 },
  { id: 'nota', a: tl('lv.arch.nota'), b: tl('lv.c.nota', hasExam ? n1(EXM.avg) : ''), ok: EXM.taken >= 2 && EXM.avg >= 9 },
  { id: 'fila', a: tl('lv.arch.fila'), b: tl('lv.c.fila', att, tot), ok: part(att, tot) >= 0.9 },
  { id: 'dudas', a: tl('lv.arch.dudas'), b: tl('lv.c.dudas', DQ.asked), ok: DQ.asked >= 8 },
  { id: 'maraton', a: tl('arch.maraton'), b: tl('lv.c.maraton', SEN.bestStreak), ok: SEN.bestStreak >= 14 },
  { id: 'directo', a: tl('lv.arch.directo'), b: tl('lv.c.directo'), ok: peak === LV.hour },
  { id: 'noche', a: tl('arch.noche'), b: tl('quiet'), ok: peak >= 22 || peak < 5 },
  { id: 'primera', a: tl('arch.primera'), b: tl('early'), ok: peak >= 5 && peak < 10 },
  { id: 'base', a: tl('arch.base'), b: tl('pieceByPiece'), ok: true },
];
const archNow = () => (S.arch !== 'auto' && ARCH.find((x) => x.id === S.arch)) || ARCH.find((x) => x.ok);
const who = () => (S.user ? S.user + ' · ' : '');
const L2LIVE = Object.fromEntries(ARCH.map((x) => [x.id, tl('lv.l2.' + x.id)]));

// ---------- Tarjetas ----------
function up(txt, x, y, font, color, t, t0, o) { _upText(txt, x, y, font, color === 'ACC' ? CUR_TH.acc : color || CUR_TH.fg, t, t0, o); }
function wk(txt, y, t, t0) { ctx.save(); ctx.font = '400 36px ' + SANS; const ls = wrap(txt, CW); ctx.restore(); ls.forEach((l, j) => up(l, M, y + j * 48, '400 36px ' + SANS, mixc(CUR_TH.fg, CUR_TH.bg, 0.18), t, t0 + j * 0.08)); return y + (ls.length - 1) * 48; }
// Casillas en fila con ✓ (los trainings de un curso, las semanas del Live…).
function boxRow(n, done, x, y, bs, gap, t, t0, th, col) {
  for (let s = 0; s < n; s++) {
    const xx = x + s * (bs + gap), a = rise(t, t0 + s * 0.02, 0.3);
    ctx.save(); ctx.globalAlpha *= a * (s < done ? 0.9 : 0.4); ctx.strokeStyle = th.fg; ctx.lineWidth = 2.5; ctx.strokeRect(xx, y, bs, bs); ctx.restore();
    if (s < done) { lvCheck(xx, y - bs * 0.12, bs * 1.15, pr(t, t0 + 0.2 + s * 0.06, 0.25), col || th.fg, Math.max(3, bs * 0.13)); if (s === done - 1) hit(t0 + 0.45 + s * 0.06, 2); }
  }
}
const ACCD = () => (CUR_TH.acc === CREAM ? INKC : ORANGE); // el color del rotulador sobre el fondo de la tarjeta
// Lo aprendido (D.learn): las sesiones que hizo, en el orden del Path, con su temario. Sin D.learn, esas tarjetas no salen.
const LN = (() => {
  const s = (D.learn && D.learn.sessions) || [];
  return { sessions: s, concepts: [...new Set(s.flatMap((x) => x.concepts))], built: s.flatMap((x) => x.built), commands: [...new Set(s.flatMap((x) => x.commands || []))], layers: (D.learn && D.learn.layers) || [], tools: (D.learn && D.learn.tools) || [], first: s[0], last: s.at(-1) };
})();
const TOOLSET = new Set(LN.tools);
// Texto serif partido en líneas, escrito de arriba abajo. Devuelve la y de la última línea.
function lnLines(txt, y, size, t, t0, color, maxW = CW) {
  ctx.save(); ctx.font = SERIF6(size); const ls = wrap(txt, maxW); ctx.restore();
  ls.forEach((l, j) => up(l, M, y + j * size * 1.08, SERIF6(size), color, t, t0 + j * 0.12));
  return y + (ls.length - 1) * size * 1.08;
}
// Rótulo mono en una línea: baja de tamaño hasta caber (nombres de curso largos).
function lnMono(txt, x, y, size, color, maxW, o = {}) {
  let sz = size; ctx.save(); for (; sz > 13; sz -= 1) { ctx.font = (o.weight || 400) + ' ' + sz + 'px ' + MONO; try { ctx.letterSpacing = (sz * 0.18) + 'px'; } catch {} if (ctx.measureText(UP(txt)).width <= maxW) break; } ctx.restore();
  mono(txt, x, y, sz, color, o);
}
// Texto sans recortado con «…» si no cabe.
function lnFit(txt, maxW, font) { ctx.save(); ctx.font = font; let s = txt; while (s.length > 4 && ctx.measureText(s).width > maxW) s = s.slice(0, -2); ctx.restore(); return s === txt ? s : s.trimEnd() + '…'; }
// Curva suave hacia la derecha; la punta sigue la dirección de la curva y sale cuando el trazo llega al final.
function lnArrow(x, y0, y1, k, col) {
  if (k <= 0) return; const e = ease(k), cx = x + 110, cy = (y0 + y1) / 2;
  const P = (u) => [(1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * x, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let s = 0; s <= 40; s++) { const [px, py] = P((s / 40) * e); s ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.stroke();
  if (e > 0.9) {
    const [ex, ey] = P(e), dx = 2 * (1 - e) * (cx - x) + 2 * e * (x - cx), dy = 2 * (1 - e) * (cy - y0) + 2 * e * (y1 - cy), a = Math.atan2(dy, dx), L = 40 * clamp((e - 0.9) / 0.1);
    ctx.beginPath(); ctx.moveTo(ex + Math.cos(a + Math.PI - 0.5) * L, ey + Math.sin(a + Math.PI - 0.5) * L); ctx.lineTo(ex, ey); ctx.lineTo(ex + Math.cos(a + Math.PI + 0.5) * L, ey + Math.sin(a + Math.PI + 0.5) * L); ctx.stroke();
  }
  ctx.restore();
}
// Sello de goma con una cifra serif grande: doble filete ajustado a la cifra, cae y se queda torcido, tinta gastada.
function lnSeal(txt, x, y, t, t0) {
  const k = pr(t, t0, 0.3); if (k <= 0) return; hit(t0 + 0.28, 10); const col = ACCD(), fs = 330;
  ctx.save(); ctx.font = SERIF6(fs); const tw = ctx.measureText(txt).width, w = tw + 110, h = fs * 0.95, s = 1 + (1 - ease(k)) * 0.9;
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-6 * Math.PI / 180); ctx.scale(s, s); ctx.globalAlpha *= clamp(k * 3) * 0.95;
  ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 22); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 12); ctx.stroke();
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(txt, 0, fs * 0.36);
  ctx.fillStyle = CUR_TH.bg; for (let j = 0; j < 90; j++) { ctx.globalAlpha = 0.55; ctx.fillRect((rnd(j, 81) - 0.5) * w, (rnd(j, 82) - 0.5) * h, 3 + rnd(j, 83) * 6, 2 + rnd(j, 84) * 4); }
  ctx.restore();
}
const lnCache = {}; // maqueta de la pared de conceptos, por número de conceptos

const CARDS = [
  { id: 'portada', dur: 5.2, sources: [tl('c0.tap')], www: 'www.cardanschool.com', draw(t, th) {
    dotLabel(who() + 'Builder Recap · Live', 312, th, t);
    const w = lvNum(String(LV.weeks), String(LV.weeks), M, 860, 640, th.fg, t, 0.2, { seed: 2 });
    up(tl('lv.weeks'), M + w + 70, 860, SERIF6(150), 'ACC', t, 0.9);
    const bs = 70, gap = (CW - LV.weeks * bs) / (LV.weeks - 1);
    boxRow(LV.weeks, LV.weeks, M, 990, bs, gap, t, 1.1, th, th.acc);
    for (let s = 0; s < LV.weeks; s++) mono(tl('lv.week', s + 1), M + s * (bs + gap) + bs / 2, 1100, 18, th.mute, { align: 'center', track: 0.06, alpha: rise(t, 1.2) });
    const e = lvL2(tl('lv.ln.cover.a'), tl('lv.ln.cover.b'), 1290, 100, t, 1.9);
    wk(tl('lv.ln.cover.wk'), e + 92, t, 2.4);
  } },

  // De dónde vienes: la primera sesión del Path que hiciste y la última, con un training de cada una.
  { id: 'vienes', dur: 7.2, sources: [tl('lv.ln.src.done')], skip: () => !LN.first, draw(t, th) {
    dotLabel(tl('lv.ln.from.lbl'), 312, th, t);
    const f = LN.first, l = LN.last, two = LN.sessions.length > 1, pen = ACCD();
    if (!f) return;
    lnMono(tl('lv.ln.from.from', f.course), M, 430, 22, th.mute, CW, { alpha: rise(t, 0.2) });
    let y = lnLines(f.title + '.', 540, 96, t, 0.3, null);
    if (f.built[0]) { lvCheck(M - 6, y + 52, 44, pr(t, 1.0, 0.3), pen, 6); up(lnFit(f.built[0], CW - 70, '400 36px ' + SANS), M + 56, y + 92, '400 36px ' + SANS, mixc(th.fg, th.bg, 0.18), t, 1.0); y += 92; }
    if (!two) { wk(tl('lv.ln.from.one'), y + 140, t, 1.6); return; }
    const a0 = y + 70, a1 = a0 + 250;
    lnArrow(M + 40, a0, a1, pr(t, 1.5, 0.8), pen);
    mono(tl('lv.ln.from.mid', LV.weeks, LN.sessions.length - 2), M + 170, (a0 + a1) / 2 + 8, 22, th.mute, { alpha: rise(t, 1.8) });
    lnMono(tl('lv.ln.from.to', l.course), M, a1 + 100, 22, th.mute, CW, { alpha: rise(t, 2.3) });
    ctx.save(); ctx.font = SERIF6(96); const ls = wrap(l.title + '.', CW - 30); ctx.restore();
    let yy = a1 + 210; ls.forEach((ln, j) => { lvHi(ln, M, yy, 96, t, 2.5 + j * 0.25); yy += 96 * 1.12; }); yy -= 96 * 1.12;
    hit(2.6, 6);
    const lb = l.built.at(-1); if (lb) { lvCheck(M - 6, yy + 52, 44, pr(t, 3.2, 0.3), pen, 6); up(lnFit(lb, CW - 70, '400 36px ' + SANS), M + 56, yy + 92, '400 36px ' + SANS, mixc(th.fg, th.bg, 0.18), t, 3.2); yy += 92; }
    wk(tl('lv.ln.from.wk'), Math.min(yy + 130, 1700), t, 3.8);
  } },

  // Conceptos: la pared se llena, uno a uno, con los conceptos de tus sesiones; las herramientas, en color.
  { id: 'conceptos', dur: 7.8, sources: [tl('lv.ln.src.done')], skip: () => !LN.concepts.length, draw(t, th) {
    dotLabel(tl('lv.ln.concepts.lbl'), 312, th, t);
    const all = LN.concepts, n = all.length, T0 = 1.3, SPAN = Math.min(3.4, 0.25 + n * 0.045);
    const at = (j) => T0 + (n > 1 ? (j / (n - 1)) * SPAN : 0);
    const shown = all.filter((_, j) => t >= at(j)).length;
    const e = lvL2(tl('lv.ln.concepts.a', n0(n)), tl('lv.ln.concepts.b', LV.weeks), 440, 96, t, 0.2);
    const y0 = e + 90, y1 = 1730;
    // Maqueta de la pared: el mayor tamaño de letra con el que caben todos.
    const key = 'wall' + n;
    if (!lnCache[key]) {
      for (let fs = 44; fs >= 18; fs -= 2) {
        ctx.save(); ctx.font = '500 ' + fs + 'px ' + SANS; const ph = fs * 0.62, hh = fs * 1.7, gap = fs * 0.32; let x = M, y = 0; const pos = [];
        for (const c of all) { const w = ctx.measureText(c).width + ph * 2; if (x + w > W - M) { x = M; y += hh + gap; } pos.push([x, y, w]); x += w + gap; }
        ctx.restore(); if (y + hh <= y1 - y0 || fs === 18) { lnCache[key] = { fs, hh, pos }; break; }
      }
    }
    const { fs, hh, pos } = lnCache[key];
    all.forEach((c, j) => {
      const k = pr(t, at(j), 0.28); if (k <= 0) return; const [x, y, w] = pos[j], tool = TOOLSET.has(c), s = 1 + (1 - ease(k)) * 0.5, r = (rnd(j, 51) - 0.5) * 0.06;
      ctx.save(); ctx.translate(x + w / 2, y0 + y + hh / 2); ctx.rotate(r); ctx.scale(s, s); ctx.globalAlpha *= clamp(k * 2.5);
      ctx.beginPath(); ctx.roundRect(-w / 2, -hh / 2, w, hh, hh / 2);
      if (tool) { ctx.fillStyle = th.acc; ctx.fill(); } else { ctx.strokeStyle = th.fg; ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.font = '500 ' + fs + 'px ' + SANS; ctx.fillStyle = tool ? on(th.acc) : th.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c, 0, 2);
      ctx.restore();
      if (j % 6 === 0) hit(at(j) + 0.1, 1);
    });
    if (LN.tools.length) { const la = rise(t, T0 + SPAN + 0.3); ctx.save(); ctx.globalAlpha *= la; ctx.fillStyle = th.acc; ctx.beginPath(); ctx.roundRect(M, 1762, 44, 26, 13); ctx.fill(); ctx.restore(); mono(tl('lv.ln.concepts.tool'), M + 58, 1784, 18, th.mute, { alpha: la }); }
  } },

  // Capa a capa: las capas de un producto que ya sabes montar caen una encima de otra.
  { id: 'capas', dur: 7.4, sources: [tl('lv.ln.src.done')], skip: () => !LN.layers.length, draw(t, th) {
    dotLabel(tl('lv.ln.layers.lbl'), 312, th, t);
    const L = LN.layers, n = L.length, all = n >= 9;
    const e = lvL2(tl('lv.ln.layers.a'), all ? tl('lv.ln.layers.all') : n === 1 ? tl('lv.ln.layers.one') : tl('lv.ln.layers.b', n), 440, 96, t, 0.2);
    const top = e + 90, bot = 1720, gap = 12, hb = Math.min(118, (bot - top - (n - 1) * gap) / n);
    L.forEach((l, j) => {
      const t0 = 1.1 + j * Math.min(0.38, 3.2 / n), k = ease(pr(t, t0, 0.45)); if (k <= 0) return;
      const yT = bot - (j + 1) * hb - j * gap, y = yT - (1 - k) * 700, inset = (j % 3) * 14, x = M + inset, w = CW - inset * 2 + (j % 2 ? -10 : 0), r = (rnd(j, 71) - 0.5) * 0.025;
      const fill = j % 2 ? th.acc : th.fg, ink = on(fill); let nameW = 0;
      ctx.save(); ctx.translate(x + w / 2, y + hb / 2); ctx.rotate(r * (1 + (1 - k) * 6)); ctx.globalAlpha *= clamp(k * 3);
      ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(-w / 2, -hb / 2, w, hb, 10); ctx.fill();
      const fs = Math.min(52, hb * 0.46);
      ctx.font = SERIF6(fs); ctx.fillStyle = ink; ctx.textBaseline = 'middle'; ctx.fillText(l.name, -w / 2 + 34, 2); nameW = ctx.measureText(l.name).width;
      ctx.restore();
      if (hb > 70 && nameW + 34 + l.detail.length * 17 * 0.8 + 60 < w) mono(l.detail, x + w - 30, y + hb / 2 + 7, 17, ink, { align: 'right', alpha: clamp(k * 3) * 0.75 });
      hit(t0 + 0.42, 3);
    });
  } },
  // Construiste: tus trainings entregados pasan como los créditos de una peli.
  { id: 'construiste', dur: 8.4, sources: [tl('lv.ln.src.built')], skip: () => !LN.built.length, draw(t, th) {
    dotLabel(tl('lv.ln.built.lbl'), 312, th, t);
    const list = LN.built, n = list.length, pen = ACCD();
    const e = lvL2(n === 1 ? tl('lv.ln.built.a1') : tl('lv.ln.built.a', n0(n)), tl('lv.ln.built.b'), 440, 96, t, 0.2);
    const y0 = e + 80, y1 = 1730, rh = 70, total = n * rh, vis = y1 - y0, over = Math.max(0, total - vis);
    const sk = pr(t, 2.0, this.anim - 2.6), off = over * (sk < 0.5 ? 2 * sk * sk : 1 - Math.pow(-2 * sk + 2, 2) / 2);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0 - 10, W, vis + 10); ctx.clip();
    list.forEach((b, j) => {
      const y = y0 + 50 + j * rh - off; if (y < y0 - rh || y > y1 + rh) return;
      const k = Math.min(pr(t, 1.2 + j * 0.12, 0.25), clamp((y1 - 60 - y) / 50)); lvCheck(M - 4, y - 40, 46, k, pen, 6);
      text(lnFit(b, CW - 70, '400 38px ' + SANS), M + 60, y, '400 38px ' + SANS, th.fg, { alpha: rise(t, 1.0 + Math.min(j, 8) * 0.06, 0.4) });
    });
    ctx.restore();
    // Fundidos arriba y abajo para que la lista entre y salga.
    if (over) for (const [ya, dir] of [[y0 - 10, 1], [y1, -1]]) { const g = ctx.createLinearGradient(0, ya, 0, ya + dir * 90); g.addColorStop(0, th.bg); g.addColorStop(1, th.bg + '00'); ctx.fillStyle = g; ctx.fillRect(0, dir > 0 ? ya : ya - 90, W, 90); }
    if (over) hit(2.2, 2);
  } },

  // Tu terminal: los comandos de las chuletas de tus sesiones se escriben solos; al final, la terminal los cuenta.
  { id: 'terminal', dur: 7.6, sources: [tl('lv.ln.src.cmds')], skip: () => !LN.commands.length, draw(t, th) {
    dotLabel(tl('lv.ln.term.lbl'), 312, th, t);
    const list = LN.commands, n = list.length, T0 = 1.0, SPAN = Math.min(3.8, 0.6 + n * 0.07), dt = n > 1 ? SPAN / n : SPAN;
    const shown = list.filter((_, j) => t >= T0 + j * dt).length;
    const e = lvL2(tl('lv.ln.term.a'), tl('lv.ln.term.b'), 440, 96, t, 0.2);
    const tEnd = T0 + SPAN + 0.4, tq = 'history | wc -l', qk = clamp((t - tEnd) / 0.6), out = t >= tEnd + 0.8;
    const bx = M - 10, by = e + 70, bw = CW + 20, bh = 1730 - by, k = ease(pr(t, 0.9, 0.5));
    ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = '#12100E'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = '#2A2521'; ctx.beginPath(); ctx.roundRect(bx, by, bw, 56, [18, 18, 0, 0]); ctx.fill();
    ['#E8824D', '#A3988F', '#5A524C'].forEach((c, j) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx + 34 + j * 30, by + 28, 9, 0, Math.PI * 2); ctx.fill(); }); ctx.restore();
    mono(tl('lv.ln.term.win', S.user || D.user || ''), bx + bw / 2, by + 36, 16, '#A3988F', { align: 'center', alpha: k });
    const lh = 50, rows = Math.floor((bh - 100) / lh) - (qk > 0 ? 4 : 0), first = Math.max(0, shown - rows);
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by + 60, bw, bh - 60); ctx.clip();
    for (let j = first; j < Math.min(n, first + rows); j++) {
      const y = by + 110 + (j - first) * lh, typed = clamp((t - (T0 + j * dt)) / Math.max(0.12, dt * 0.8)); if (typed <= 0) continue;
      const cmd = list[j], txt = cmd.slice(0, Math.ceil(cmd.length * typed));
      mono('$', bx + 30, y, 28, ORANGE, { raw: true, track: 0, weight: 700 });
      mono(txt, bx + 66, y, 28, '#F2EDE6', { raw: true, track: 0 });
      if (typed < 1 || j === shown - 1) { ctx.save(); ctx.font = '400 28px ' + MONO; const cw = ctx.measureText(txt).width; ctx.restore(); if (Math.floor(t * 3) % 2 || typed < 1) rect(bx + 72 + cw, y - 24, 15, 30, '#F2EDE6', 0.85); }
      if (j % 4 === 0) hit(T0 + j * dt + 0.05, 0.8);
    }
    // Al final, la terminal cuenta tus comandos.
    if (qk > 0) {
      const y = by + 110 + Math.min(n, rows) * lh, txt = tq.slice(0, Math.ceil(tq.length * qk));
      mono('$', bx + 30, y, 28, ORANGE, { raw: true, track: 0, weight: 700 }); mono(txt, bx + 66, y, 28, '#F2EDE6', { raw: true, track: 0 });
      if (out) { const k2 = ease(pr(t, tEnd + 0.8, 0.4)); mono(n0(n), bx + 30, y + 150, 140, ORANGE, { raw: true, track: 0, weight: 700, alpha: k2 }); mono(tl('lv.ln.term.out'), bx + 30 + (String(n).length * 86) + 40, y + 150, 28, '#A3988F', { raw: true, track: 0, alpha: k2 }); hit(tEnd + 0.85, 8); }
    }
    ctx.restore();
  } },
  // Tu caja: la cifra cae como un sello y cada herramienta, como una pegatina.
  { id: 'caja', dur: 6.8, sources: [tl('lv.ln.src.done')], skip: () => !LN.tools.length, draw(t, th) {
    dotLabel(tl('lv.ln.tools.lbl'), 312, th, t);
    const list = LN.tools, n = list.length;
    lnSeal(n0(n), M, 390, t, 0.3);
    const e = lvL2(n === 1 ? tl('lv.ln.tools.a1') : tl('lv.ln.tools.a'), tl('lv.ln.tools.b'), 900, 80, t, 0.8);
    const size = n > 12 ? 30 : 34, hh = size * 2.5 + 40; let x = M + 6, y = e + 120 + hh / 2;
    list.forEach((tool, j) => {
      const w = lvStampW(tool, size); if (x + w > W - M) { x = M + 6 + (rnd(j, 61) * 30); y += hh; }
      const col = j % 3 === 1 ? (CUR_TH.acc === CREAM ? INKC : ORANGE) : CUR_TH.fg;
      lvStamp(tool, x, y + (rnd(j, 62) - 0.5) * 14, (rnd(j, 63) - 0.5) * 12, t, 1.3 + j * Math.min(0.2, 3 / n), false, size, col);
      x += w + 22;
    });
  } },
  // En números: las cifras de la 0.3.0 (clases, cursos, trainings, exámenes y ritmo), juntas en una tarjeta.
  { id: 'numeros', dur: 7.2, sources: [tl('lv.ln.src.nums')], draw(t, th) {
    dotLabel(tl('lv.ln.nums.lbl'), 312, th, t);
    const e = lvL2(tl('lv.ln.nums.a'), tl('lv.ln.nums.b'), 440, 96, t, 0.2);
    const ft = Math.round(QZ.firstTry * 100);
    // Solo las cifras que dejan bien a la persona: las flojas no salen.
    const cells = [
      [n0(liveH), 'h', tl('lv.ln.n.hours'), liveH > 0], [att + '/' + tot, '', tl('lv.ln.n.live'), att / Math.max(1, tot) >= 0.5],
      [n0(vidDone), '', tl('lv.ln.n.videos'), vidDone > 0], [n0(exDone), '', tl('lv.ln.n.trainings'), exDone > 0],
      [hasExam ? n1(EXM.avg) : '', '', tl('lv.ln.n.grade'), hasExam && EXM.avg >= 7], [ft + '', '%', tl('lv.ln.n.first'), QZ.firstTry >= 0.7],
      [n0(SEN.bestStreak), '', tl('lv.ln.n.streak'), SEN.bestStreak >= 3], [peak + ':00', '', tl('lv.ln.n.peak'), true],
    ].filter((c) => c[3]);
    const y0 = e + 90, ch = Math.min(300, (1720 - y0) / Math.ceil(cells.length / 2)), cw2 = CW / 2;
    cells.forEach(([v, unit, label], j) => {
      const x = M + (j % 2) * cw2, y = y0 + Math.floor(j / 2) * ch, t0 = 1.0 + j * 0.22, a = rise(t, t0, 0.4);
      rect(x, y, (cw2 - 30) * ease(pr(t, t0 - 0.1, 0.5)), 2, th.fg);
      mono(label, x, y + 44, 18, th.mute, { alpha: a });
      const fs = Math.min(140, ch * 0.62); up(v, x, y + 50 + fs * 0.92, SERIF6(fs), null, t, t0 + 0.1);
      if (unit) { ctx.save(); ctx.font = SERIF6(fs); const w = ctx.measureText(v).width; ctx.restore(); up(unit, x + w + 8, y + 50 + fs * 0.92, SERIF6(fs * 0.5), 'ACC', t, t0 + 0.3); }
      hit(t0 + 0.3, 2);
    });
  } },
  { id: 'personaje', dur: 8.9, R: 3.6, sources: [tl('lv.c6.src')], draw(t, th, clock) {
    const a = archNow(), R = this.R;
    dotLabel(tl('lv.youWere'), 312, th, t);
    const names = ARCH.filter((x) => x.id !== 'base' && x.id !== a.id).map((x) => x.a);
    const cx = W - M - 210, cy = 640, sz = 400;
    if (t < R) { // Cardin piensa: se balancea cada vez más rápido mientras pasan los nombres
      const im = CARDIN_IMG.firma, sp = 2 + 10 * Math.pow(t / R, 2);
      if (im) { ctx.save(); ctx.globalAlpha *= rise(t, 0.1, 0.5); ctx.translate(cx, cy + Math.sin(clock * 3) * 10); ctx.rotate(Math.sin(t * sp) * 0.18); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore(); }
      for (let j = 0; j < 3; j++) { const k = (t * 1.6 + j / 3) % 1; ctx.save(); ctx.globalAlpha *= (1 - k) * rise(t, 0.4); ctx.fillStyle = th.acc; ctx.beginPath(); ctx.arc(cx + 150 + j * 34, cy - 230 - k * 40, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      const tick = Math.floor(Math.pow(t / R, 0.55) * 18);
      for (let j = 0; j < 3; j++) { const nm = names[(tick + j) % names.length]; ctx.save(); ctx.font = SERIF6(140); ctx.globalAlpha *= (0.22 + 0.22 * (2 - j) / 2) * rise(t, 0.3, 0.4); ctx.strokeStyle = th.fg; ctx.lineWidth = 1.8; ctx.strokeText(nm, M, 1040 + j * 160); ctx.restore(); }
      const n = 14, bs = (CW - 13 * 10) / 14, f = Math.pow(t / R, 1.3) * n; mono(tl('calc'), M, 1530, 20, th.mute);
      for (let s = 0; s < n; s++) { ctx.save(); ctx.globalAlpha *= 0.5; ctx.strokeStyle = th.fg; ctx.lineWidth = 2; ctx.strokeRect(M + s * (bs + 10), 1556, bs, bs); ctx.restore(); if (s < f) lvCheck(M + s * (bs + 10), 1552, bs * 1.1, clamp(f - s), s >= n - 2 ? th.acc : th.fg, 4); }
      return;
    }
    // Revelado: Cardin celebra (en su medalla crema) y el nombre se escribe.
    const im = CARDIN_IMG.celebra, k = ease(pr(t, R, 0.5));
    if (im) { ctx.save(); ctx.translate(cx, cy + (1 - k) * 120 + Math.sin(clock * 2.4) * 8); ctx.rotate((1 - k) * -0.4); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); ctx.globalAlpha *= clamp(k * 2);
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(0, 0, sz / 2 + 10, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = th.acc; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, sz / 2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore(); ctx.restore(); }
    ctx.save(); ctx.font = SERIF6(170); const ls = wrap(a.a + '.', CW + 20); ctx.restore();
    ls.forEach((l, j) => { const kk = pr(t, R + 0.2 + j * 0.25, 0.5); if (kk <= 0) return; ctx.save(); ctx.font = SERIF6(170); const lw = ctx.measureText(l).width; ctx.beginPath(); ctx.rect(M - 20, 1060 + j * 170 - 170, (lw + 60) * ease(kk), 220); ctx.clip(); ctx.fillStyle = th.fg; ctx.fillText(l, M, 1060 + j * 170); ctx.restore(); });
    hit(R + 0.3, 14);
    const ye = 1060 + (ls.length - 1) * 170;
    lvHi(a.b, M, ye + 110, 58, t, R + 0.9);
    wk(L2LIVE[a.id] || '', ye + 190, t, R + 1.2);
    const n = 14, bs = (CW - 13 * 10) / 14; mono(tl('lv.calc.done'), M, 1530, 20, th.mute);
    for (let s = 0; s < n; s++) { ctx.save(); ctx.globalAlpha *= 0.5; ctx.strokeStyle = th.fg; ctx.lineWidth = 2; ctx.strokeRect(M + s * (bs + 10), 1556, bs, bs); ctx.restore(); lvCheck(M + s * (bs + 10), 1552, bs * 1.1, 1, s >= n - 1 ? th.acc : th.fg, 4); }
  }, rumble(t) { return t < this.R ? 8 * Math.pow(t / this.R, 2.4) : 0; },
  over(t, th) { // confeti naranja y crema, como el que lanza Cardin
    const dt = t - this.R; if (dt < 0 || dt > 2.6) return;
    if (dt < 0.08) rect(0, 0, W, FH, ORANGE); else if (dt < 0.3) rect(0, 0, W, FH, CREAM, ((0.3 - dt) / 0.22) * 0.5);
    const cx = W - M - 210, cy = 640;
    for (let j = 0; j < 80; j++) {
      const ang = -Math.PI / 2 + (rnd(j, 1) - 0.5) * 2.6, sp = 700 + rnd(j, 2) * 1300, life = 1.4 + rnd(j, 3) * 1.2, p = dt / life; if (p >= 1) continue;
      const drag = 1 - Math.exp(-dt * 2.4), x = cx + Math.cos(ang) * sp * drag * 0.55, y = cy + Math.sin(ang) * sp * drag * 0.55 + 700 * dt * dt, s = 10 + rnd(j, 4) * 20;
      ctx.save(); ctx.translate(x, y); ctx.rotate(dt * (rnd(j, 5) - 0.5) * 16); ctx.globalAlpha = 1 - Math.pow(p, 3); ctx.fillStyle = [ORANGE, CREAM, ORANGE, '#F2C9A8'][j % 4];
      ctx.fillRect(-s / 2, -s * 0.22, s, s * 0.44); ctx.restore();
    }
  } },
  { id: 'carta', dur: 10, head: () => who() + tl('lv.profile'), foot: ['AI Product Engineer Path · Live'], www: 'www.cardanschool.com', draw(t, th, clock) {
    // La carta: papel crema, doble filete, tu nombre, tu personaje, tus cifras y la firma de Cardin. No es el diploma
    // (ese está en Mi cuenta): no lleva código ni la palabra certificado.
    const a = archNow(), k = pr(t, 0.1, 0.6), e = ease(k), cw = 928, ch = 1240, P = 64, INK = INKC, MUT = '#6B6560';
    const f = (d0, dur = 0.45) => ease(pr(t, 0.2 + d0, dur)); hit(0.55, 12);
    ctx.save(); ctx.translate(W / 2, 236 + ch / 2); ctx.rotate(((1 - e) * 8 - 1.4) * Math.PI / 180); const sc = Math.max(0.02, e) * (1.2 - 0.2 * e); ctx.scale(sc, sc); ctx.translate(-cw / 2, -ch / 2);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; ctx.fillStyle = CREAM; ctx.fillRect(0, 0, cw, ch); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(22, 22, cw - 44, ch - 44); ctx.lineWidth = 1.2; ctx.strokeRect(32, 32, cw - 64, ch - 64);
    for (const [x, y] of [[32, 32], [cw - 32, 32], [32, ch - 32], [cw - 32, ch - 32]]) { ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); }
    const C = cw / 2, ctr = { align: 'center' };
    mono('Cardan School · AI Product Engineer Path', C, 110, 18, MUT, { ...ctr, track: 0.16, alpha: f(0.3) });
    text(tl('lv.card.title'), C, 200, SERIF6(68), INK, { ...ctr, alpha: f(0.4) });
    mono(tl('lv.card.when', LV.label, LV.weeks), C, 248, 17, MUT, { ...ctr, track: 0.14, alpha: f(0.45) });
    const nm = S.user || D.user || tl('lv.card.noname'), ns = fitS(nm, cw - 2 * P, 112);
    { const kk = pr(t, 0.9, 0.6); ctx.save(); ctx.font = SERIF6(ns); const lw = ctx.measureText(nm).width; ctx.beginPath(); ctx.rect(C - lw / 2 - 20, 300, (lw + 40) * ease(kk), 200); ctx.clip(); text(nm, C, 450, SERIF6(ns), INK, ctr); ctx.restore(); }
    rect(P + 60, 478, (cw - 2 * P - 120) * f(1.2, 0.6), 2, INK);
    mono(tl('lv.card.arch'), C, 548, 17, MUT, { ...ctr, track: 0.18, alpha: f(1.4) });
    text(a.a, C, 630, SERIF6(fitS(a.a, cw - 2 * P, 78)), ORANGE, { ...ctr, alpha: f(1.55) });
    text(a.b, C, 684, '400 30px ' + SANS, INK, { ...ctr, alpha: f(1.7) });
    rect(P, 730, (cw - 2 * P) * f(1.8), 1.5, INK);
    AXES.forEach((ax, j) => { const x = P + (j + 0.5) * ((cw - 2 * P) / 3), al = f(1.9 + j * 0.1); text(String(Math.round(ax.v * al)), x, 820, SERIF6(72), INK, { ...ctr, alpha: al }); mono(ax.k, x, 856, 16, MUT, { ...ctr, alpha: al }); });
    rect(P, 890, (cw - 2 * P) * f(2.1), 1.5, INK);
    [[tl('lv.c7.concepts'), n0(LN.concepts.length)], [tl('lv.c7.sessions'), n0(LN.sessions.length)], [tl('lv.c7.built'), n0(LN.built.length)], [tl('lv.c7.weeks'), n0(LV.weeks)]].forEach(([l, v], j) => { const x = P + (j + 0.5) * ((cw - 2 * P) / 4), al = f(2.2 + j * 0.1); mono(l, x, 942, 15, MUT, { ...ctr, alpha: al }); text(v, x, 996, SERIF6(48), INK, { ...ctr, alpha: al }); });
    // Firma de Cardin.
    const im = CARDIN_IMG.firma; if (im) { ctx.save(); ctx.globalAlpha *= f(2.5); ctx.drawImage(im, P + 10, 1030, 150, 150); ctx.restore(); }
    { const kk = ease(pr(t, 2.8, 0.7)); ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); for (let s = 0; s <= 40 * kk; s++) { const x = P + 190 + s * 5.5, y = 1120 + Math.sin(s * 0.7) * 14 * (1 - s / 60) - s * 0.6; s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }
    rect(P + 180, 1150, 240, 1.5, INK, f(2.7)); mono('Cardin', P + 180, 1180, 15, MUT, { alpha: f(2.7) });
    mono('www.cardanschool.com', cw - P, 1180, 15, INK, { align: 'right', weight: 700, alpha: f(2.9), raw: true, track: 0.06 });
    CUR_TH = { ...th, bg: CREAM, acc: INK }; lvStamp(LEVELS[level], cw - P - 30, 1060, -8, t, 3.3, true, 20, ORANGE); CUR_TH = th;
    ctx.restore();
    const also = ARCH.filter((x) => x.ok && x.id !== a.id && x.id !== 'base').slice(0, 3);
    let sx = M + 10, sy = 1580;
    also.forEach((x, j) => { const w = lvStampW(x.a, 19); if (sx + w > W - M) { sx = M + 30; sy += 90; } lvStamp(x.a, sx, sy + (j % 2) * 10, j % 2 ? 4 : -4, t, 3.7 + j * 0.25, false, 19, ORANGE); sx += w + 26; });
  } },
];
// Las tarjetas sin datos no salen (p. ej. sin `learn`).
for (let i = CARDS.length - 1; i >= 0; i--) if (CARDS[i].skip && CARDS[i].skip()) CARDS.splice(i, 1);
const LIVE_IDS = ['portada', 'vienes', 'conceptos', 'capas', 'construiste', 'terminal', 'caja', 'numeros', 'personaje', 'carta'];
function EDITION_NAMES() { return CARDS.map((c) => tl('lv.s.names')[LIVE_IDS.indexOf(c.id)]); } // share.js
// Ritmo: cada tarjeta se queda HOLD s más al acabar su animación (anim) y se pasa tocando; entonces sale «Toca para
// seguir» (Manu: iba rápido; 2026-12-09). La primera ya lo dice en el pie y la última se queda.
const HOLD = 3.5;
CARDS.forEach((c, i) => {
  c.anim = c.dur - 0.6; c.dur += HOLD;
  if (i === 0 || i === CARDS.length - 1) return;
  const d = c.draw;
  c.draw = function (t, th, clock) {
    d.call(this, t, th, clock);
    const k = pr(t, this.anim - 0.6, 0.4); if (k <= 0) return;
    mono(tl('lv.ln.tap'), W - M, 226, 20, ACCD(), { align: 'right', weight: 700, track: 0.14, alpha: k * (0.55 + 0.45 * Math.sin(clock * 4)) });
  };
});
const FX_LEVELS = CARDS.map((_, i) => (i >= CARDS.length - 2 ? 2 : 1));
const THEMES = CARDS.map((_, i) => (i >= CARDS.length - 2 ? 'ink' : i % 2 ? 'orange' : 'ink'));
const MINIS = [], EARN = [];
const CAP_DATA = () => ({ concepts: n0(LN.concepts.length), sessions: n0(LN.sessions.length), built: n0(LN.built.length), name: archNow().a, tag: archNow().b, videos: n0(vidDone), trainings: n0(exDone), att, weeks: LV.weeks });
const CAPTION_LI = () => tl('lv.cap', CAP_DATA());
const CAPTION = CAPTION_LI;

// La tarjeta «Resumen» de la hoja de compartir, versión Live (share.js la usa en lugar de la de Claude Code).
function EDITION_SUMMARY(w, hgt) {
  const k = document.createElement('canvas'); k.width = w; k.height = hgt; const c = k.getContext('2d');
  const [bg, fg, acc, mute] = SUMC[S.style] || SUMC.alterna, MM = 84, tall = hgt > w * 1.5, oy = tall ? 250 : 0;
  const mo = (t, x, y, size, col, o = {}) => { c.save(); c.font = (o.w || 400) + ' ' + size + 'px ' + MONO; try { c.letterSpacing = size * (o.tr ?? 0.16) + 'px'; } catch {} c.fillStyle = col; c.textAlign = o.al || 'left'; c.fillText(o.raw ? t : UP(t), x, y); c.restore(); };
  const se = (t, x, y, size, col) => { c.save(); c.font = '700 ' + size + 'px ' + SERIF; c.fillStyle = col; c.fillText(t, x, y); c.restore(); };
  const fitc = (t, maxW, size) => { c.save(); for (; size > 40; size -= 4) { c.font = '700 ' + size + 'px ' + SERIF; if (c.measureText(t).width <= maxW) break; } c.restore(); return size; };
  c.fillStyle = bg; c.fillRect(0, 0, w, hgt);
  c.save(); c.globalAlpha = 0.14; c.strokeStyle = acc; c.lineWidth = 3; c.translate(w - 170, oy + 330);
  c.beginPath(); c.ellipse(0, 0, 150, 330, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.ellipse(0, 0, 340, 120, -0.4, 0, Math.PI * 2); c.stroke(); c.restore();
  mo('Cardan School', MM, 96 + (tall ? 40 : 0), 20, mute);
  mo('Builder Recap · Live', w - MM, 96 + (tall ? 40 : 0), 20, mute, { al: 'right' });
  const y0 = oy + 210;
  c.fillStyle = acc; c.beginPath(); c.arc(MM + 7, y0 - 8, 7, 0, Math.PI * 2); c.fill();
  mo(who() + tl('lv.sum.mine'), MM + 26, y0, 22, acc);
  const nm = archNow().a, ns = fitc(nm, w - 2 * MM, 132);
  se(nm, MM - 4, y0 + 40 + ns, ns, fg);
  se(archNow().b, MM, y0 + 96 + ns, 46, acc);
  const ly = y0 + 150 + ns;
  c.fillStyle = fg; c.fillRect(MM, ly, w - 2 * MM, 2);
  const hrs = n0(LN.concepts.length); se(hrs, MM - 4, ly + 150, 150, fg);
  c.save(); c.font = '700 150px ' + SERIF; const hw = c.measureText(hrs).width; c.restore();
  mo(tl('lv.sum.concepts'), MM + hw + 30, ly + 82, 18, mute);
  mo(LEVELS[level], MM + hw + 30, ly + 122, 26, fg, { w: 700 });
  const cells = [[tl('lv.c7.sessions'), n0(LN.sessions.length)], [tl('lv.c7.built'), n0(LN.built.length)], [tl('lv.c7.tools'), n0(LN.tools.length)], [tl('lv.c7.commands'), n0(LN.commands.length)], [tl('lv.c7.live'), att + '/' + tot], [tl('lv.c7.weeks'), n0(LV.weeks)]];
  const gy = ly + 210, cw = (w - 2 * MM) / 3;
  c.fillStyle = fg; c.fillRect(MM, gy - 10, w - 2 * MM, 2);
  cells.forEach(([l, v], i) => { const x = MM + (i % 3) * cw, y = gy + 40 + Math.floor(i / 3) * 140; mo(l, x, y, 17, mute); se(v, x, y + 78, 72, fg); });
  const ty = gy + 330 + (tall ? 70 : 0);
  c.save(); c.translate(w / 2, ty); c.rotate((-3 * Math.PI) / 180); c.fillStyle = acc; c.fillRect(-w, -38, w * 2, 76);
  c.font = '700 24px ' + MONO; try { c.letterSpacing = '4.8px'; } catch {} c.fillStyle = '#1A1714'; c.textBaseline = 'middle';
  const tt = 'BUILDER RECAP · LIVE  ★  AI PRODUCT ENGINEER PATH  ★  CARDANSCHOOL.COM  ★  '; let x = -w; while (x < w) { c.fillText(tt, x, 2); x += c.measureText(tt).width; } c.restore();
  const fy = hgt - (tall ? 210 : 120);
  mo('AI Product Engineer Path · Live', MM, fy + 38, 22, acc, { w: 700, raw: true, tr: 0.02 });
  mo('www.cardanschool.com', MM, fy + 70, 22, acc, { w: 700, raw: true, tr: 0.02 });
  return k;
}
