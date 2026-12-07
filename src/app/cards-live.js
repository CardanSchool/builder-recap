// ---------- Edición Live · Nivel, personajes y tarjetas ----------
// El resumen del AI Product Engineer Path · Live de cada alumno. Sus cifras las calcula la web de Cardan School (repo
// del curso) con la sesión del alumno: solo recuentos, nada de sus respuestas ni de sus dudas. Estilo: style-live.js.
// Fórmula del nivel y umbrales de los personajes, provisionales (2026-12-04).
// Datos (window.RECAP): { edition: 'live', year, lang?, user (nombre de pila), options: { hours: 'ambas' | 'directo',
//   cmp: 'arriba' | 'si' | 'no' } (los elige admin en el Live), live: { label, weeks, hour (hora del directo),
//   hoursPer, liveHours, totalHours, sessions: [[día, mes]], attended: [i], recordings: [i] }, courses: [{ name, videos: [hechos, total],
//   ex: [hechos, total] }], videoHours (null si no hay duraciones), questions: { asked, resolved },
//   quiz: { answered, firstTry (0-1) }, exams: { taken, avg, best, podium }, sense: { answered, bestStreak },
//   rhythm: { peakHour, day, activeDays, hours: [24] }, cohort: { people, exAvg, exP90, examAvg } }
const SPIN = { dur: 1, turns: 1 };
const LV = D.live, CO = D.courses, QZ = D.quiz, EXM = D.exams, SEN = D.sense, RY = D.rhythm, COH = D.cohort, DQ = D.questions;
// Sin duraciones de los vídeos, las horas son solo las de los directos.
const OPT = { hours: 'ambas', cmp: 'arriba', ...(D.options || {}) }; if (D.videoHours == null) OPT.hours = 'directo';
const sumc = (f) => CO.reduce((a, c) => a + f(c), 0);
const vidDone = sumc((c) => c.videos[0]), vidTot = sumc((c) => c.videos[1]), exDone = sumc((c) => c.ex[0]), exTot = sumc((c) => c.ex[1]);
const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const part = (a, b) => (b ? a / b : 0);
const hasExam = EXM.taken > 0;
const coursesFull = CO.filter((c) => c.videos[1] && c.videos[0] >= c.videos[1] && c.ex[0] >= c.ex[1]).length;
const att = LV.attended.length, tot = LV.sessions.length, recs = LV.recordings.filter((i) => !LV.attended.includes(i)).length;
// Horas reales de los directos (el taller y el Demo Day duran más); sin ellas, una media por directo.
const liveH = LV.liveHours ?? Math.round(att * LV.hoursPer), edH = LV.totalHours ?? Math.round(tot * LV.hoursPer), vidH = D.videoHours || 0;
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
const has = (id) => ARCH.find((x) => x.id === id).ok;
const nameOf = (id) => ARCH.find((x) => x.id === id).a;
const archNow = () => (S.arch !== 'auto' && ARCH.find((x) => x.id === S.arch)) || ARCH.find((x) => x.ok);
const who = () => (S.user ? S.user + ' · ' : '');
const L2LIVE = Object.fromEntries(ARCH.map((x) => [x.id, tl('lv.l2.' + x.id)]));

// ---------- Tarjetas ----------
function up(txt, x, y, font, color, t, t0, o) { _upText(txt, x, y, font, color === 'ACC' ? CUR_TH.acc : color || CUR_TH.fg, t, t0, o); }
function L2(a, b, y, size, t, t0) { ctx.save(); ctx.font = SERIF6(size); const la = wrap(a, CW), lb = wrap(b, CW); ctx.restore(); let yy = y, j = 0;
  for (const l of la) { up(l, M, yy, SERIF6(size), null, t, t0 + j++ * 0.12); yy += size * 1.05; }
  for (const l of lb) { up(l, M, yy, SERIF6(size), 'ACC', t, t0 + j++ * 0.12); yy += size * 1.05; }
  return yy - size * 1.05; }
