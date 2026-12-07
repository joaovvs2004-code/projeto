// ---------- a página: O que acontece no seu corpo quando você toma energético? ----------
// Uma página vertical comprida (1200 × ~5900 unidades). A câmera desce por ela, seção por seção.
const CUE = {}; let VOC = null, CAM = [], DYN = [], SFX = [];
const P2 = { skin: '#eab792', skinDk: '#c98f6c', hair: '#d8d3cb', tee: '#5b5754', can: '#dfe5ea', canDk: '#aab6bf', ice: '#8fc6dc',
  brain: '#eea7a2', brainDk: '#cf7f7b', heart: '#d9463c', heartDk: '#a8352d', bed: '#9cb3c9', sheet: '#e9dfc9', sugar: '#fbf7ef',
  tooth: '#f6f0e2', coffee: '#7a4a32', tub: '#9ec49a', body: '#d9cdbd', night: '#4d5d7a' };

// ——— Sr. Sabetudo: cientista de cabelo branco, óculos, barba, jaleco. pose 'wow' (boca aberta, apontando para a direita) ou 'down' (apontando para baixo) ———
function sabetudo(cx, cy, s, pose, t0) {
  const Sx = (x, y) => [cx + x * s, cy + y * s];
  const M = P => P.map(([x, y]) => Sx(x, y));
  let t = t0;
  // construção
  PEN(M(ell(0, 0, 105, 125, 0, 0, TAU * 1.03, 30)), { layer: 'light', w: 1.3, p: .5 }, t, .12); t += .14;
  // rosto
  const face = M(ell(0, 10, 92, 112, 0, 0, TAU, 50, .02));
  PEN(M(ell(0, 10, 92, 112, 0, 2.6, 2.6 + TAU * 1.02, 50, .02)), { w: 2.6 }, t, .5); t += .52;
  // orelhas
  PEN(M(ell(-96, 18, 16, 26, 0, 1.2, 5.2, 16)), { w: 2.2 }, t, .1); PEN(M(ell(96, 18, 16, 26, 0, -2, 2, 16)), { w: 2.2 }, t + .1, .1); t += .22;
  // cabelo em nuvem
  const hairP = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.05 + .9 * i / 14), r = 118 + 16 * Math.sin(i * 2.3); hairP.push([Math.cos(a) * r, -10 + Math.sin(a) * r * 1.05]); }
  PEN(M(hairP), { w: 2.4, wob: 1.6 }, t, .55); t += .57;
  for (let k = 0; k < 6; k++) PEN(M([[-70 + k * 28, -95 - 8 * (k % 2)], [-58 + k * 28, -70], [-48 + k * 28, -88]]), { w: 1.4, p: .7 }, t + k * .05, .05);
  t += .34;
  // óculos
  PEN(M(ell(-38, 0, 30, 24, 0, 0, TAU * 1.04, 24)), { w: 3.2 }, t, .16); PEN(M(ell(38, 0, 30, 24, 0, Math.PI, Math.PI + TAU * 1.04, 24)), { w: 3.2 }, t + .17, .16);
  PEN(M([[-8, -4], [0, -8], [8, -4]]), { w: 2.6 }, t + .34, .05); t += .42;
  // sobrancelhas e olhos
  const up = pose === 'wow' ? -10 : 0;
  PEN(M([[-62, -36 + up], [-40, -46 + up], [-18, -38 + up]]), { w: 3.4 }, t, .08); PEN(M([[18, -38 + up], [40, -46 + up], [62, -36 + up]]), { w: 3.4 }, t + .09, .08); t += .2;
  PEN(M(ell(-38, 2, 7, 8, 0, 0, TAU * 1.1, 10)), { w: 4 }, t, .05); PEN(M(ell(38, 2, 7, 8, 0, 0, TAU * 1.1, 10)), { w: 4 }, t + .06, .05); t += .14;
  // nariz
  PEN(M([[0, 10], [-8, 38], [4, 46], [14, 40]]), { w: 2.2 }, t, .1); t += .12;
  // barba (nuvem) e bigode
  const beard = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (-.05 + 1.1 * i / 16), r = 100 + 14 * Math.sin(i * 1.9); beard.push([Math.cos(a) * r * .98, 30 + Math.sin(a) * r * 1.25]); }
  PEN(M(beard), { w: 2.4, wob: 1.8 }, t, .5); t += .52;
  PEN(M([[-50, 62], [-26, 52], [0, 58], [26, 52], [50, 62]]), { w: 2.8, wob: 1.2 }, t, .14); t += .16;
  // boca
  if (pose === 'wow') { const m = M(ell(0, 84, 18, 22, 0, 0, TAU * 1.05, 20)); PEN(m, { w: 2.6 }, t, .12); BLOB(M(ell(0, 84, 16, 20, 0, 0, TAU, 20)), '#7a3b33', { dx: 3, dy: 2, a: .8, sp: 5 }, t + .1, .1); }
  else PEN(M([[-26, 78], [0, 90], [26, 78]]), { w: 2.6 }, t, .1);
  t += .26;
  for (let k = 0; k < 5; k++) PEN(M([[-60 + k * 30, 110 + 6 * (k % 2)], [-52 + k * 30, 136], [-44 + k * 30, 116]]), { w: 1.3, p: .7 }, t + k * .04, .04);
  t += .24;
  // ombros + jaleco + camiseta
  const coatL = M([[-70, 150], [-150, 200], [-185, 330], [-190, 420]]), coatR = M([[70, 150], [150, 200], [185, 330], [190, 420]]);
  PEN(coatL, { w: 2.6 }, t, .2); PEN(coatR, { w: 2.6 }, t + .21, .2); t += .44;
  PEN(M([[-44, 168], [-70, 260], [-40, 420]]), { w: 2.4 }, t, .16); PEN(M([[44, 168], [70, 260], [40, 420]]), { w: 2.4 }, t + .17, .16); t += .36;
  const tee = M([[-44, 168], [0, 210], [44, 168], [70, 260], [40, 420], [-40, 420], [-70, 260]]);
  // mão apontando
  let hand;
  if (pose === 'wow') {
    hand = M([[120, 250], [170, 225], [240, 205], [262, 214], [246, 226], [196, 236], [200, 262], [176, 286], [130, 292]]);
    PEN(M([[150, 340], [140, 300], [130, 292]]), { w: 2.4 }, t, .1);
  } else {
    hand = M([[150, 300], [178, 330], [190, 400], [182, 470], [170, 476], [164, 410], [140, 404], [120, 360]]);
  }
  PEN(hand.concat([hand[0]]), { w: 2.6 }, t, .3); t += .32;
  // cor
  BLOB(face, P2.skin, { dx: 8, dy: 6, a: .9, holes: [M(ell(-38, 0, 26, 20)), M(ell(38, 0, 26, 20)), M(beard.concat([[100, 20], [-100, 20]]))], ang: -.6, sp: 10 }, t, .22); t += .24;
  BLOB(M(hairP.concat([[-96, -10], [96, -10]]).reverse()), P2.hair, { dx: 7, dy: 5, a: .6, ang: -.4, sp: 11 }, t, .12); t += .13;
  BLOB(M(beard.concat([[-98, 30]])), P2.hair, { dx: 7, dy: 6, a: .5, ang: .4, sp: 11 }, t, .12); t += .13;
  BLOB(tee, P2.tee, { dx: 7, dy: 6, a: .85, ang: 1.0, sp: 10 }, t, .12); t += .13;
  BLOB(hand, P2.skin, { dx: 6, dy: 5, a: .9, ang: -.6, sp: 8 }, t, .1); t += .12;
  return t;
}