function wk(txt, y, t, t0) { ctx.save(); ctx.font = '400 36px ' + SANS; const ls = wrap(txt, CW); ctx.restore(); ls.forEach((l, j) => up(l, M, y + j * 48, '400 36px ' + SANS, mixc(CUR_TH.fg, CUR_TH.bg, 0.18), t, t0 + j * 0.08)); return y + (ls.length - 1) * 48; }
// Tres cifras en fila, con su rótulo debajo.
function stats3(cells, ry, t, t0, th) {
  rect(M, ry, CW * rise(t, t0, 0.5), 2, th.fg);
  cells.forEach(([v, l], j) => { const xx = M + j * (CW / 3); up(v, xx, ry + 84, SERIF6(60), null, t, t0 + 0.2 + j * 0.1); monoW(l, xx, ry + 126, 18, th.mute, CW / 3 - 24, { alpha: rise(t, t0 + 0.3 + j * 0.1) }); });
}
// Barras de comparación (tu edición, el 10 % de arriba y tú). La tuya sale del borde y es más gruesa.
function cmpBars(rows, y, t, th, fmt) {
  const mx = Math.max(...rows.map((r) => r[1])) * 1.15;
  rows.forEach(([label, v, me], j) => {
    const t0 = me ? 2.6 : 1.7 + j * 0.3, k = pr(t, t0, me ? 0.6 : 0.5), kk = ease(k), hh = me ? 92 : 60, ww = Math.max(8, (me ? W : W - M) * (v / mx)) * kk;
    mono(label, M, y, 19, th.mute, { alpha: rise(t, t0 - 0.2, 0.4) }); y += 18;
    if (k > 0) {
      const col = me ? th.acc : j ? th.fg : mixc(th.fg, th.bg, 0.6);
      rect(me ? 0 : M, y, ww, hh, col);
      const val = fmt(v * Math.min(1, kk), me);
      if (me) text(val, M + 10, y + hh / 2 + 16, SERIF6(48), on(th.acc)); else { const inside = ww > 170; mono(val, inside ? M + ww - 18 : M + ww + 16, y + hh / 2 + 8, 24, inside ? on(col) : th.fg, { align: inside ? 'right' : 'left', raw: true, weight: 700, track: 0.04 }); }
      if (me) hit(t0 + 0.6, 10);
    }
    y += hh + 44;
  });
}
// Comparar con la edición: siempre, nunca o solo si te deja por encima de la media («arriba»).
const showCmp = (mine, avg) => COH.people > 1 && (OPT.cmp === 'si' || (OPT.cmp === 'arriba' && mine >= avg));
const SRC_CMP = (mine, avg) => (showCmp(mine, avg) ? [tl('lv.src.cohort', COH.people)] : []);
// Casillas en fila con ✓ (los trainings de un curso, las semanas del Live…).
function boxRow(n, done, x, y, bs, gap, t, t0, th, col) {
  for (let s = 0; s < n; s++) {
    const xx = x + s * (bs + gap), a = rise(t, t0 + s * 0.02, 0.3);
    ctx.save(); ctx.globalAlpha *= a * (s < done ? 0.9 : 0.4); ctx.strokeStyle = th.fg; ctx.lineWidth = 2.5; ctx.strokeRect(xx, y, bs, bs); ctx.restore();
    if (s < done) { lvCheck(xx, y - bs * 0.12, bs * 1.15, pr(t, t0 + 0.2 + s * 0.06, 0.25), col || th.fg, Math.max(3, bs * 0.13)); if (s === done - 1) hit(t0 + 0.45 + s * 0.06, 2); }
  }
}
const ACCD = () => (CUR_TH.acc === CREAM ? INKC : ORANGE); // el color del rotulador sobre el fondo de la tarjeta
const CARDS = [
  { dur: 5.2, sources: [tl('c0.tap')], www: 'www.cardanschool.com', draw(t, th, clock) {
    dotLabel(who() + 'Builder Recap · Live', 312, th, t);
    const w = lvNum(String(LV.weeks), String(LV.weeks), M, 860, 640, th.fg, t, 0.2, { seed: 2 });
    up(tl('lv.weeks'), M + w + 70, 860, SERIF6(150), 'ACC', t, 0.9);
    // Las ocho semanas, cada una con su ✓.
    const bs = 70, gap = (CW - LV.weeks * bs) / (LV.weeks - 1);
    boxRow(LV.weeks, LV.weeks, M, 990, bs, gap, t, 1.1, th, th.acc);
    for (let s = 0; s < LV.weeks; s++) mono(tl('lv.week', s + 1), M + s * (bs + gap) + bs / 2, 1100, 18, th.mute, { align: 'center', track: 0.06, alpha: rise(t, 1.2) });
    const e = lvL2(tl('lv.c0.a'), tl('lv.c0.b'), 1290, 100, t, 1.9);
    wk(tl('lv.c0.wk'), e + 92, t, 2.4);
  } },
  { dur: 7.4, get sources() { return [OPT.hours === 'directo' ? tl('lv.c1.srcLive') : tl('lv.c1.srcBoth'), tl('lv.c1.srcAtt')]; }, draw(t, th, clock) {
    dotLabel(tl('lv.c1.lbl'), 312, th, t);
    const mode = OPT.hours, v = mode === 'directo' ? liveH : mode === 'video' ? vidH : liveH + vidH;
    const w = lvNum(n0(v), n0(v), M, 860, fitS(n0(v) + 'h', 700, 640), th.fg, t, 0.15, { seed: 3, dx: 40 });
    up('h', M + w + 12, 860, SERIF6(300), null, t, 0.5);
    if (has('fila')) lvStamp(nameOf('fila'), W - M, 400, 7, t, 1.7, true);
    const e = mode === 'directo' ? lvL2(tl('lv.c1.live.a'), tl('lv.c1.live.b', att, tot), 1010, 84, t, 0.9)
      : mode === 'video' ? lvL2(tl('lv.c1.vid.a'), tl('lv.c1.vid.b', vidDone), 1010, 84, t, 0.9)
        : lvL2(tl('lv.c1.both.a'), tl('lv.c1.both.b', vidH, liveH), 1010, 84, t, 0.9);
    // Los directos de la edición: ✓ si fuiste (según tu encuesta), ▶ si viste la grabación.
    const n = tot, gap = 10, ts = (CW - (n - 1) * gap) / n, y0 = e + 90;
    LV.sessions.forEach(([day, mon], s) => {
      const x = M + s * (ts + gap), a = rise(t, 1.5 + s * 0.04, 0.3), went = LV.attended.includes(s), rc = !went && LV.recordings.includes(s);
      ctx.save(); ctx.globalAlpha *= a * (went || rc ? 0.95 : 0.4); ctx.strokeStyle = th.fg; ctx.lineWidth = 2.5; ctx.strokeRect(x, y0, ts, ts); ctx.restore();
      const k = pr(t, 1.9 + s * 0.12, 0.3);
      if (went) { lvCheck(x, y0 - 8, ts * 1.1, k, th.fg, 7); if (k > 0) hit(1.9 + s * 0.12 + 0.25, 1.2); }
      if (rc && k > 0) { ctx.save(); ctx.globalAlpha *= clamp(k * 2); ctx.fillStyle = th.acc; ctx.beginPath(); ctx.moveTo(x + ts * 0.34, y0 + ts * 0.26); ctx.lineTo(x + ts * 0.74, y0 + ts / 2); ctx.lineTo(x + ts * 0.34, y0 + ts * 0.74); ctx.closePath(); ctx.fill(); ctx.restore(); }
      mono(day, x + ts / 2, y0 + ts + 34, 22, th.fg, { align: 'center', track: 0, raw: true, alpha: a, weight: 700 });
      mono(mon, x + ts / 2, y0 + ts + 60, 15, th.mute, { align: 'center', track: 0.06, alpha: a });
    });
    const ly = y0 + ts + 112, la = rise(t, 3.3, 0.4);
    lvCheck(M - 4, ly - 26, 30, la, th.fg, 4); mono(tl('lv.c1.went'), M + 34, ly, 19, th.mute, { alpha: la });
    ctx.save(); ctx.globalAlpha *= la; ctx.fillStyle = th.acc; ctx.beginPath(); ctx.moveTo(M + 270, ly - 20); ctx.lineTo(M + 290, ly - 9); ctx.lineTo(M + 270, ly + 2); ctx.closePath(); ctx.fill(); ctx.restore();
    mono(tl('lv.c1.rec'), M + 302, ly, 19, th.mute, { alpha: la });
    stats3(DQ.asked ? [[n0(DQ.asked), tl('lv.c1.asked')], [n0(DQ.resolved), tl('lv.c1.resolved')], [n0(recs), tl('lv.c1.recs')]]
      : [[att + '/' + tot, tl('lv.c7.live')], [n0(recs), tl('lv.c1.recs')], [n0(edH), tl('lv.c1.edH')]], ly + 50, t, 3.5, th);
  } },
  { dur: 7.4, sources: [tl('lv.c2.src')], draw(t, th, clock) {
    dotLabel(tl('lv.c2.lbl'), 312, th, t);
    lvNum(n0(vidDone), n0(vidDone), M, 860, fitS(n0(vidDone), 820, 640), th.fg, t, 0.15, { seed: 4 });
    if (has('completo')) lvStamp(nameOf('completo'), W - M, 900, -6, t, 1.6, true);
    const e = lvL2(tl('lv.c2.a'), coursesFull === CO.length ? tl('lv.c2.all') : tl('lv.c2.b', pctOf(vidDone, vidTot)), 1010, 84, t, 0.9);
    // Un curso por fila: el nombre y una pasada de fosforito tan larga como lo completado.
    let y = e + 110;
    CO.forEach((c, i) => {
      const t0 = 1.8 + i * 0.22, p = part(c.videos[0], c.videos[1]), a = rise(t, t0, 0.4), full = p >= 1;
      up(c.name, M, y, SERIF6(40), null, t, t0);
      mono(pctOf(c.videos[0], c.videos[1]) + ' %', W - M, y, 24, th.fg, { align: 'right', raw: true, weight: 700, track: 0.04, alpha: a });
      rect(M, y + 18, CW, 22, th.line, a * 0.7);
      const k = ease(pr(t, t0 + 0.25, 0.6)), ww = CW * p * k; if (ww > 0) { ctx.save(); ctx.fillStyle = full ? th.acc : th.fg; ctx.beginPath(); ctx.moveTo(M, y + 22); ctx.lineTo(M + ww, y + 16); ctx.lineTo(M + ww + 3, y + 40); ctx.lineTo(M - 2, y + 42); ctx.closePath(); ctx.fill(); ctx.restore(); }
      if (full) lvCheck(W - M - 150, y - 44, 50, pr(t, t0 + 0.9, 0.3), th.acc, 6);
      y += 108;
    });
    mono(tl('lv.c2.of', n0(vidDone), n0(vidTot)), M, y + 10, 19, th.mute, { alpha: rise(t, 2.8) });
  } },
  { dur: 7.6, get sources() { return [tl('lv.c3.src'), ...SRC_CMP(exDone, COH.exAvg)]; }, draw(t, th) {
    dotLabel(tl('lv.c3.lbl'), 312, th, t);
    lvNum(n0(exDone), n0(exDone), M, 860, fitS(n0(exDone), 820, 640), th.fg, t, 0.15, { seed: 5 });
    if (has('trainings')) lvStamp(nameOf('trainings'), W - M, 420, 6, t, 1.8, true);
    const e = lvL2(tl('lv.c3.a'), tl('lv.c3.b', pctOf(exDone, exTot)), 1010, 84, t, 0.9);
    if (showCmp(exDone, COH.exAvg)) {
      const top = exDone >= COH.exP90;
      wk(top ? tl('lv.c3.wk.top') : tl('lv.c3.wk.above'), e + 74, t, 1.4);
      cmpBars([[tl('lv.cmp.avg'), COH.exAvg], [tl('lv.cmp.p90'), COH.exP90], [tl('lv.cmp.you'), exDone, true]], e + 180, t, th, (v, me) => (me ? tl('lv.c3.n', n0(v)) : n0(v)));
      return;
    }
    // Sin comparar: cada curso con una casilla por training.
    let y = e + 110;
    CO.forEach((c, i) => {
      const t0 = 1.6 + i * 0.35;
      up(c.name, M, y, SERIF6(40), null, t, t0); mono(c.ex[0] + ' / ' + c.ex[1], W - M, y, 24, th.fg, { align: 'right', raw: true, weight: 700, track: 0.04, alpha: rise(t, t0) });
      const bs = Math.min(40, (CW - (c.ex[1] - 1) * 8) / c.ex[1]);
      boxRow(c.ex[1], c.ex[0], M, y + 22, bs, 8, t, t0 + 0.1, th);
      y += 132;
    });
  } },
  { dur: 7.4, get sources() { return hasExam ? [tl('lv.c4.src'), ...SRC_CMP(EXM.avg, COH.examAvg)] : [tl('lv.c4.srcQ')]; }, draw(t, th, clock) {
    dotLabel(tl('lv.c4.lbl'), 312, th, t);
    const ft = Math.round(QZ.firstTry * 100), g = hasExam ? n1(EXM.avg) : ft + ' %';
    lvNum(g, g, M, 860, fitS(g, 820, 640), th.fg, t, 0.15, { seed: 6 });
    if (EXM.podium) lvStamp(tl('lv.c4.podium'), W - M, 380, -6, t, 1.9, true); else if (has('nota')) lvStamp(nameOf('nota'), W - M, 380, -6, t, 1.9, true);
    // Sin exámenes, la cifra grande son las preguntas de los vídeos acertadas a la primera.
    const e = hasExam ? lvL2(tl('lv.c4.a'), tl('lv.c4.b', EXM.taken), 1010, 84, t, 0.9) : lvL2(tl('lv.c4.q.a'), tl('lv.c4.q.b'), 1010, 84, t, 0.9);
    const e2 = hasExam ? wk(tl('lv.c4.wk', ft), e + 74, t, 1.4) : e;
    stats3(hasExam ? [[n1(EXM.best), tl('lv.c4.best')], [n0(QZ.answered), tl('lv.c4.answered')], showCmp(EXM.avg, COH.examAvg) ? [n1(COH.examAvg), tl('lv.c4.cohort')] : [n0(EXM.taken), tl('lv.c4.taken')]]
      : [[n0(QZ.answered), tl('lv.c4.answered')], [n0(Math.round(QZ.answered * QZ.firstTry)), tl('lv.c4.right')], [n0(exDone), tl('lv.c7.trainings')]], e2 + 90, t, 2.2, th);
    // Las preguntas de los vídeos, corregidas: ✓ las acertadas a la primera.
    const n = 60, cols = 20, cs = 36, gap = 10, y0 = e2 + 300, on1 = Math.round(QZ.firstTry * n);
    for (let j = 0; j < n; j++) {
      const x = M + (j % cols) * (cs + gap), y = y0 + Math.floor(j / cols) * (cs + gap), k = pr(t, 2.8 + j * 0.022, 0.25); if (k <= 0) continue;
      if (j < on1) lvCheck(x - 2, y - 4, cs + 6, k, th.acc, 5); else { ctx.save(); ctx.globalAlpha *= ease(k) * 0.5; ctx.fillStyle = th.fg; ctx.beginPath(); ctx.arc(x + cs / 2, y + cs / 2, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
    hit(3.4, 3);
  } },
  { dur: 7.2, sources: [tl('lv.c5.src')], draw(t, th, clock) {
    dotLabel(tl('lv.c5.lbl'), 312, th, t);
    lvNum(peak + ':00', peak + ':00', M, 700, fitS(peak + ':00', 860, 470), th.fg, t, 0.15, { seed: 7 });
    lvStamp(tl('lv.c5.day', RY.day), W - M, 800, -4, t, 1.0, true, 22);
    const joke = peak === LV.hour ? tl('lv.c5.live') : peak >= 22 || peak < 5 ? tl('quiet') : peak < 10 ? tl('early') : peak < 14 ? tl('c5.coffee') : peak < 19 ? tl('c5.after') : tl('c5.late');
    const e = lvL2(tl('lv.c5.a'), joke, 950, 84, t, 0.9);
    wk(tl('lv.c5.wk', RY.day), e + 74, t, 1.4);
    let y = e + 140; const cw2 = 430;
    [[tl('lv.c5.streak'), tl('lv.days', SEN.bestStreak)], [tl('lv.c5.sense'), n0(SEN.answered)], [tl('lv.c5.active'), n0(RY.activeDays)]].forEach(([l, v], j) => {
      rect(M, y, cw2 * rise(t, 1.8 + j * 0.15, 0.5), 2, th.fg); mono(l, M, y + 42, 19, th.mute, { alpha: rise(t, 1.9 + j * 0.15) }); up(v, M, y + 112, SERIF6(60), null, t, 2.0 + j * 0.15); y += 150;
    });
    const hrs = RY.hours, mx = Math.max(...hrs, 1), cx = 774, cy = e + 390, r0 = 118, len = 92, ang = (hh) => (-90 + hh * 15) * Math.PI / 180;
    ctx.save(); ctx.lineWidth = 9; ctx.lineCap = 'round'; const base = ctx.globalAlpha;
    hrs.forEach((v, i) => { const k = ease(pr(t, 1.7 + i * 0.03, 0.5)), a = ang(i), l = Math.max(10, (v / mx) * len) * k; ctx.globalAlpha = base * k; ctx.strokeStyle = i === peak ? th.acc : th.fg; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)); ctx.stroke(); });
    ctx.restore();
    lvScribble(cx, cy, r0 - 16, r0 - 16, rise(t, 1.6, 0.8), th.fg, 3, 2);
    const hk = ease(pr(t, 2.4, 1.0)), ha = ang(0) + (peak * 15 * Math.PI / 180 + Math.PI * 2) * hk;
    ctx.save(); ctx.strokeStyle = th.fg; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.globalAlpha *= clamp(pr(t, 2.3, 0.2));
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * (r0 - 66), cy + Math.sin(ha) * (r0 - 66)); ctx.stroke(); ctx.fillStyle = th.acc; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    hit(3.4, 4);
    for (const i of [0, 6, 12, 18]) { const a = ang(i), r = r0 - 44; mono(i + (i ? '' : ' h'), cx + Math.cos(a) * r, cy + Math.sin(a) * r + 7, 18, th.mute, { align: 'center', track: 0, raw: true, alpha: rise(t, 1.8) }); }
  } },
  { dur: 8.9, R: 3.6, sources: [tl('lv.c6.src')], draw(t, th, clock) {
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
  { dur: 10, head: () => who() + tl('lv.profile'), foot: ['AI Product Engineer Path · Live'], www: 'www.cardanschool.com', draw(t, th, clock) {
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
    [[tl('lv.c7.live'), att + '/' + tot], [tl('lv.c7.videos'), n0(vidDone)], [tl('lv.c7.trainings'), n0(exDone)], hasExam ? [tl('lv.c7.grade'), n1(EXM.avg)] : [tl('lv.c7.weeks'), n0(LV.weeks)]].forEach(([l, v], j) => { const x = P + (j + 0.5) * ((cw - 2 * P) / 4), al = f(2.2 + j * 0.1); mono(l, x, 942, 15, MUT, { ...ctr, alpha: al }); text(v, x, 996, SERIF6(48), INK, { ...ctr, alpha: al }); });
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
const FX_LEVELS = [1, 1, 1, 1, 1, 1, 2, 2];
const THEMES = ['ink', 'orange', 'ink', 'orange', 'ink', 'orange', 'ink', 'ink'];
const MINIS = [], EARN = [];
const CAP_DATA = () => ({ name: archNow().a, tag: archNow().b, videos: n0(vidDone), trainings: n0(exDone), att, weeks: LV.weeks });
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
  const hrs = n0(liveH + vidH); se(hrs, MM - 4, ly + 150, 150, fg);
  c.save(); c.font = '700 150px ' + SERIF; const hw = c.measureText(hrs).width; c.restore();
  mo(tl('lv.sum.hours'), MM + hw + 30, ly + 82, 18, mute);
  mo(LEVELS[level], MM + hw + 30, ly + 122, 26, fg, { w: 700 });
  const cells = [[tl('lv.c7.live'), att + '/' + tot], [tl('lv.c7.videos'), n0(vidDone)], [tl('lv.c7.trainings'), n0(exDone)], hasExam ? [tl('lv.c7.grade'), n1(EXM.avg)] : [tl('lv.c7.weeks'), n0(LV.weeks)], [tl('lv.c5.streak'), tl('lv.days', SEN.bestStreak)], [tl('sum.hour'), peak + ':00']];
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