// ——— lata genérica "VOLT ULTRA" ———
function canDraw(cx, cy, s, t0, o = {}) {
  const M = P => P.map(([x, y]) => [cx + x * s, cy + y * s]);
  let t = t0;
  PEN(M([[0, -330], [0, 330]]), { layer: 'light', w: 1.3, p: .5 }, t, .06); t += .08;
  PEN(M(ell(0, -280, 125, 26, 0, Math.PI * .9, Math.PI * .9 + TAU * 1.03, 40)), { w: 2.8 }, t, .32); t += .34;
  PEN(M(ell(0, -296, 108, 20, 0, Math.PI, TAU, 24)), { w: 1.8, p: .8 }, t, .1); t += .12;
  PEN(M([[-125, -280], [-128, -240], [-128, 270]]), { w: 2.8 }, t, .26); PEN(M([[125, -280], [128, -240], [128, 270]]), { w: 2.8 }, t + .27, .26); t += .55;
  PEN(M(ell(0, 270, 128, 26, 0, 0, Math.PI, 30)), { w: 2.8 }, t, .18); t += .2;
  // anel do lacre
  PEN(M(ell(20, -286, 24, 8, 0, 0, TAU * 1.05, 14)), { w: 2 }, t, .06); t += .08;
  const body = M([[-126, -270], [126, -270], [128, 272], [0, 296], [-128, 272]]);
  // raio
  const bolt = M([[18, -190], [-50, -20], [-6, -20], [-36, 140], [52, -50], [8, -50], [44, -190]]);
  PEN(bolt.concat([bolt[0]]), { w: 3.2 }, t, .4); t += .42;
  CUE.canTxt = TXT('VOLT', cx - 62 * s, cy + 200 * s, 64 * s, { f: 'CB', k: .9 }, t, .4); t += .42;
  TXT('ULTRA', cx - 50 * s, cy + 246 * s, 40 * s, { f: 'CM', k: .8, sp: 1.2 }, t, .3); t += .32;
  BLOB(body, P2.can, { dx: 9, dy: 6, a: .85, holes: [M([[-96, -250], [-80, -250], [-80, 250], [-96, 250]])], ang: .9, sp: 12 }, t, .3); t += .31;
  BLOB(M([[60, -268], [126, -268], [128, 270], [60, 284]]), P2.canDk, { dx: 9, dy: 6, a: .45, ang: .9, sp: 12 }, t, .1); t += .11;
  BLOB(bolt, P2.ice, { dx: 6, dy: 5, a: .9, ang: -.5, sp: 7 }, t, .14); t += .16;
  return t;
}

// ——— cérebro (contorno ondulado) ———
function brainPoly(cx, cy, rx, ry) { const P = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; const k = 1 + .07 * Math.sin(a * 9) + .03 * Math.sin(a * 17); P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k * (Math.sin(a) > 0 ? .8 : 1)]); } return P; }
function brainFolds(cx, cy, rx, ry) {
  const F = []; const r = mulberry(77);
  for (let k = 0; k < 9; k++) { const x0 = cx + (r() - .5) * rx * 1.3, y0 = cy + (r() - .6) * ry * 1.1; const P = []; for (let j = 0; j < 6; j++) P.push([x0 + j * rx * .09 * (r() < .5 ? 1 : -1) + Math.sin(j * 1.7 + k) * rx * .06, y0 + Math.cos(j * 2.1 + k) * ry * .12 + j * ry * .03]); F.push(P); }
  return F;
}
function heartPoly(cx, cy, s) { const P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; const x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); P.push([cx + x * s, cy + y * s]); } return P; }
function warn(cx, cy, s, t0) {
  const tri = [[cx, cy - 60 * s], [cx + 66 * s, cy + 52 * s], [cx - 66 * s, cy + 52 * s]];
  PEN(tri.concat([tri[0], tri[1]]), { w: 3.6, layer: 'coral', wob: .6 }, t0, .3);
  PEN([[cx, cy - 22 * s], [cx, cy + 16 * s]], { w: 5, layer: 'coral' }, t0 + .32, .08);
  PEN(ell(cx, cy + 34 * s, 4 * s, 4 * s, 0, 0, TAU, 8), { w: 5, layer: 'coral' }, t0 + .42, .04);
  BLOB(tri, C.mustard, { dx: 7, dy: 6, a: .55, ang: -.4, sp: 9 }, t0 + .48, .14);
  return t0 + .64;
}
function boxPoly(x, y, w, h) { return [[x, y], [x + w, y + 2], [x + w - 2, y + h], [x + 1, y + h - 2]]; }
function boxDraw(x, y, w, h, o, t0, d) { return PEN(boxPoly(x, y, w, h).concat([[x, y], [x + w * .2, y]]), { w: o.w ?? 2.4, layer: o.layer, ta: .05, tb: .05, wob: .7 }, t0, d); }

function squeeze(fn, k) { const n0 = EL.length, r = fn(); const t0 = EL[n0] ? EL[n0].t0 : 0; for (let i = n0; i < EL.length; i++) { EL[i].t0 = t0 + (EL[i].t0 - t0) * k; EL[i].d = Math.max(EL[i].d * k, 1 / FPS); } return t0 + (r - t0) * k; }
function buildPage() {
  R = mulberry(20261207);
  let t;
  // ================= S1 gancho: a pergunta, o Sr. Sabetudo, a lata (0–11 s) =================
  TXT('O que acontece', 110, 160, 92, { f: 'CB', k: .85 }, .3, .8);
  TXT('no seu corpo', 160, 262, 92, { f: 'CB', k: .85 }, 1.15, .7);
  TXT('quando você toma', 120, 360, 78, { f: 'CB', k: .85 }, 1.9, .7);
  BLOB(boxPoly(196, 392, 690, 108), C.mustard, { dx: 10, dy: 8, a: .9, ang: -.2, sp: 14 }, 2.65, .25);
  TXT('ENERGÉTICO?', 220, 480, 104, { f: 'CB', k: .9 }, 2.92, .8);
  PEN([[210, 512], [520, 520], [880, 508]], { w: 5, layer: 'coral', ta: .1, tb: .1 }, 3.75, .25);
  t = squeeze(() => sabetudo(300, 760, 1.0, 'wow', 4.1), .55);
  t = squeeze(() => canDraw(900, 820, .82, t + .1), .7);
  CUE.s1end = t;   // ~ 10.6
  arrow([[560, 900], [640, 1010], [640, 1120]], { w: 4.4 }, t + .05, .4);

  // ================= S2 o corpo; o cérebro (11–30 s) =================
  const bx = 600, by = 1600;
  t = 11.0;
  // silhueta de perfil frontal
  const head = ell(bx, by - 260, 120, 140, 0, 0, TAU, 50);
  PEN(ell(bx, by - 260, 120, 140, 0, 2.2, 2.2 + TAU * 1.02, 50), { w: 2.6 }, t, .5); t += .52;
  PEN([[bx - 46, by - 128], [bx - 50, by - 70], [bx - 210, by - 30], [bx - 260, by + 60], [bx - 270, by + 420]], { w: 2.6 }, t, .5); t += .52;
  PEN([[bx + 46, by - 128], [bx + 50, by - 70], [bx + 210, by - 30], [bx + 260, by + 60], [bx + 270, by + 420]], { w: 2.6 }, t, .5); t += .52;
  const torso = [[bx - 46, by - 128], [bx - 50, by - 70], [bx - 210, by - 30], [bx - 260, by + 60], [bx - 270, by + 420], [bx + 270, by + 420], [bx + 260, by + 60], [bx + 210, by - 30], [bx + 50, by - 70], [bx + 46, by - 128]];
  BLOB(head, P2.body, { dx: 8, dy: 6, a: .45, ang: -.5, sp: 14 }, t, .2);
  BLOB(torso, P2.body, { dx: 8, dy: 6, a: .45, ang: -.5, sp: 16, stop: .85 }, t + .2, .3); t += .55;
  const br = brainPoly(bx, by - 290, 92, 72);
  PEN(br.concat([br[0], br[1]]), { w: 2.4, wob: .8 }, t, .5); t += .52;
  brainFolds(bx, by - 290, 92, 72).forEach((F, i) => PEN(F, { w: 1.6, p: .8 }, t + i * .06, .06)); t += .6;
  BLOB(br, P2.brain, { dx: 7, dy: 5, a: .92, ang: -.5, sp: 9 }, t, .25); t += .27;
  const hp = heartPoly(bx - 40, by + 120, 5.2);
  PEN(hp, { w: 2.6 }, t, .35); t += .37;
  BLOB(hp, P2.heart, { dx: 6, dy: 5, a: .92, ang: -.6, sp: 8 }, t, .2); t += .22;
  TXT('cérebro', bx + 140, by - 390, 50, { f: 'CM' }, t, .35); PEN([[bx + 135, by - 400], [bx + 90, by - 330]], { w: 1.6 }, t + .36, .08); t += .5;
  TXT('coração', bx + 150, by + 60, 50, { f: 'CM' }, t, .35); PEN([[bx + 145, by + 70], [bx + 30, by + 110]], { w: 1.6 }, t + .36, .1); t += .5;
  CUE.brain = [bx, by - 290];
  // cópia ampliada: receptores (corte casado em 17.0)
  const ry0 = 2450, rcx = 600;
  t = 17.4;
  const mem = []; for (let i = 0; i <= 40; i++) { const x = 90 + i * 26; mem.push([x, ry0 + 8 * Math.sin(i * .7)]); }
  PEN(mem, { w: 2.8 }, t, .7); t += .72;
  const recX = [260, 480, 720, 940];
  recX.forEach((x, i) => { PEN([[x - 46, ry0 - 2], [x - 40, ry0 - 60], [x - 20, ry0 - 70], [x - 18, ry0 - 30], [x + 18, ry0 - 30], [x + 20, ry0 - 70], [x + 40, ry0 - 60], [x + 46, ry0 - 2]], { w: 2.6 }, t + i * .22, .2); });
  t += .95;
  recX.forEach((x, i) => BLOB([[x - 46, ry0], [x - 40, ry0 - 60], [x - 20, ry0 - 70], [x - 18, ry0 - 30], [x + 18, ry0 - 30], [x + 20, ry0 - 70], [x + 40, ry0 - 60], [x + 46, ry0]], '#b9a8d6', { dx: 6, dy: 5, a: .85, sp: 7 }, t + i * .06, .06));
  t += .3;
  BLOB([[90, ry0 + 4], [1130, ry0 + 4], [1130, ry0 + 140], [90, ry0 + 140]], P2.brain, { dx: 8, dy: 6, a: .6, ang: .2, sp: 16 }, t, .3); t += .32;
  TXT('receptores', 120, ry0 + 110, 46, { f: 'CM' }, t, .4); t += .45;
  CUE.rec = { ry0, recX };
  // legenda: adenosina / cafeína
  PEN(ell(160, ry0 - 330, 26, 26, 0, 0, TAU * 1.05, 18), { w: 2.4 }, 22.0, .1);
  TXT('adenosina = cansaço', 205, ry0 - 316, 46, { f: 'CM' }, 22.12, .6);
  const hexP = (x, y, r) => Array.from({ length: 7 }, (_, i) => [x + r * Math.cos(i / 6 * TAU), y + r * Math.sin(i / 6 * TAU)]);
  PEN(hexP(160, ry0 - 240, 28), { w: 2.4 }, 25.0, .12); BLOB(hexP(160, ry0 - 240, 28), C.mustard, { dx: 5, dy: 4, a: .95, sp: 7 }, 25.13, .08);
  TXT('cafeína bloqueia', 205, ry0 - 226, 46, { f: 'CM' }, 25.25, .55);
  CUE.molA = 22.6; CUE.molC = 25.9; CUE.block = 27.2;
  TXT('= mais alerta', 620, ry0 + 260, 56, { f: 'CB', k: .85 }, 27.6, .5);
  PEN([[610, ry0 + 280], [960, ry0 + 284]], { w: 4, layer: 'coral' }, 28.15, .2);

  // ================= S3 o coração (30–46 s) =================
  const hy = 3200, hcx = 380;
  t = 30.6;
  const H2 = heartPoly(hcx, hy, 13);
  PEN(H2, { w: 3, ta: .05, tb: .05 }, t, .7); t += .72;
  PEN([[hcx - 40, hy - 150], [hcx - 50, hy - 230], [hcx - 10, hy - 250]], { w: 2.6 }, t, .15); PEN([[hcx + 40, hy - 160], [hcx + 60, hy - 240], [hcx + 110, hy - 230]], { w: 2.6 }, t + .16, .15); t += .34;
  BLOB(H2, P2.heart, { dx: 9, dy: 7, a: .92, holes: [ell(hcx - 90, hy - 80, 40, 22, -.6, 0, TAU, 16)], ang: -.6, sp: 12 }, t, .4); t += .42;
  // medidor
  const gx = 860, gy = 3240, gr = 170;
  PEN(ell(gx, gy, gr, gr, 0, Math.PI, TAU, 40), { w: 2.8 }, t, .4); PEN([[gx - gr, gy], [gx + gr, gy]], { w: 2.4 }, t + .42, .12); t += .58;
  BLOB([...ell(gx, gy, gr, gr, 0, Math.PI, Math.PI * 1.55, 20), [gx, gy]], '#bfd39a', { dx: 6, dy: 5, a: .8, sp: 9 }, t, .1);
  BLOB([...ell(gx, gy, gr, gr, 0, Math.PI * 1.55, Math.PI * 1.8, 12), [gx, gy]], C.mustard, { dx: 6, dy: 5, a: .85, sp: 9 }, t + .1, .08);
  BLOB([...ell(gx, gy, gr, gr, 0, Math.PI * 1.8, TAU, 12), [gx, gy]], C.coral, { dx: 6, dy: 5, a: .8, sp: 9 }, t + .18, .08); t += .3;
  TXT('batimentos', gx - 120, gy + 70, 46, { f: 'CM' }, t, .4); t += .45;
  CUE.gauge = [gx, gy, gr]; CUE.beat0 = 33.4;
  // batimentos acelerando: tiques coral em volta do coração
  const beats = []; { let b = 33.4, iv = .85; while (b < 45.5) { beats.push(b); b += iv; iv = Math.max(.42, iv * .95); } }
  CUE.beats = beats;
  beats.slice(0, 10).forEach((b, i) => { const a = -2.4 + i * .5; PEN([[hcx + Math.cos(a) * 250, hy - 30 + Math.sin(a) * 230], [hcx + Math.cos(a) * 300, hy - 30 + Math.sin(a) * 270]], { w: 3, layer: 'coral', ta: .2, tb: .2 }, b, .06); });
  TXT('pressão ↑', 640, hy + 210, 54, { f: 'CB', k: .85 }, 38.8, .45);
  TXT('palpitações', 640, hy + 290, 54, { f: 'CB', k: .85 }, 42.4, .5);
  warn(1010, hy + 240, 1, 43.2);
  BLOB(H2, P2.heartDk, { dx: 9, dy: 7, a: .5, amp: 1, holes: [ell(hcx - 40, hy - 40, 120, 90, -.4, 0, TAU, 24)], ang: -.6, sp: 12 }, 40.0, .3);

  // ================= S4 o sono (46–63 s) =================
  const sy = 3950;
  t = 46.6;
  // cama
  PEN([[120, sy + 120], [700, sy + 120]], { w: 2.8 }, t, .3); PEN([[120, sy + 40], [120, sy + 200]], { w: 2.8 }, t + .31, .12); PEN([[700, sy + 80], [700, sy + 200]], { w: 2.8 }, t + .44, .1); t += .58;
  const pillow = ell(200, sy + 70, 70, 30, -.1, 0, TAU, 24); PEN(pillow, { w: 2.4 }, t, .2); t += .22;
  const headS = ell(240, sy + 40, 46, 48, 0, 0, TAU, 24); PEN(headS, { w: 2.6 }, t, .2); t += .22;
  // olho aberto, olhando para o relógio
  PEN(ell(258, sy + 30, 9, 6, 0, 0, TAU * 1.05, 10), { w: 2.6 }, t, .06); PEN(ell(262, sy + 30, 3, 3, 0, 0, TAU, 6), { w: 3.4 }, t + .07, .03); t += .14;
  const blanket = [[270, sy + 70], [420, sy + 40], [690, sy + 60], [700, sy + 120], [270, sy + 120]];
  PEN(blanket.slice(0, 4), { w: 2.6 }, t, .3); t += .32;
  BLOB(blanket, P2.bed, { dx: 8, dy: 6, a: .85, ang: -.3, sp: 12 }, t, .2); BLOB(headS, P2.skin, { dx: 6, dy: 5, a: .9, sp: 8 }, t + .2, .08); BLOB(pillow, P2.sheet, { dx: 6, dy: 5, a: .9, sp: 8 }, t + .28, .06); t += .4;
  // relógio
  const ck = [900, sy - 20, 90];
  t = circleStroke(ck[0], ck[1], ck[2], { w: 2.8 }, t, .3) + .02;
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; PEN([[ck[0] + Math.cos(a) * 74, ck[1] + Math.sin(a) * 74], [ck[0] + Math.cos(a) * 84, ck[1] + Math.sin(a) * 84]], { w: 2, ta: .2, tb: .2 }, t + k * .015, .015); }
  t += .22;
  PEN([[ck[0], ck[1]], [ck[0] + 30, ck[1] - 34]], { w: 3.4 }, t, .08); PEN([[ck[0], ck[1]], [ck[0], ck[1] - 66]], { w: 2.6 }, t + .1, .08); t += .22;
  TXT('2:00', ck[0] - 46, ck[1] + 150, 60, { f: 'CB', k: .9 }, t, .3); t += .35;
  BLOB(ell(ck[0], ck[1], ck[2], ck[2], 0, 0, TAU, 30), P2.night, { dx: 7, dy: 6, a: .35, sp: 10 }, t, .15);
  TXT('a cafeína ainda age', 300, sy + 280, 52, { f: 'CM' }, 50.8, .7);
  TXT('por várias horas', 330, sy + 345, 52, { f: 'CM' }, 51.6, .6);
  // ciclo
  const cy0 = sy + 680, cx0 = 600, crr = 210;
  const nodes = [['sono ruim', -Math.PI / 2], ['cansaço', 0], ['energético', Math.PI / 2], ['sono ruim', Math.PI]];
  t = 57.2;
  nodes.forEach(([s, a], i) => {
    const x = cx0 + Math.cos(a) * crr, y = cy0 + Math.sin(a) * crr;
    const w = s.length * 22 + 30; BLOB(boxPoly(x - w / 2, y - 34, w, 64), i === 2 ? C.mustard : '#e8dcc5', { dx: 6, dy: 5, a: .85, sp: 10 }, t, .1);
    TXT(s, x - w / 2 + 14, y + 14, 46, { f: 'CB', k: .85 }, t + .1, .35);
    const a1 = a + .55, a2 = a + Math.PI / 2 - .55;
    if (i < 3) arrow(ell(cx0, cy0, crr, crr, 0, a1, a2, 12), { w: 3.8, head: 18 }, t + .5, .35);
    t += 1.0;
  });
  CUE.cycle = [cx0, cy0, crr];

  // ================= S5 o açúcar (63–75 s) =================
  const uy = 5000;
  t = 63.4;
  const cEnd = squeeze(() => canDraw(240, uy, .6, t), .7);
  // lata aberta: o anel levantado
  PEN([[252, uy - 176], [262, uy - 210], [290, uy - 212]], { w: 2.4 }, cEnd, .1);
  CUE.pop = cEnd + .05;
  // cubos
  let k = 0; t = cEnd + .3;
  const cubes = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4 - row; col++) { const x = 440 + col * 82 + row * 41, y = uy + 200 - row * 78; cubes.push([x, y]); }
  cubes.forEach(([x, y], i) => { const P = boxPoly(x, y, 68, 66); PEN(P.concat([P[0]]), { w: 2.3 }, t + i * .2, .14); BLOB(P, P2.sugar, { dx: 5, dy: 4, a: .9, sp: 7 }, t + i * .2 + .1, .06); PEN([[x + 8, y + 12], [x + 20, y + 10]], { w: 1.2, layer: 'light' }, t + i * .2 + .15, .03); });
  CUE.cubes = cubes.map((_, i) => t + i * .2);
  t += cubes.length * .2 + .2;
  // balança
  const scx = 960, scy = uy + 170;
  PEN(boxPoly(scx - 110, scy, 220, 90).concat([[scx - 110, scy]]), { w: 2.6 }, t, .3); circleStroke(scx, scy + 45, 30, { w: 2.2 }, t + .32, .12);
  PEN([[scx, scy + 45], [scx + 22, scy + 28]], { w: 3, layer: 'coral' }, t + .46, .06);
  BLOB(boxPoly(scx - 110, scy, 220, 90), '#c9d3d8', { dx: 7, dy: 5, a: .85, sp: 10 }, t + .52, .1); t += .7;
  TXT('peso', scx - 50, scy + 150, 48, { f: 'CM' }, t, .25); t += .3;
  // dente
  const tooth = [[860, uy - 180], [900, uy - 200], [940, uy - 186], [980, uy - 200], [1020, uy - 180], [1010, uy - 100], [990, uy - 20], [966, uy - 30], [950, uy - 90], [930, uy - 90], [914, uy - 30], [890, uy - 20], [870, uy - 100]];
  PEN(tooth.concat([tooth[0]]), { w: 2.6 }, t, .4); BLOB(tooth, P2.tooth, { dx: 6, dy: 5, a: .9, holes: [ell(990, uy - 150, 12, 9, 0, 0, TAU, 12)], sp: 8 }, t + .42, .12);
  BLOB(ell(990, uy - 150, 12, 9, 0, 0, TAU, 12), '#6b4a3a', { dx: 3, dy: 2, a: .85, sp: 4 }, t + .56, .05); t += .65;
  TXT('cáries', 880, uy + 30, 48, { f: 'CM' }, t, .3); t += .4;
  TXT('metabolismo', 420, uy + 380, 52, { f: 'CM' }, 72.0, .5);

  // ================= S6 o alerta: somar a cafeína do dia (75–89 s) =================
  const ay = 5800;
  t = 75.6;
  warn(160, ay - 320, 1.1, t); t += .7;
  TXT('crianças e adolescentes:', 250, ay - 320, 50, { f: 'CB', k: .85 }, t, .8);
  TXT('evitem energéticos', 250, ay - 262, 50, { f: 'CB', k: .85 }, t + .85, .6);
  PEN([[248, ay - 240], [620, ay - 236]], { w: 4, layer: 'coral' }, t + 1.5, .2);
  // xícara de café
  t = 81.0;
  const cup = [[120, ay - 40], [260, ay - 40], [248, ay + 90], [132, ay + 90]];
  PEN(cup.concat([cup[0]]), { w: 2.6 }, t, .3); PEN(ell(272, ay + 20, 28, 34, 0, -1.4, 1.4, 14), { w: 2.4 }, t + .32, .1);
  BLOB(cup, '#efe6d6', { dx: 6, dy: 5, a: .8, sp: 9 }, t + .44, .08); BLOB(ell(190, ay - 40, 66, 10, 0, 0, TAU, 20), P2.coffee, { dx: 4, dy: 3, a: .9, sp: 6 }, t + .52, .06);
  TXT('café', 140, ay + 150, 46, { f: 'CM' }, t + .6, .25);
  PEN([[300, ay + 20], [330, ay + 20]], { w: 3 }, t + .9, .06); PEN([[315, ay + 5], [315, ay + 35]], { w: 3 }, t + .97, .06);
  squeeze(() => canDraw(420, ay + 20, .34, t + 1.1), .55);
  PEN([[500, ay + 20], [530, ay + 20]], { w: 3 }, 84.4, .06); PEN([[515, ay + 5], [515, ay + 35]], { w: 3 }, 84.47, .06);
  const tub = [[560, ay - 60], [700, ay - 60], [700, ay + 100], [560, ay + 100]];
  PEN(tub.concat([tub[0]]), { w: 2.6 }, 84.6, .3); PEN([[552, ay - 60], [708, ay - 60], [708, ay - 90], [552, ay - 90], [552, ay - 60]], { w: 2.4 }, 84.92, .2);
  BLOB(tub, P2.tub, { dx: 6, dy: 5, a: .85, sp: 9 }, 85.14, .1);
  TXT('pré-treino', 548, ay + 160, 46, { f: 'CM' }, 85.3, .3);
  // medidor somando
  const mx = 900, mTop = ay - 260, mH = 400;
  PEN(boxPoly(mx, mTop, 110, mH).concat([[mx, mTop]]), { w: 2.8 }, 81.4, .4);
  [[83.2, 120, C.mustard], [85.0, 150, C.mustard], [86.6, 110, C.coral]].reduce((acc, [tt, hh, col]) => { BLOB(boxPoly(mx + 6, mTop + mH - acc - hh, 98, hh - 4), col, { dx: 6, dy: 4, a: .9, ang: 0, sp: 9 }, tt, .3); return acc + hh; }, 0);
  TXT('cafeína do dia', mx - 70, mTop - 30, 44, { f: 'CM' }, 82.0, .4);
  PEN([[mx - 20, mTop + 40], [mx + 130, mTop + 40]], { w: 3, layer: 'coral' }, 87.2, .2);
  TXT('limite', mx + 120, mTop + 52, 40, { f: 'CM', layer: 'coral' }, 87.45, .25);

  // ================= S7 enquete e despedida (89–111 s) =================
  const qy = 6450;
  t = 89.4;
  TXT('E você?', 140, qy - 420, 90, { f: 'CB', k: .9 }, t, .5); t += .6;
  const opts = ['TODOS OS DIAS', 'ÀS VEZES', 'NUNCA'];
  opts.forEach((s, i) => { const y = qy - 300 + i * 120; boxDraw(140, y, 60, 60, {}, t, .2); TXT(s, 230, y + 50, 62, { f: 'CB', k: .85 }, t + .22, .5); t += .8; });
  BLOB(boxPoly(140, qy - 180, 60, 60), C.mustard, { dx: 5, dy: 4, a: .9, sp: 8, stop: .6 }, t, .2); t += .3;   // um quadrinho pela metade
  t = squeeze(() => sabetudo(860, qy - 160, .82, 'down', 93.0), .6);
  arrow([[800, qy + 260], [760, qy + 380], [700, qy + 470]], { w: 4.6 }, t + .1, .5);
  TXT('comenta aqui!', 160, qy + 420, 72, { f: 'CB', k: .9 }, t + .7, .6);
  BLOB(boxPoly(140, qy + 360, 520, 90), C.mustard, { dx: 8, dy: 6, a: .6, sp: 12 }, t + 1.4, .25);
  TXT('Siga o Sr. Sabetudo!', 180, qy + 560, 74, { f: 'CB', k: .9 }, 101.0, .9);
  PEN([[170, qy + 590], [820, qy + 598]], { w: 5, layer: 'coral' }, 102.0, .3);
  TXT('qual o próximo item?', 220, qy + 650, 56, { f: 'CM' }, 102.4, .7);
  CUE.done = 106.0;

  // ================= câmera =================
  const zW = .9;   // largura inteira da página
  CAM = [
    { t: 0, x: 520, y: 330, z: 1.35, r: -1.5, k: 'd' },
    { t: 3.9, x: 540, y: 360, z: 1.3, r: -1.2, k: 'd' },
    { t: 4.8, x: 590, y: 900, z: 1.08, r: .6, k: 'g' },             // pinça: o Sabetudo e a lata
    { t: 10.7, x: 590, y: 910, z: 1.06, r: .4, k: 'd' },
    { t: 11.6, x: 600, y: 1720, z: 1.08, r: -.8, k: 'g' },          // o corpo
    { t: 15.6, x: 600, y: 1700, z: 1.1, r: -.6, k: 'd' },
    { t: 16.95, x: CUE.brain[0], y: CUE.brain[1] + 40, z: 3.2, r: -.6, k: 'i' },   // push no cérebro…
    { t: 16.95, x: 610, y: 2440, z: 3.2 * 92 / 520, r: .8, k: 'c' },  // …corte casado: os receptores
    { t: 17.8, x: 610, y: 2500, z: 1.08, r: .8, k: 'g' },
    { t: 29.6, x: 610, y: 2500, z: 1.1, r: .4, k: 'd' },
    { t: 30.6, x: 600, y: 3330, z: 1.04, r: -1.0, k: 'g' },         // o coração
    { t: 46.0, x: 600, y: 3330, z: 1.06, r: -.6, k: 'd' },
    { t: 46.8, x: 580, y: 4150, z: 1.15, r: 1.5, k: 'g' },          // giro: a cama
    { t: 56.6, x: 580, y: 4160, z: 1.12, r: 1.0, k: 'd' },
    { t: 57.4, x: 600, y: 4760, z: 1.12, r: -1.0, k: 'g' },         // o ciclo
    { t: 62.8, x: 600, y: 4770, z: 1.12, r: -.6, k: 'd' },
    { t: 63.6, x: 600, y: 5210, z: 1.05, r: .8, k: 'g' },           // o açúcar
    { t: 74.8, x: 600, y: 5220, z: 1.06, r: .5, k: 'd' },
    { t: 75.6, x: 600, y: 5820, z: 1.04, r: -.8, k: 'g' },          // o alerta
    { t: 88.8, x: 600, y: 5830, z: 1.05, r: -.5, k: 'd' },
    { t: 89.6, x: 600, y: 6660, z: .97, r: .7, k: 'g' },            // a enquete
    { t: 104.8, x: 600, y: 6670, z: .98, r: .3, k: 'd' },
    { t: 106.6, x: 600, y: 3420, z: 1920 / 7150, r: 0, k: 'g' },   // a página inteira
    { t: FULL, x: 600, y: 3420, z: 1920 / 7150, r: 0, k: 'd' }];
  CUE.beats.slice(0, 14).forEach(b => { /* punch-ins leves no coração */ });
  [33.4, 37.2, 41.0, 44.2].forEach(b => { const i = CAM.findIndex(c => c.t > b); const base = { x: 600, y: 3330, r: -.8 }; CAM.splice(i, 0, { t: b, ...base, z: 1.05, k: 'd' }, { t: b + .14, ...base, z: 1.12, k: 'p' }, { t: b + .7, ...base, z: 1.05, k: 'g' }); });
  CAM.forEach((b, i) => { if (i && (b.k === 'g' || b.k === 'p' || b.k === 'i') && b.t > CAM[i - 1].t) SFX.push({ t: CAM[i - 1].t, type: b.k === 'p' ? 'punch' : 'gesture', d: b.t - CAM[i - 1].t, pan: 0 }); });
  SFX.push({ t: 16.95, type: 'cut', d: 0, pan: 0 }, { t: CUE.pop, type: 'pop', d: 0, pan: -.3 });
  CUE.beats.forEach(b => SFX.push({ t: b, type: 'beat', d: 0, pan: -.2 }));
  CUE.cubes.forEach(b => SFX.push({ t: b, type: 'cube', d: 0, pan: .1 }));
  [.0, .55, 1.1, 1.65].forEach((o, i) => SFX.push({ t: CUE.molA + o, type: 'plic', d: 0, pan: -.4 + i * .3 }));
  [.0, .5, 1.0, 1.5].forEach((o, i) => SFX.push({ t: CUE.molC + o, type: 'plicC', d: 0, pan: -.4 + i * .3 }));

  // ================= atores em tela: moléculas, ponteiro =================
  // adenosina chega e encaixa (22.6–24.8); a cafeína chega (25.9–27.4), ocupa e a adenosina é empurrada para fora
  DYN.push({ t0: CUE.molA - .1, t1: 30.6, draw(t, c) {
    const { ry0, recX } = CUE.rec;
    ctx.save(); ctx.lineWidth = 3.2 * c.z; ctx.lineCap = 'round';
    recX.forEach((x, i) => {
      const ta = CUE.molA + i * .55, tc = CUE.molC + i * .5;
      // adenosina
      let ua = eio(clamp((t - ta) / 1.0)), ax = lerp(x - 180 + i * 40, x, ua), ay = lerp(ry0 - 380, ry0 - 52, ua);
      if (t > tc) { const v = eo(clamp((t - tc - .2) / .8)); ax = lerp(x, x + 120 + 30 * i, v) - 0; ay = lerp(ry0 - 52, ry0 - 300 - 30 * (i % 2), v); }
      if (t > ta - .05) {
        const [X, Y] = toScreen(c, ax, ay);
        ctx.strokeStyle = '#43362e'; ctx.fillStyle = '#f3eadb'; ctx.beginPath(); ctx.arc(X, Y, 24 * c.z, 0, TAU); ctx.fill(); ctx.stroke();
      }
      // cafeína
      if (t > tc - .05) {
        const u = eio(clamp((t - tc) / .9)), cx_ = lerp(x + 200, x, u), cy_ = lerp(ry0 - 420, ry0 - 48, u), [X, Y] = toScreen(c, cx_, cy_);
        ctx.fillStyle = '#f1c04f'; ctx.strokeStyle = '#43362e'; ctx.beginPath();
        for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + c.r; const px = X + 28 * c.z * Math.cos(a), py = Y + 28 * c.z * Math.sin(a); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.fill(); ctx.stroke();
        if (t > CUE.block + i * .15) { const [Bx, By] = toScreen(c, x + 70, ry0 - 150); ctx.strokeStyle = '#dc6a4c'; ctx.lineWidth = 4 * c.z; const s = 14 * c.z * eo(clamp((t - CUE.block - i * .15) / .2));
          ctx.beginPath(); ctx.moveTo(Bx - s, By - s); ctx.lineTo(Bx + s, By + s); ctx.moveTo(Bx + s, By - s); ctx.lineTo(Bx - s, By + s); ctx.stroke(); ctx.lineWidth = 3.2 * c.z; }
      }
    });
    ctx.restore(); } });
  // ponteiro do medidor: sobe com os batimentos
  DYN.push({ t0: 32.6, t1: 47.0, draw(t, c) {
    const [gx, gy, gr] = CUE.gauge, v = clamp((t - 33.4) / 11), a = Math.PI * (1.12 + .74 * eio(v)) + .03 * Math.sin(t * 9) * v;
    const [X, Y] = toScreen(c, gx, gy), [X2, Y2] = toScreen(c, gx + Math.cos(a) * gr * .85, gy + Math.sin(a) * gr * .85);
    ctx.save(); ctx.strokeStyle = '#43362e'; ctx.lineWidth = 5 * c.z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X2, Y2); ctx.stroke();
    ctx.fillStyle = '#43362e'; ctx.beginPath(); ctx.arc(X, Y, 9 * c.z, 0, TAU); ctx.fill(); ctx.restore(); } });
  // coração pulsando: um halo coral que bate junto
  DYN.push({ t0: 33.3, t1: 46.0, draw(t, c) {
    let k = -1; for (let i = 0; i < CUE.beats.length; i++) if (t >= CUE.beats[i]) k = i; if (k < 0) return;
    const u = (t - CUE.beats[k]) / .35; if (u > 1) return;
    const [X, Y] = toScreen(c, 380, 3200); ctx.save(); ctx.strokeStyle = `rgba(220,106,76,${.55 * (1 - u)})`; ctx.lineWidth = 6 * c.z;
    ctx.beginPath(); ctx.arc(X, Y - 20 * c.z, (240 + 60 * u) * c.z, 0, TAU); ctx.stroke(); ctx.restore(); } });

  // ================= legendas (o texto do roteiro, lido) =================
  const L = [
    [.6, 'E se eu te mostrasse o que acontece dentro do seu corpo depois de um energético?'],
    [11.6, 'Quando você toma energético, a cafeína começa a agir no seu cérebro.'],
    [17.8, 'Ela bloqueia a adenosina, que ajuda o corpo a perceber o cansaço.'],
    [24.4, 'Resultado: mais alerta, mesmo quando o corpo precisa descansar.'],
    [30.8, 'Mas não é só o cérebro que sente os efeitos.'],
    [35.4, 'Conforme a dose e a sensibilidade, o coração pode acelerar e a pressão subir.'],
    [42.4, 'Algumas pessoas também sentem palpitações.'],
    [46.8, 'E o efeito da cafeína pode durar várias horas.'],
    [51.6, 'Você pode ter dificuldade para dormir, mesmo sentindo que o efeito passou.'],
    [57.4, 'E dormir mal faz você acordar cansado... e querer mais uma lata.'],
    [63.6, 'Outro detalhe que muita gente ignora: o açúcar.'],
    [68.4, 'Algumas versões têm muito. Em excesso: peso, cáries e problemas metabólicos.'],
    [75.8, 'Atenção: crianças e adolescentes devem evitar bebidas energéticas.'],
    [81.2, 'Adultos: observem a cafeína total do dia — café, energéticos e pré-treino.'],
    [89.6, 'E você? Toma energético todos os dias, às vezes ou nunca?'],
    [95.2, 'Comenta aqui embaixo e compartilha com quem não começa o dia sem uma lata!'],
    [101.2, 'Siga o Sr. Sabetudo e comente: qual o próximo item você quer ver?'],
  ];
  VOC = { cues: L.map(([t0, text], i) => ({ id: 'c' + i, t0, t1: i < L.length - 1 ? L[i + 1][0] - .15 : 106.4, text })) };
}
