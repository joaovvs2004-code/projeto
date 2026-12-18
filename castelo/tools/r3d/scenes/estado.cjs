// Estado do mundo do CASTELO MEDIEVAL em função do tempo GLOBAL do vídeo (s): câmera (18 planos, com cortes nas
// respirações da voz), luz de um dia inteiro, a obra peça por peça, o apresentador soldado (posição, poses, rosto),
// os figurantes (trabalhadores, guardas, moradores, mercador, invasores) e os adereços (escadas, balsa, tábuas, aríete,
// carroça, estandarte roxo, pássaros). Todos os tempos vêm das palavras da narração (src/timeline.json), seguindo
// castelo/ROTEIRO.md cena a cena. O mesmo módulo alimenta o render (scenes/todo.cjs) e o som (tools/eventos.cjs).
const fs = require('fs');
const path = require('path');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'src', 'timeline.json'), 'utf8'));
const TER = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tex', 'terreno_h.json'), 'utf8'));
const FPS = TL.fps;
const PI = Math.PI, TAU = 2 * Math.PI;

const cl = (u, a = 0, b = 1) => Math.min(b, Math.max(a, u));
const ss = u => { const c = cl(u); return c * c * (3 - 2 * c); };
const sm = (a, b, t) => ss((t - a) / (b - a));
const eo = u => 1 - Math.pow(1 - cl(u), 3);
const ei = u => Math.pow(cl(u), 3);
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
const bump = (t, a, b) => (t > a && t < b) ? Math.sin(PI * (t - a) / (b - a)) : 0;
const nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const norm = s => s.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');
const yawTo = (dx, dz) => Math.atan2(-dx, dz);   // giro para olhar na direção (dx, dz) (mesma convenção de rotY no shader)

// tempo global do início de uma palavra
function W(cue, word, n = 0) {
  const C = TL.cues.find(c => c[0] === cue); const ws = C[3].replace(/\*/g, '').split(' '); const w = norm(word);
  for (const exact of [true, false]) {
    let seen = 0;
    for (let j = 0; j < ws.length; j++) { const x = norm(ws[j]); if ((exact ? x === w : x.startsWith(w)) && seen++ === n) return C[4][j][0]; }
  }
  throw new Error(`palavra "${word}" fora da fala ${cue}`);
}
const S = {}; TL.scenes.forEach(([t, n]) => { S[n] = t; });   // início de cada plano (c01..c18)
const SC = TL.scenes.map(s => s[0]).concat([TL.dur]);
const sceneIdx = t => { let i = 0; while (i < SC.length - 2 && t >= SC[i + 1]) i++; return i; };

// Hermite (Catmull-Rom com tempos desiguais)
function spline(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const t1 = k1[0], t2 = k2[0], h = t2 - t1, u = (t - t1) / h;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const out = [];
  for (let j = 1; j < k1.length; j++) {
    const m1 = i === 0 ? 0 : (k2[j] - k0[j]) / (t2 - k0[0]) * h;
    const m2 = i + 1 === n - 1 ? 0 : (k3[j] - k1[j]) / (k3[0] - t1) * h;
    out.push(h00 * k1[j] + h10 * m1 + h01 * k2[j] + h11 * m2);
  }
  return out;
}

// ------------------------------------------------------------------ terreno (o mesmo do shader) para pôr gente no chão
const G0 = 1.0, WL = -1.0, OW = 32, IW = 18;
function hv(i, j) { i = cl(i, 0, TER.N - 1); j = cl(j, 0, TER.N - 1); return TER.h[j * TER.N + i]; }
function groundY(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) < 46.5) return G0;
  const gx = (x - TER.X0) / TER.CELL, gz = (z - TER.Z0) / TER.CELL;
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const a = hv(i, j), c = hv(i + 1, j + 1);
  if (fx > fz) { const b = hv(i + 1, j); return a + (b - a) * fx + (c - b) * fz; }
  const b = hv(i, j + 1); return a + (c - b) * fx + (b - a) * fz;
}

// ------------------------------------------------------------------ eventos (também usados pelo som)
const T_ = {
  wall0: W('c01', 'muros') + 0.02, wall1: W('c01', 'castelo') + 0.05,
  ladders: W('c02', 'vulneráveis') - 0.02, pennant: W('c02', 'invasão') + 0.02,
  snap: W('c03', 'então'), scaf: W('c03', 'adiciona'), tow0: W('c03', 'torres'), guards: W('c03', 'observação'), banners: W('c03', 'reforçar'),
  shields: W('c04', 'invasores'), reach: W('c04', 'aproximar'), hand: W('c04', 'muralhas'),
  retreat1: W('c05', 'então'), dig0: W('c05', 'você') - 0.15, sluice: W('c05', 'fosso') + 0.05, ring: W('c05', 'castelo'),
  ladderFail: W('c06', 'atravessar'), plankSplash: W('c06', 'atravessar') + 0.62, wide: W('c06', 'muito'),
  whip7: S.c07, bridge7: W('c07', 'problema'), push7: W('c07', 'entrada') - 0.2, door7: W('c07', 'principal'),
  pry: W('c08', 'então'), dbBuild: W('c08', 'ponte') - 0.15, raise: W('c08', 'levantada'), stop8: W('c08', 'impedir'), vertical: W('c08', 'invasores'),
  gate9: W('c09', 'portão'), knock: W('c09', 'proteção') + 0.05,
  ramBack: W('c10', 'então'), gate10: W('c10', 'portão'), gatehouse: W('c10', 'entrada'), slam: W('c10', 'defensiva') + 0.52,
  inner: W('c11', 'muralhas'), towers2: W('c11', 'torres'),
  keep0: W('c12', 'fortaleza'), chests: W('c12', 'proteger'), keepBanner: W('c12', 'castelo'),
  rub: W('c13', 'agora'), horn: W('c13', 'hora'), test: W('c13', 'teste'),
  raft: W('c14', 'invasores'), tip: W('c14', 'atravessar'), planks14: W('c14', 'fosso'),
  ladder15: W('c15', 'muralhas'), whip15: W('c15', 'e') - 0.05, ramStop: W('c15', 'entrada'),
  layer0: W('c16', 'cada'), regroup: W('c16', 'dificulta'), giveUp: W('c16', 'invasão'),
  birds: W('c17', 'parabéns'), moat17: W('c17', 'castelo'), hero: W('c17', 'sistema'),
  comment: W('c18', 'comente'), follow: W('c18', 'siga'), thumbBack: W('c18', 'construções'),
};
// torres de canto: SO, SE, NE, NO uma depois da outra
const TOW = [0, 1, 2, 3].map(i => T_.tow0 + 0.38 * i);
const TOWD = 0.95;

// ------------------------------------------------------------------ luz de um dia inteiro
const L = (sun, sunCol, skyTop, skyHor, amb, night = 0) => ({ sun: nrm(sun), sunCol, skyTop, skyHor, amb, night });
const MORNING = L([0.80, 0.50, 0.42], [1.72, 1.58, 1.38], [0.20, 0.46, 0.90], [0.72, 0.84, 0.96], [0.46, 0.55, 0.74]);
const MIDDAY = L([0.32, 0.90, 0.36], [1.78, 1.70, 1.54], [0.16, 0.43, 0.92], [0.64, 0.80, 0.97], [0.45, 0.55, 0.75]);
const EARLYPM = L([-0.36, 0.76, 0.48], [1.78, 1.64, 1.44], [0.17, 0.43, 0.90], [0.68, 0.81, 0.95], [0.45, 0.54, 0.73]);
const LATEPM = L([-0.62, 0.40, 0.52], [1.86, 1.50, 1.08], [0.22, 0.42, 0.80], [0.90, 0.80, 0.68], [0.45, 0.47, 0.62]);
const SUNSET = L([-0.80, 0.17, 0.48], [1.95, 1.16, 0.62], [0.25, 0.31, 0.62], [1.00, 0.62, 0.40], [0.42, 0.37, 0.52], 0.5);
const SUNSET2 = L([-0.82, 0.12, 0.46], [1.75, 0.95, 0.50], [0.20, 0.25, 0.55], [0.95, 0.55, 0.38], [0.38, 0.33, 0.50], 0.65);
const DUSK = L([-0.84, 0.10, 0.42], [1.35, 0.66, 0.36], [0.11, 0.14, 0.34], [0.74, 0.44, 0.37], [0.32, 0.29, 0.45], 0.85);
const DUSK2 = L([-0.86, 0.07, 0.40], [1.15, 0.54, 0.30], [0.08, 0.10, 0.27], [0.62, 0.36, 0.33], [0.29, 0.26, 0.42], 1.0);
const LK = [[0, MORNING], [S.c05 - 0.01, MORNING], [S.c05, MIDDAY], [S.c11 - 0.01, MIDDAY], [S.c11, EARLYPM], [S.c13 - 0.01, EARLYPM],
  [S.c13, LATEPM], [63.2, LATEPM], [S.c17, SUNSET], [S.c18 - 0.01, SUNSET2], [S.c18, DUSK], [TL.dur, DUSK2]];
function light(t) {
  let i = 0; while (i < LK.length - 2 && t > LK[i + 1][0]) i++;
  const [ta, A] = LK[i], [tb, B] = LK[i + 1]; const k = tb > ta ? ss((t - ta) / (tb - ta)) : 1;
  const o = {}; for (const key of ['sun', 'sunCol', 'skyTop', 'skyHor', 'amb', 'night']) o[key] = mix(A[key], B[key], k);
  o.sun = nrm(o.sun); return o;
}

// ------------------------------------------------------------------ câmera: um conjunto de chaves por plano
// [t, pos(3), alvo(3), focal]; entre planos há corte seco (as transições contínuas repetem a chave)
const KNP = [-55, 4.4, 79];                                  // topo do mirante
const toC = nrm([55, 0, -79]);                              // direção do mirante para o castelo
const CAMS = {
  c01: [[0.0, -128, 74, 156, 0, 2, 6, 1.0], [1.5, -104, 44, 128, -4, 3, 14, 1.05], [3.0, -66.5, 9.0, 93.0, -8, 4.5, 34, 1.12]],
  c02: [[S.c02, 60, 2.4, 38, 36, 4, 6, 1.1], [4.45, 55, 2.6, 21, 34, 5, 5, 1.1], [5.6, 43, 6.2, 12.5, 33, 8, 5, 1.15], [6.85, 38.6, 9.6, 9.6, 32.6, 9.4, 4.6, 1.2],
    [7.3, 38.4, 9.8, 9.4, 32.4, 10.4, 4.6, 1.2], [7.7, 38.0, 10.4, 9.4, 70, 40, 30, 1.1]],
  c03: [[S.c03, 4, 150, 22, 0, 0, 2, 1.0], [9.6, 34, 100, 58, 6, 4, 8, 1.0], [11.6, 62, 44, 56, 30, 8, 24, 1.05], [13.1, 39.5, 15.0, 43.5, 32, 10.6, 30.5, 1.2]],
  c04: [[S.c04, 33.0, 12.3, 28.0, 58, 1.5, 16, 1.0], [14.5, 33.4, 12.2, 27.4, 56, 1.2, 12, 1.0], [15.4, 49.5, 10.0, 16.0, 34.0, 4.0, 9.0, 1.3],
    [16.2, 47.0, 6.5, 8.0, 34.4, 3.2, 7.2, 1.3], [17.0, 44.6, 3.6, 4.6, 34.6, 2.0, 6.6, 1.3]],
  c05: [[S.c05, 42.6, 1.7, 6.6, 39.6, 1.1, 4.0, 1.15], [17.7, 44, 9, 14, 30, 2, 2, 1.05], [18.5, 84, 70, 92, 0, 0, 0, 1.0], [20.4, 30, 88, 122, 0, 0, 6, 1.0]],
  c06: [[S.c06, 44.2, -0.25, -24, 46, 0.9, 2, 1.05], [22.6, 44.6, 0.05, -8, 49, 1.8, 5, 1.1], [23.1, 45.6, 0.4, -8.5, 47, 2.0, 5, 1.05],
    [24.6, 59, 3.8, -25, 41, 5, 4, 1.0]],
  c07: [[S.c07, 58, 3.8, -18, 46, 3, 12, 1.0], [25.25, 32, 4.0, 68, 0, 4, 38, 1.05], [26.5, 8, 2.3, 68, 0, 3.2, 34, 1.1],
    [27.5, 0.6, 2.7, 42.6, 0, 2.8, 32.7, 1.1], [28.6, 0.4, 2.7, 41.7, 0, 2.8, 32.7, 1.12]],
  c08: [[S.c08, 3.2, 2.7, 41.4, 0, 0.7, 44.6, 1.1], [29.7, 1.0, 3.5, 50, -2, 1.5, 40, 1.0], [30.4, -15.5, 0.3, 46.5, 0, 2.6, 41, 1.0],
    [35.2, -17.5, 0.05, 44.0, 0, 3.6, 40.5, 1.0]],
  c09: [[S.c09, 1.8, 3.0, 63, 0, 3.0, 40, 1.05], [36.6, 1.6, 3.0, 51, 0, 3.4, 34, 1.1], [37.3, 1.3, 3.0, 44.0, 0, 3.8, 33, 1.12], [38.1, 1.25, 3.0, 43.4, 0, 3.8, 33, 1.12]],
  c10: [[S.c10, 0, 2.0, 68, 0, 5.2, 34, 1.15], [42.8, 0, 9.0, 69, 0, 8.4, 34, 1.15]],
  c11: [[S.c11, 0, 9.0, 69, 0, 8.4, 34, 1.15], [43.9, 0, 27, 64, 0, 6, 16, 1.05], [45.3, 0, 50, 90, 0, 0, 2, 1.0], [46.6, 0, 52, 80, 0, 0, 0, 1.0]],
  c12: [[S.c12, 11.8, 1.3, 16.8, 0, 9, 0, 1.0], [48.0, 12.0, 4.0, 16.0, 0, 12, 0, 1.0], [49.7, 6.0, 14, 21.0, 0, 18, 0, 1.0], [50.7, 4.0, 26, 20.0, 0, 24, 0, 1.0],
    [51.5, 9.0, 28, 9.5, 40, 4, 42, 1.0]],
  c13: [[S.c13, -0.5, 21.8, 3.6, 55, 7, 66, 1.2], [53.15, -0.48, 21.75, 3.62, 56, 5, 67, 1.22], [53.7, -0.48, 21.75, 3.62, 58, 2.6, 68, 4.0]],
  c14: [[S.c14, 58, 2.4, 23, 44, 0.3, 18.5, 1.1], [55.1, 46.0, -0.3, 27, 45.0, -0.4, 19, 1.1], [56.9, 42.6, 0.0, 22.5, 49.0, 0.5, 21.0, 1.1]],
  c15: [[S.c15, 52.5, 1.5, 15.0, 49.3, 1.7, 18.6, 1.1], [57.75, 54.5, 2.6, 14.0, 33, 9, 8, 1.0], [58.15, 54.0, 2.8, 13.0, 33, 7, 6, 1.0],
    [58.55, 24, 3.2, 67, 0, 4, 44, 1.05], [59.85, 16, 2.3, 61, 0, 3.6, 42, 1.1]],
  c16: [[S.c16, 0, 15, 57, 0, 6, 36, 1.05], [61.0, 0, 70, 60, 0, 0, 14, 1.0], [62.5, 0, 140, 47, 0, 0, 4, 1.0], [64.15, 0, 160, 40, 0, 0, 2, 1.0]],
  c17: [[S.c17, KNP[0] - toC[0] * 5.6 + 0.82 * 1.3, KNP[1] + 2.7, KNP[2] - toC[2] * 5.6 + 0.57 * 1.3, -14, 6, 24, 1.1], [64.9, -51, 9.5, 74, 0, 8, 16, 1.05], [65.8, -30, 13, 56, 0, 9, 14, 1.0],
    [66.35, -12, 14, 45, 0, 10, 10, 1.0], [67.1, 0, 21, 30, 0, 14, 0, 1.0], [67.85, 20, 25, 18, 0, 15, 0, 1.0], [68.65, 30, 33, 46, 0, 8, 0, 1.0],
    [69.45, 32, 40, 70, 0, 5, 0, 1.0], [70.2, 31, 41, 72, 0, 5, 0, 1.0]],
  c18: [[S.c18, KNP[0] - toC[0] * 4.4, KNP[1] + 1.75, KNP[2] - toC[2] * 4.4, KNP[0], KNP[1] + 1.5, KNP[2], 1.45],
    [TL.dur, KNP[0] - toC[0] * 2.9, KNP[1] + 1.72, KNP[2] - toC[2] * 2.9, KNP[0], KNP[1] + 1.55, KNP[2], 1.55]],
};
function camAt(t) {
  const i = sceneIdx(t); const name = TL.scenes[i][1];
  const c = spline(CAMS[name], t);
  return { pos: c.slice(0, 3), tgt: c.slice(3, 6), focal: c[6] };
}
// chicotes de câmera: desfoque de movimento com subquadros
const WHIPS = [[7.35, S.c03], [S.c07, 25.2], [58.1, 58.6]];
const blurAt = t => WHIPS.some(([a, b]) => t >= a - 0.02 && t <= b + 0.02) ? 4 : 1;

// ------------------------------------------------------------------ apresentador: caminho dos pés [t, x, y, z]
// dois pontos no mesmo instante = troca de lugar no corte
const TWR = [34.0, 10.0, 30.6];      // topo da torre sudeste, junto à ameia leste
const PATH = [
  [0, ...KNP], [S.c04, ...KNP],
  [S.c04, ...TWR], [S.c06, ...TWR],
  [S.c06, 31.7, 7.0, 3.0], [S.c07, 31.7, 7.0, 3.0],
  [S.c07, 0.6, 7.0, 31.3], [30.2, 0.6, 7.0, 31.3], [31.5, -3.45, 7.0, 31.9], [S.c09, -3.45, 7.0, 31.9],
  [S.c09, -1.6, 7.0, 31.5], [S.c10, -1.6, 7.0, 31.5],
  [S.c10, -2.25, G0, 41.0], [39.35, -2.25, G0, 41.0], [40.4, 0.0, G0, 45.2], [S.c11, 0.0, G0, 45.2],
  [S.c11, -12.0, 7.0, 31.6], [S.c12, -12.0, 7.0, 31.6],
  [S.c12, 5.4, G0, 13.0], [S.c13, 5.4, G0, 13.0],
  [S.c13, 1.44, 19.0, 5.09], [S.c17, 1.44, 19.0, 5.09],
  [S.c17, ...KNP], [TL.dur, ...KNP],
];
function feet(t) {
  let i = 0; while (i < PATH.length - 2 && t >= PATH[i + 1][0]) i++;
  const a = PATH[i], b = PATH[i + 1];
  if (b[0] <= a[0]) return b.slice(1);
  const k = ss((t - a[0]) / (b[0] - a[0]));
  const p = [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
  if (Math.abs(b[2] - a[2]) > 0.05) p[1] = mix(a[2], b[2], ss((t - a[0]) / (b[0] - a[0]) * 1.4 - 0.2));
  return p;
}
const DIST = []; { let d = 0, pr = feet(0); for (let f = 0; f <= Math.ceil(TL.dur * FPS) + 2; f++) { const q = feet(f / FPS); const s = Math.hypot(q[0] - pr[0], q[2] - pr[2]); if (s < 0.5) d += s; DIST.push(d); pr = q; } }
const distAt = t => { const f = cl(t * FPS, 0, DIST.length - 1); const i = Math.floor(f); return DIST[i] + (DIST[Math.min(i + 1, DIST.length - 1)] - DIST[i]) * (f - i); };

// para onde ele olha quando parado: [t, yaw, giro instantâneo?]
const Y = { toCastle: yawTo(55, -79), east: yawTo(1, 0), west: yawTo(-1, 0), south: yawTo(0, 1), north: yawTo(0, -1), se: yawTo(1, 1) };
const FACE = [
  [0, Y.toCastle, 1], [4.3, yawTo(48, -79)], [7.6, Y.toCastle], [8.9, yawTo(80, -60)], [10.4, yawTo(40, -95)], [11.6, Y.toCastle],
  [S.c04, Y.east, 1], [16.4, yawTo(1, -0.15)], [S.c05, yawTo(1, 0.35)],
  [S.c06, Y.east, 1], [S.c07, Y.south, 1], [30.2, Y.west], [31.5, Y.east],
  [S.c09, Y.south, 1],
  [S.c10, Y.south, 1], [40.4, yawTo(0.25, 1)],
  [S.c11, Y.north, 1], [43.5, yawTo(0.4, -1)],
  [S.c12, yawTo(-0.42, -1), 1],
  [S.c13, Y.se, 1], [60.5, yawTo(0.15, 1)],
  [S.c17, Y.toCastle, 1], [S.c18, Y.toCastle + PI, 1],
];
function faceAt(t) {
  let y = FACE[0][1];
  for (let i = 1; i < FACE.length; i++) {
    if (t < FACE[i][0]) break;
    if (FACE[i][2]) { y = FACE[i][1]; continue; }
    let d = FACE[i][1] - y; while (d > PI) d -= TAU; while (d < -PI) d += TAU;
    y += d * ss((t - FACE[i][0]) / 0.45);
  }
  return y;
}

// poses: armR/armL (frente, fora, cotovelo), legs (dir, esq, joelho dir, joelho esq), lean, headR (aceno, virar, inclinar)
const REST = { armR: [0.05, 0.12, 0.15], armL: [0.05, 0.12, 0.15], legs: [0, 0, 0, 0], lean: 0, headR: [0, 0, 0], browUp: 0.35, smileK: 0.6, lift: 0, mouthAdd: 0 };
let CRANK = 0;
const P = {
  idle: t => ({ ...REST, armR: [0.05 + 0.03 * Math.sin(t * 1.7), 0.12, 0.18], armL: [0.05 - 0.03 * Math.sin(t * 1.7), 0.12, 0.18], headR: [0.03 * Math.sin(t * 0.9), 0.08 * Math.sin(t * 0.6), 0] }),
  extend: t => ({ ...REST, armR: [1.3, 0.42, 0.12], armL: [0.08, 0.14, 0.25], headR: [0.02, 0.05, 0.04], browUp: 0.6, smileK: 1.0 }),
  facepalm: t => ({ ...REST, armR: [1.95, -0.42, 2.5], armL: [0.1, 0.15, 0.3], headR: [0.32, 0.1 * Math.sin(t * 5), 0.06], browUp: 0.9, smileK: 0.0, lean: 0.08 }),
  snap: t => { const f = Math.max(0, Math.sin((t - T_.snap) * 14)) * Math.exp(-(t - T_.snap) * 3); return ({ ...REST, armR: [1.45, 0.38, 1.9 - 0.7 * f], armL: [0.1, 0.15, 0.3], headR: [-0.05, 0, 0.08], browUp: 1.0, smileK: 1.0 }); },
  point: t => ({ ...REST, armR: [1.5, 0.15, 0.08], armL: [0.1, 0.15, 0.3], lean: 0.04, headR: [0.0, -0.1, 0], browUp: 0.6, smileK: 0.85 }),
  pointSweep: t => { const u = 0.5 + 0.5 * Math.sin((t - T_.scaf) * 2.6); return ({ ...REST, armR: [1.45, -0.2 + 0.9 * u, 0.08], armL: [0.1, 0.15, 0.3], headR: [-0.05, -0.35 + 0.6 * u, 0], browUp: 0.7, smileK: 0.9 }); },
  leanFrown: t => ({ ...REST, armR: [0.95, 0.12, 0.55], armL: [0.95, 0.12, 0.55], lean: 0.3, headR: [0.42, 0.12 * Math.sin(t * 1.5), 0.05], browUp: 0.0, smileK: 0.05 }),
  stroke: t => ({ ...REST, armR: [1.5, -0.32, 2.45 + 0.08 * Math.sin(t * 9)], armL: [0.9, 0.12, 0.55], lean: 0.25, headR: [0.35, 0.1, 0.1], browUp: 0.0, smileK: 0.05 }),
  pointDown: t => ({ ...REST, armR: [0.95, 0.22, 0.05], armL: [0.1, 0.15, 0.3], lean: 0.14, headR: [0.38, -0.1, 0], browUp: 0.55, smileK: 0.85 }),
  crossed: t => ({ ...REST, armR: [0.55, -0.62, 1.95], armL: [0.6, -0.62, 1.85], headR: [0.12 + 0.12 * Math.sin(t * 6.5), 0, 0], browUp: 0.4, smileK: 1.0 }),
  scratch: t => ({ ...REST, armR: [2.7, 0.55, 2.55 + 0.18 * Math.sin(t * 15)], armL: [0.1, 0.15, 0.3], headR: [0.18, 0.05, 0.16], browUp: 0.85, smileK: 0.2 }),
  crank: t => { const c = CRANK; return ({ ...REST, armR: [1.25 + 0.3 * Math.sin(c), 0.0, 0.55 + 0.35 * Math.cos(c)], armL: [1.25 + 0.3 * Math.sin(c + 0.5), 0.0, 0.55 + 0.35 * Math.cos(c + 0.5)], lean: 0.2, headR: [0.15, -0.3, 0], legs: [0.18, -0.15, 0.1, 0.1], browUp: 0.5, smileK: 0.7 }); },
  jumpBack: t => { const j = Math.max(0, Math.sin(cl((t - T_.knock + 0.02) / 0.42) * PI)); return ({ ...REST, armR: [2.2, 0.75, 1.9], armL: [2.2, 0.75, 1.9], lean: -0.22, headR: [-0.12, 0, 0], browUp: 1.0, smileK: 0.0, mouthAdd: 0.75, lift: 0.32 * j, legs: [0.4 * j, 0.25 * j, 0.7 * j, 0.5 * j] }); },
  present: t => ({ ...REST, armR: [1.05, 0.95, 0.3], armL: [1.05, 0.95, 0.3], headR: [-0.05, 0, 0.05], browUp: 0.7, smileK: 1.0 }),
  sweep: t => { const u = ss((t - 43.55) / 1.1); return ({ ...REST, armR: [1.45, -0.3 + 1.35 * u, 0.12], armL: [0.1, 0.15, 0.3], headR: [0.0, -0.4 + 0.8 * u, 0], browUp: 0.7, smileK: 1.0 }); },
  glasses: t => ({ ...REST, armR: [1.9, -0.36, 2.62], armL: [0.12, 0.15, 0.3], headR: [-0.5, 0.06 * Math.sin(t * 1.3), 0.05], browUp: 1.0, smileK: 0.7, mouthAdd: 0.45, lean: -0.12 }),
  rub: t => ({ ...REST, armR: [1.0, -0.45, 1.55 + 0.14 * Math.sin(t * 17)], armL: [1.0, -0.45, 1.55 - 0.14 * Math.sin(t * 17)], headR: [0.05, 0, 0.05], browUp: 0.75, smileK: 1.0 }),
  signal: t => ({ ...REST, armR: [2.95, 0.18, 0.12], armL: [0.1, 0.15, 0.3], headR: [-0.08, 0, 0], browUp: 0.8, smileK: 0.9 }),
  watch: t => ({ ...REST, armR: [0.6, -0.55, 1.8], armL: [0.62, -0.55, 1.8], headR: [0.18, 0.15 * Math.sin(t * 0.9), 0], browUp: 0.5, smileK: 0.8 }),
  wave: t => ({ ...REST, armR: [2.7, 0.45 + 0.3 * Math.sin(t * 9), 0.5], armL: [0.05, 0.12, 0.2], headR: [-0.05, 0, 0.05], browUp: 0.7, smileK: 1.0 }),
  open: t => ({ ...REST, armR: [1.45, 1.25, 0.12], armL: [1.45, 1.25, 0.12], headR: [-0.1, 0, 0], browUp: 0.7, smileK: 1.0 }),
  pointCam: t => ({ ...REST, armR: [1.55, 0.05, 0.06], armL: [0.08, 0.14, 0.25], headR: [0.02, 0, 0.05], browUp: 0.75, smileK: 1.0 }),
  thumbs: t => ({ ...REST, armR: [1.35, 0.25, 1.45], armL: [0.05, 0.12, 0.2], headR: [0.05, -0.08, 0.06], browUp: 0.6, smileK: 1.0 }),
  thumbBack: t => ({ ...REST, armR: [0.35, 0.95, 2.35], armL: [0.05, 0.12, 0.2], headR: [0.0, 0.35, 0.05], browUp: 0.7, smileK: 1.0 }),
};
const ACT = [
  [0, 'extend'], [3.4, 'idle'], [T_.ladders - 0.1, 'facepalm'], [6.2, 'idle'],
  [T_.snap - 0.05, 'snap'], [T_.scaf, 'pointSweep'], [10.6, 'point'], [11.9, 'idle'],
  [S.c04, 'leanFrown'], [15.0, 'stroke'], [16.3, 'leanFrown'],
  [S.c05, 'leanFrown'], [17.45, 'pointDown'], [19.7, 'idle'],
  [S.c06, 'idle'], [21.5, 'crossed'],
  [S.c07, 'idle'], [25.8, 'scratch'], [27.4, 'idle'],
  [S.c08, 'idle'], [31.6, 'idle'], [T_.raise - 0.15, 'crank'], [T_.vertical + 0.05, 'idle'],
  [S.c09, 'idle'], [36.2, 'pointDown'], [T_.knock - 0.06, 'jumpBack'],
  [S.c10, 'idle'], [40.8, 'present'],
  [S.c11, 'idle'], [43.5, 'sweep'], [45.0, 'present'],
  [S.c12, 'glasses'],
  [S.c13, 'idle'], [T_.rub - 0.05, 'rub'], [52.5, 'signal'], [53.4, 'watch'], [61.9, 'wave'], [63.6, 'watch'],
  [S.c17, 'open'],
  [S.c18, 'idle'], [T_.comment - 0.05, 'pointCam'], [T_.follow - 0.05, 'thumbs'], [T_.thumbBack - 0.05, 'thumbBack'],
];
function poseAt(t) {
  let i = 0; while (i < ACT.length - 1 && t >= ACT[i + 1][0]) i++;
  const cur = P[ACT[i][1]](t), prev = i > 0 ? P[ACT[i - 1][1]](t) : cur;
  const cut = TL.scenes.some(s => Math.abs(s[0] - ACT[i][0]) < 1e-6);
  const k = i > 0 && !cut ? ss((t - ACT[i][0]) / 0.28) : 1;
  const o = {};
  for (const key of ['armR', 'armL', 'legs', 'lean', 'headR', 'browUp', 'smileK', 'lift', 'mouthAdd']) o[key] = mix(prev[key] ?? REST[key], cur[key] ?? REST[key], k);
  return o;
}

// ------------------------------------------------------------------ figurantes
// tipo: 0 trabalhador, 1 guarda, 2 invasor, 3 mercador, 4/5 moradores. Pose do shader (fig): 0 andar, 1 carregar no alto,
// 2 subir escada, 3 empurrar, 4 cavar, 5 nadar, 6 braços no alto, 7 vigiar, 8 trompa, 9 braço erguido, 11 cair, 13 lança,
// 14 braço à frente, 15 braços cruzados olhando. Objeto: 1 bloco, 2 lança, 3 escudo, 4 pá, 5 saco, 6 tocha, 7 estandarte roxo
// (+0,99 baixado), 8 tábua, 9 baú, 10 trompa.
// npc: { ty, t0, t1, k: [[t, x, z, y?], ...], ps: [[t, pose, prop]], face: [[t, yaw]] }
function npcState(n, t) {
  if (t < n.t0 || t >= n.t1) return null;
  const K = n.k; let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  let x, z, y, moving = 0, dirx = 0, dirz = 0, dist = 0;
  for (let j = 0; j < i; j++) dist += Math.hypot(K[j + 1][1] - K[j][1], K[j + 1][2] - K[j][2]);
  if (K.length === 1 || t <= K[0][0]) { [, x, z] = K[0]; y = K[0][3]; }
  else if (t >= K[K.length - 1][0]) { const e = K[K.length - 1]; [, x, z] = e; y = e[3]; dist += 0; if (K.length > 1) { for (let j = i; j < K.length - 1; j++) dist += Math.hypot(K[j + 1][1] - K[j][1], K[j + 1][2] - K[j][2]); } }
  else {
    const a = K[i], b = K[i + 1]; const u = (t - a[0]) / (b[0] - a[0]);
    const ease = n.lin ? cl(u) : ss(u);
    x = mix(a[1], b[1], ease); z = mix(a[2], b[2], ease);
    const ya = a[3], yb = b[3];
    y = (ya !== undefined && yb !== undefined) ? mix(ya, yb, ease) : undefined;
    const L = Math.hypot(b[1] - a[1], b[2] - a[2]);
    dist += L * ease;
    if (L > 0.05) { const sp = L / (b[0] - a[0]) * (n.lin ? 1 : 6 * u * (1 - u)); moving = cl(sp / 1.3); dirx = b[1] - a[1]; dirz = b[2] - a[2]; }
  }
  if (y === undefined) y = groundY(x, z);
  let pose = 0, prop = 0;
  if (n.ps) for (const [tp, po, pr] of n.ps) if (t >= tp) { pose = po; prop = pr ?? 0; }
  let yaw = n.yaw ?? 0;
  if (n.face) for (const [tf, yf] of n.face) if (t >= tf) yaw = yf;
  if (moving > 0.02 && !n.keepYaw) yaw = yawTo(dirx, dirz);
  const walkPoses = [0, 1, 3, 6, 14];
  const pk = walkPoses.includes(pose) ? moving * 0.99 : (n.pk ?? 0.99);
  const ph = n.ph !== undefined ? n.ph(t) : dist / 0.72 * PI + (n.seed || 0);
  return { p: [x, y + (n.dy || 0), z, yaw], a: [n.ty, ph, pose + Math.min(pk, 0.99), prop] };
}
const ring = (r, a) => [r * Math.cos(a), r * Math.sin(a)];   // ponto num anel em volta do centro (ângulo a partir do leste, sentido horário no mapa)

// ---- trabalhadores, guardas, moradores (até 16 ao mesmo tempo)
const WK = [];
// cena 1: trabalhadores levando blocos das pilhas até a linha da muralha
[[11, 25.5, 8, 30.2], [12.5, 24.5, 18, 30.0], [-12, 25.8, -7, 30.0], [-13, 24.5, -20, 30.0], [10, 24, 30.0, 18], [-11, 24, -30.0, 14], [9, 26.5, 30.0, 26], [-10, 26.5, -30.0, -6]].forEach(([x0, z0, x1, z1], i) => {
  const o = i * 0.37;
  WK.push({ ty: 0, t0: 0, t1: S.c02, seed: i, k: [[0, x0, z0], [1.4 + o * 0.5, x1, z1], [2.0 + o * 0.5, x1, z1], [3.2 + o, x0, z0]], ps: [[0, 1, 1], [1.4 + o * 0.5, 9, 0], [2.0 + o * 0.5, 0, 0]] });
});
// guardas nas torres de canto (a partir da "observação"), olhando ao longo das muralhas
const CORN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
CORN.forEach(([sx, sz], i) => {
  const x = sx * (OW + 1.4), z = sz * (OW + 1.4);
  WK.push({ ty: 1, t0: T_.guards - 0.6 + 0.12 * i, t1: TL.dur, yaw: yawTo(sx, sz * 0.2), seed: i * 1.7,
    k: [[T_.guards - 0.6 + 0.12 * i, x - sx * 1.2, z - sz * 1.2, G0 + 8.2], [T_.guards + 0.12 * i, x, z, G0 + 9.0]],
    ps: [[0, 0, 2], [T_.guards + 0.12 * i, 7, 0], [13.0, 13, 2], [S.c13, 13, 2], [S.c17, 13, 6]],
    face: [[0, yawTo(sx, sz * 0.25)], [S.c04, yawTo(sx, sz * 0.35)], [S.c13, yawTo(sx, sz)]] });
});
// cena 3: um trabalhador em cada andaime de torre
CORN.forEach(([sx, sz], i) => {
  const x = sx * (OW + 5.3), z = sz * (OW + 1.2);
  WK.push({ ty: 0, t0: T_.scaf, t1: TOW[i] + TOWD + 0.15, yaw: yawTo(-sx, 0), seed: i, ph: t => t * 7 + i, pk: 0.99,
    k: [[T_.scaf, x, z, G0 + 0.1], [TOW[i], x, z, G0 + 0.1], [TOW[i] + TOWD, x, z, G0 + 7.3]], ps: [[0, 1, 1], [TOW[i], 2, 0]] });
});
// cena 5: cavadores na beira de dentro do fosso e um na comporta
for (let i = 0; i < 6; i++) {
  const a = 0.1 + i * 0.62; const [x, z] = ring(39.6, a);
  WK.push({ ty: 0, t0: S.c05, t1: T_.sluice + 0.3, yaw: yawTo(Math.cos(a), Math.sin(a)), seed: i, ph: t => t * 6.5 + i * 1.3, pk: 0.99, k: [[S.c05, x, z]], ps: [[0, 4, 4]] });
}
WK.push({ ty: 0, t0: S.c05, t1: S.c06, yaw: yawTo(1, 0), ph: t => t * 3, k: [[S.c05, -62.6, -37.0, G0 + 0.7]], ps: [[0, 13, 0], [T_.sluice - 0.1, 9, 0]] });
// cena 8: arrancando as tábuas, depois montando a ponte levadiça
[[-1.0, 42.5], [1.0, 44.5], [-0.6, 46.6]].forEach(([x, z], i) => {
  WK.push({ ty: 0, t0: S.c08, t1: 31.4, yaw: yawTo(0, -1), seed: i, ph: t => t * 7 + i, pk: 0.99,
    k: [[S.c08, x, z, G0], [29.7, x, z, G0], [30.3, x * 2.0, z < 44 ? 38.4 : 50.0, G0]], ps: [[0, 3, 0], [29.7, 0, 0], [30.3, 4, 0]] });
});
// cena 9: mercador ao lado do cavalo
// cena 10: guardas no alto da portaria
[-1, 1].forEach((sx, i) => WK.push({ ty: 1, t0: T_.gatehouse + 0.75, t1: TL.dur, yaw: yawTo(0, 1), seed: i,
  k: [[T_.gatehouse + 0.75, sx * 7.0, 34.2, G0 + 10.0], [T_.gatehouse + 1.1, sx * 7.0, 34.6, G0 + 11.0]], ps: [[0, 13, 2]] }));
// cena 11: trabalhadores no anel interno
for (let i = 0; i < 6; i++) {
  const a = 0.4 + i * 1.05; const r = i % 2 ? 21.2 : 14.8; const [x, z] = ring(r, a);
  WK.push({ ty: 0, t0: S.c11, t1: S.c12, yaw: yawTo(-Math.cos(a), -Math.sin(a)), seed: i, ph: t => t * 6 + i, pk: 0.99, k: [[S.c11, x, z]], ps: [[0, i % 3 === 0 ? 4 : 1, i % 3 === 0 ? 4 : 1]] });
}
// cena 12: um na roda do guindaste, quatro levando baús e sacos para a fortaleza (pela escada externa)
WK.push({ ty: 0, t0: T_.keep0 - 0.2, t1: 50.8, yaw: yawTo(0, 1), ph: t => t * 6, pk: 0.99, k: [[S.c12, -10.5, 9.5, G0 + 0.22]], ps: [[0, 0, 0]] });
[[-13, 1.5, 9], [-11, 6.5, 5], [-3, -8.6, 9], [-12.2, -1.0, 5]].forEach(([x, z, pr], i) => {
  const o = T_.chests - 0.4 + i * 0.32;
  WK.push({ ty: 0, t0: S.c12, t1: S.c13, seed: i, k: [[S.c12, x, z], [o, x, z], [o + 1.3, 2.5, 13.4, G0], [o + 2.8, 2.5, 7.6, G0 + 5.0], [o + 3.0, 2.5, 7.0, G0 + 5.0]], ps: [[0, 0, pr]] });
});
// cena 13: guarda com a trompa ao lado do apresentador
WK.push({ ty: 1, t0: S.c13, t1: S.c17, yaw: yawTo(1, 1), k: [[S.c13, 0.85, 6.02, 19.0]], ps: [[0, 13, 2], [52.45, 8, 10], [53.9, 13, 2]] });
// cena 17: castelo habitado
[[8, 22, 14, 26], [-6, 24, -16, 24], [-14, 12, -4, 14], [10, -2, 12, 9], [-2, -24, 12, -24], [24, 10, 24, -10]].forEach(([x0, z0, x1, z1], i) => {
  WK.push({ ty: 4 + (i % 2), t0: S.c17, t1: TL.dur, seed: i, k: [[S.c17, x0, z0], [S.c17 + 3.5 + i * 0.3, x1, z1], [S.c17 + 7.5, x0, z0]] });
});
WK.push({ ty: 1, t0: S.c17, t1: TL.dur, yaw: yawTo(0, 1), k: [[S.c17, 3.0, 36.6, G0], [66.0, 3.6, 36.9, G0]], ps: [[0, 9, 6]] });

// ---- invasores (até 24 ao mesmo tempo)
const VK = [];
const FOREST_E = [70, 26];
// cena 2: doze correm da floresta até o trecho leste com três escadas; sobem; um finca o estandarte
const LZ = [-2.0, 4.0, 10.0];   // onde cada escada encosta no muro leste
for (let i = 0; i < 12; i++) {
  const lad = i % 3, z = LZ[lad] + (i < 3 ? 0 : (i < 6 ? 0.6 : (i < 9 ? -0.7 : 1.3)));
  const x0 = FOREST_E[0] + (i % 4) * 1.4, z0 = FOREST_E[1] - 10 + i * 1.6;
  const xa = 34.8 + (i >= 3 ? 1.0 + (i % 3) * 0.4 : 0.0);
  const climb = i < 3;
  const k = [[S.c02, x0, z0], [T_.ladders - 0.1, xa, z]];
  const ps = [[0, 6, 0]];
  if (climb) {
    k.push([T_.ladders + 0.35, xa, z, G0], [T_.pennant - 0.15 + lad * 0.1, 34.4 - 0.75 * (lad === 1 ? 1 : 0.6), z, G0 + (lad === 1 ? 6.1 : 4.6)]);
    ps.push([T_.ladders + 0.35, 2, lad === 1 ? 7 : 0]);
    if (lad === 1) ps.push([T_.pennant - 0.1, 9, 0]);
    // descem e fogem (cena 3)
    k.push([T_.snap + 0.2, 34.4 - 0.75 * (lad === 1 ? 1 : 0.6), z, G0 + (lad === 1 ? 6.1 : 4.6)], [T_.snap + 1.2, 35.0, z, G0], [12.6, 72 + lad * 2, 30 + lad * 3]);
    ps.push([T_.snap + 0.2, 2, lad === 1 ? 7 : 0], [T_.snap + 1.2, 0, lad === 1 ? 7 : 0]);
  } else {
    k.push([T_.snap + 0.6 + (i % 4) * 0.1, xa, z], [12.6, 72 + (i % 5) * 1.5, 22 + i * 1.3]);
    ps.push([T_.ladders - 0.1, 15, 0], [T_.snap + 0.6, 0, 0]);
  }
  VK.push({ ty: 2, t0: S.c02, t1: S.c04, seed: i * 0.9, k, ps, face: [[0, yawTo(-1, 0)]] });
}
// cena 4 e 5: dez sob escudos até o pé do muro leste; um encosta a mão; recuam no "Então"
for (let i = 0; i < 10; i++) {
  const zf = 1.5 + i * 1.25, row = i % 2;
  const xs = 66 + row * 2.2 + (i % 3) * 0.7, zs = 8 + i * 1.6;
  const hand = i === 4;
  const xw = hand ? 34.05 : 34.9 + row * 0.9;
  VK.push({ ty: 2, t0: S.c04, t1: S.c06, seed: i * 1.3, keepYaw: hand ? 0 : 0,
    k: [[S.c04, xs, zs], [T_.reach - 0.1 + row * 0.15, xw, hand ? 6.95 : zf], [T_.retreat1 + 0.1, xw, hand ? 6.95 : zf], [T_.retreat1 + 2.6, 62 + row * 2, 10 + i * 1.5]],
    ps: [[0, 6, 3], ...(hand ? [[T_.hand - 0.3, 14, 3], [T_.retreat1, 6, 3]] : [])], face: [[0, yawTo(-1, 0)]] });
}
// cena 6 a 8: oito chegam à margem leste, hesitam, olham para o sul, vão pela margem até a entrada, recuam e voltam
for (let i = 0; i < 8; i++) {
  const zb = -3 + i * 1.6, xb = 49.4 + (i % 2) * 0.8;
  const k = [[S.c06, 60 + (i % 3), zb + 4], [21.0 - (i < 2 ? 0.25 : 0), xb, zb], [S.c07 + 0.4 + i * 0.12, xb, zb],
    [26.6 + i * 0.1, 49.6 + (i % 2) * 0.6, 34 + i * 1.0], [28.0 + i * 0.1, 30 - i * 1.6, 50.5 + (i % 2) * 0.9],
    [29.0 + i * 0.05, 30 - i * 1.6, 50.5 + (i % 2) * 0.9], [30.8, 24 + (i % 4) * 2.2, 66 + Math.floor(i / 4) * 2.4],
    [31.7, 24 + (i % 4) * 2.2, 66 + Math.floor(i / 4) * 2.4], [T_.stop8 + 0.25 + (i % 3) * 0.1, -3.2 + (i % 4) * 2.1, 53.4 + Math.floor(i / 4) * 1.6]];
  const ps = [[0, 0, 0], [21.0, 15, 0]];
  if (i === 0) ps.push([21.0, 14, 0], [T_.ladderFail + 0.5, 15, 0]);
  if (i === 1) ps.push([21.2, 14, 0], [T_.plankSplash + 0.3, 15, 0]);
  ps.push([S.c07 + 0.4, 0, 0], [T_.stop8 + 0.3, 15, 0]);
  if (i === 2) ps.push([T_.vertical + 0.1, 9, 0]);
  VK.push({ ty: 2, t0: S.c06, t1: S.c09, seed: i * 2.1, k, ps,
    face: [[0, yawTo(-1, 0)], [23.4 + i * 0.05, yawTo(-0.3, 1)], [T_.stop8 + 0.3, yawTo(0, -1)]] });
}
// cena 9 e 10: quatro empurram o aríete até a porta; depois o levam de volta
const RAM9 = t => (t < 37.05 ? mix(48.5, 35.45, eo((t - S.c09) / (37.05 - S.c09))) : (t < T_.ramBack + 0.1 ? 35.45 : mix(35.45, 74, ss((t - T_.ramBack - 0.1) / 2.6))));
[[-1.25, 2.6], [1.25, 2.6], [-0.6, 3.0], [0.6, 3.0]].forEach(([dx, dz], i) => {
  VK.push({ ty: 2, t0: S.c09, t1: 41.0, seed: i, lin: 1, keepYaw: 1, ph: t => RAM9(t) * -4.3 + i, pk: 0.99,
    k: [], dz, dx, ps: [[0, 3, 0]] });
});
// cena 13 a 16: o grupo grande (24) do teste
const TEST = [];
for (let i = 0; i < 24; i++) {
  const xs = 56 + (i % 6) * 1.5, zs = 70 + Math.floor(i / 6) * 1.7;
  TEST.push([xs, zs]);
}

function invaderList(t) {
  const out = [];
  for (const n of VK) {
    if (n.k.length === 0) {   // grupo do aríete
      if (t < n.t0 || t >= n.t1) continue;
      const z = RAM9(t) + n.dz, x = n.dx;
      const ps = t < T_.knock + 0.1 ? 3 : (t < T_.ramBack + 0.1 ? 15 : 3);
      const yaw = t < T_.ramBack + 0.1 ? yawTo(0, -1) : yawTo(0, -1);
      const mv = Math.abs(RAM9(t + 0.05) - RAM9(t - 0.05)) > 0.02 ? 0.99 : 0;
      out.push({ p: [x, groundY(x, z), z, yaw], a: [2, n.ph(t), ps + (ps === 3 ? mv : 0.99), 0] });
      continue;
    }
    const s = npcState(n, t); if (s) out.push(s);
  }
  // grupo grande do teste
  if (t >= S.c13 && t < TL.dur) out.push(...testGroup(t));
  return out;
}

// ---- o grande teste (cenas 13-16): marcha da floresta, balsa, tábuas, escada longa, aríete, recuo
function testGroup(t) {
  if (t >= S.c17) return [];
  const o = [];
  for (let i = 0; i < 24; i++) {
    const [xs, zs] = TEST[i];
    let k, ps = [[0, 0, 0]], face = null, pk;
    const role = i < 4 ? 'raft' : (i < 7 ? 'plank' : (i < 11 ? 'ladder' : (i < 14 ? 'ram' : 'march')));
    if (role === 'raft') {         // carregam a balsa até a margem leste; 0 e 1 sobem nela e caem n'água
      const bx = 49.6, bz = 17.4 + (i % 2) * 2.2 - (i >= 2 ? 0 : 0);
      if (i < 2) {
        k = [[S.c13, xs, zs], [53.55, 50.6, 18.2 + i * 1.6], [54.15, 50.6, 18.2 + i * 1.6], [54.55, 45.8, 18.8 + i * 0.9, WL + 0.38], [55.2, 45.6, 18.8 + i * 0.9, WL + 0.38],
          [55.55, 45.3, 19.3 + i * 1.0, WL - 0.7], [56.5, 48.4, 19.6 + i * 1.1, WL - 0.7], [56.85, 49.3, 19.6 + i * 1.1, G0], [60.5, 49.3, 19.6 + i * 1.1, G0]];
        ps = [[0, 6, 0], [54.15, 3, 0], [54.55, 15, 0], [55.25, 11, 0], [55.55, 5, 0], [56.6, 2, 0], [56.9, 15, 0]];
      } else {
        k = [[S.c13, xs, zs], [53.55, bx + 1.6, bz], [54.2, bx, bz], [60.5, bx, bz]];
        ps = [[0, 6, 0], [53.6, 3, 0], [54.4, 15, 0]];
      }
    } else if (role === 'plank') { // tábuas curtas demais
      const bz = 23.5 + (i - 4) * 1.3;
      k = [[S.c13, xs, zs], [54.0, 49.5, bz], [60.5, 49.5, bz]];
      ps = [[0, 0, 8], [55.8, 14, i < 6 ? 0 : 8], [56.5, 15, 0]];
    } else if (role === 'ladder') { // escada longa sobre o fosso, perto do meio da face leste
      const bz = 6.6 + (i - 7) * 1.0;
      k = [[S.c13, xs, zs], [56.6, 49.8 + (i % 2) * 0.6, bz], [60.5, 49.8 + (i % 2) * 0.6, bz]];
      ps = [[0, 6, 0], [56.6, 15, 0]];
    } else if (role === 'ram') {   // empurram o aríete pela estrada até a beira da água diante da ponte erguida
      const z0 = RAM15(t);
      const dx = [-1.25, 1.25, 0][i - 11], dz = [2.6, 2.6, 3.1][i - 11];
      const mv = Math.abs(RAM15(t + 0.05) - RAM15(t - 0.05)) > 0.02 ? 0.99 : 0;
      if (t < 61.9) { o.push({ p: [dx, groundY(dx, z0 + dz), z0 + dz, yawTo(0, -1)], a: [2, z0 * -4.3 + i, 3 + mv, 0] }); continue; }
      k = [[61.9, dx, z0 + dz], [62.6, dx + 2, 58], [64.2, 26 + i, 74]];
      ps = [[0, 0, 0]];
    } else {                         // os demais se espalham pela margem e olham
      const a = 0.25 + (i - 14) * 0.13; const [x, z] = ring(51.5, a);
      k = [[S.c13, xs, zs], [55.8 + (i - 14) * 0.12, x, z], [60.5, x, z]];
      ps = [[0, i === 14 ? 0 : 0, i === 14 ? 7 : (i % 3 === 0 ? 2 : 0)], [57.0, 15, i === 14 ? 7 : 0]];
      face = [[0, yawTo(-Math.cos(a), -Math.sin(a))]];
    }
    // reagrupam e voltam para a floresta, com o estandarte baixado
    if (role !== 'ram' || t >= 61.9) {
      const last = k[k.length - 1];
      const gx = 56 + (i % 5) * 1.3, gz = 44 + Math.floor(i / 5) * 1.4;
      k = k.filter(e => e[0] < 61.0);
      if (role === 'ram') k = [[61.9, last[1], last[2]], [62.9, gx, gz]];
      else k.push([61.0, last[1], last[2], last[3]], [T_.regroup + 0.9 + (i % 4) * 0.08, gx, gz]);
      k.push([T_.giveUp, gx, gz], [64.4, 64 + (i % 6) * 1.8, 70 + Math.floor(i / 6) * 1.6]);
      ps = ps.filter(e => e[0] < 61.0); ps.push([61.0, 0, i === 14 ? 7 : 0], [T_.giveUp, 0, i === 14 ? 7.99 : 0]);
      face = null;
    }
    const n = { ty: 2, t0: S.c13, t1: S.c17, k, ps, face, seed: i * 0.77 };
    const s = npcState(n, t); if (s) o.push(s);
  }
  return o;
}
const RAM15 = t => {   // z do centro do aríete no teste
  if (t < S.c13) return 76;
  if (t < 58.3) return mix(76, 64, ss((t - S.c13) / (58.3 - S.c13)));
  if (t < T_.ramStop) return mix(64, 52.7, ss((t - 58.3) / (T_.ramStop - 58.3)));
  return 52.7;
};

function packGroup(list, N) {
  const L = list.slice(0, N);
  const P_ = [], A_ = [];
  for (const s of L) { P_.push(...s.p); A_.push(...s.a); }
  while (P_.length < 4 * N) { P_.push(0, -50, 0, 0); A_.push(0, 0, 0, 0); }
  let B = [0, -50, 0, 0];
  if (L.length) {
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const s of L) for (let j = 0; j < 3; j++) { const v = s.p[j] + (j === 1 ? 1.1 : 0); mn[j] = Math.min(mn[j], v); mx[j] = Math.max(mx[j], v); }
    const c = mn.map((v, j) => (v + mx[j]) / 2);
    let r = 0; for (const s of L) r = Math.max(r, Math.hypot(s.p[0] - c[0], s.p[1] + 1.1 - c[1], s.p[2] - c[2]));
    B = [...c, r + 2.4];
  }
  return { P: { v4: P_ }, A: { v4: A_ }, n: L.length, B };
}

// ------------------------------------------------------------------ adereços
function props(t) {
  const ld = [], lr = [];
  const L0 = (p, L, yaw, tilt) => { ld.push(p[0], p[1], p[2], L); lr.push(yaw, tilt, 0, 1); };
  // cena 2-3: três escadas levadas na horizontal, encostadas no muro leste, depois levadas de volta
  if (t >= S.c02 && t < S.c04) {
    for (let j = 0; j < 3; j++) {
      const z = LZ[j];
      const L = 7.6, tiltUp = 0.19;
      if (t < T_.ladders - 0.35) {        // carregadas (dois invasores por escada) na direção do muro
        const u = ss((t - S.c02) / (T_.ladders - 0.1 - S.c02));
        const x = mix(FOREST_E[0] + 5.5, 34.8 + L + 0.4, u), zz = mix(FOREST_E[1] - 10 + j * 4.8, z, u);
        L0([x, G0 + 1.75, zz], L, yawTo(-1, 0), PI / 2);
      } else if (t < T_.snap + 0.9) {     // giram para cima e encostam
        const k = eo((t - (T_.ladders - 0.35)) / 0.4);
        L0([34.8, G0, z], L, yawTo(-1, 0), mix(PI / 2, tiltUp, k));
      } else if (t < T_.snap + 1.5) {
        const k = ss((t - (T_.snap + 0.9)) / 0.6);
        L0([34.8, G0, z], L, yawTo(-1, 0), mix(tiltUp, PI / 2, k));
      } else {                            // levadas de volta para a floresta
        const u = ss((t - (T_.snap + 1.5)) / (12.6 - T_.snap - 1.5));
        L0([mix(34.8, 74 + j * 2, u), mix(G0, G0 + 1.75 + 1.0, Math.min(1, u * 6)), mix(z, 30 + j * 3, u)], L, yawTo(1, 0.1), PI / 2);
      }
    }
  }
  // cena 6: escada curta empurrada sobre a água; tomba e boia para longe
  if (t >= S.c06 && t < S.c07 + 0.5) {
    const z = -3 + 0;
    if (t < T_.ladderFail) L0([49.2, G0 + 1.0, z], 4.6, yawTo(-1, 0), PI / 2 - 0.15 * ss((t - 20.9) / 0.3));
    else {
      const k = ss((t - T_.ladderFail) / 0.5), fl = Math.max(0, t - T_.ladderFail - 0.5);
      const y = mix(G0 + 1.0, WL + 0.05, k), x = mix(49.2, 46.6 - fl * 0.25, k), zz = z + fl * 0.6;
      L0([x, y, zz], 4.6, yawTo(-1, 0) + fl * 0.22, PI / 2 + 0.06 * Math.sin(t * 3));
    }
  }
  // cena 15-16: escada longa sobre o fosso, curta demais para a muralha
  if (t >= 56.6 && t < S.c17) {
    const k = eo((t - 56.6) / 0.9);
    L0([48.8, G0, 7.6], 15.6, yawTo(-1, 0), mix(PI / 2 + 0.05, 1.405, k));
  }
  // cena 13: escadas longas carregadas na marcha
  if (t >= S.c13 && t < 56.6) {
    const u = ss((t - S.c13) / (56.6 - S.c13));
    L0([mix(60, 51.3, u), G0 + 1.75 + 0.6, mix(73, 7.6, u)], 15.6, yawTo(-0.2, -1), PI / 2);
  }
  while (ld.length < 12) { ld.push(0, -50, 0, 1); lr.push(0, 0, 0, 0); }

  // balsa (cenas 13-14)
  let rftP = [0, -50, 0, 0], rftR = [0, 0, 0, 0];
  if (t >= S.c13 && t < S.c17) {
    let x, y, z, roll = 0, pitch = 0;
    if (t < 53.55) { const u = ss((t - S.c13) / (53.55 - S.c13)); x = mix(58, 51.4, u); z = mix(72, 19.2, u); y = G0 + 1.7; }
    else if (t < 54.15) { x = 51.4; z = 19.2; y = G0 + 1.7 - 0.4 * ss((t - 53.55) / 0.6); }
    else if (t < 54.6) { const u = ss((t - 54.15) / 0.45); x = mix(51.4, 45.8, u); z = 19.2; y = mix(G0 + 1.3, WL + 0.12, u); pitch = 0.35 * Math.sin(u * PI); }
    else if (t < T_.tip) { x = 45.8 - (t - 54.6) * 0.3; z = 19.2; y = WL + 0.12; roll = 0.25 * Math.sin((t - 54.6) * 9) * (0.4 + (t - 54.6)); }
    else { const u = ss((t - T_.tip) / 0.45); x = 45.8 - (T_.tip - 54.6) * 0.3 - (t - T_.tip) * 0.15; z = 19.2 + (t - T_.tip) * 0.2; y = WL + 0.12 - 0.15 * u; roll = mix(0.3, PI, u); }
    rftP = [x, y, z, PI / 2]; rftR = [roll, pitch, 0, 1];
  }
  // aríete: cena 9-10 (pequeno, contra a porta) e cenas 13-16 (no teste)
  let ramP = [0, -50, 0, 0], ramK = [0, 0, 0, 0];
  if (t >= S.c09 && t < 41.0) {
    const z = RAM9(t); let rec = 0;
    if (t > 36.9 && t < T_.knock) rec = -0.8 * ss((t - 36.9) / 0.32);
    else if (t >= T_.knock && t < T_.knock + 0.4) rec = mix(0.25, 0, ss((t - T_.knock) / 0.4));
    ramP = [0, groundY(0, z) - 0.02, z, PI]; ramK = [1, rec, 0, 0];
  }
  if (t >= S.c13 && t < S.c17) { const z = RAM15(t); ramP = [0, groundY(0, z), z, PI]; ramK = [1, 0, 0, 0]; }
  // carroça e cavalo (cena 9)
  let cartP = [0, -50, 0, 0], cartK = [0, 0, 0, 0];
  if (t >= S.c09 && t < 37.6) {
    const z = mix(42.0, 26.0, cl((t - S.c09) / 2.1));
    cartP = [0.25, groundY(0.25, z), z + 3.0 * 0 - 0.0, PI]; cartK = [1, t * 7.0, 0, 0];
    cartP[2] = z;   // a carroça anda para o norte (o cavalo vai na frente, em -z)
  }
  // tábuas soltas: cena 6 (jogada na água), cena 14 (curtas demais)
  const pk = [], pr = [];
  const PK = (p, yaw, pitch, roll, L) => { pk.push(p[0], p[1], p[2], yaw); pr.push(pitch, roll, L, 1); };
  if (t >= T_.plankSplash - 0.45 && t < S.c07) {
    const u = cl((t - (T_.plankSplash - 0.45)) / 0.45);
    if (u < 1) PK([mix(49.0, 44.6, u), G0 + 1.4 + 1.6 * Math.sin(u * PI) - 2.4 * u * u, mix(3.4, 4.2, u)], 0.4, u * 2.0, 0.2, 3.0);
    else { const s = t - T_.plankSplash; PK([44.6, Math.max(WL + 0.05 - s * 0.5, -2.4), 4.2 + s * 0.2], 0.4, 0.05, 0.1, 3.0); }
  }
  for (let j = 0; j < 2; j++) {
    if (t >= 55.75 && t < S.c17) {
      const bz = 23.5 + j * 2.6;
      const u = ss((t - 55.75) / 0.5);
      let x = mix(50.0, 47.6, u), y = G0 + 0.06, pitch = 0, roll = 0;
      if (t > T_.planks14) { const s = ss((t - T_.planks14) / 0.5); x = mix(47.6, 45.6, s); y = mix(G0 + 0.06, WL - 0.25, s); pitch = mix(0, -0.5, s) * (1 - ss((t - T_.planks14 - 0.5) / 0.6)); }
      PK([x, y, bz], yawTo(-1, 0), pitch, roll, 4.4);
    }
  }
  while (pk.length < 8) { pk.push(0, -50, 0, 0); pr.push(0, 0, 1, 0); }
  // estandarte roxo fincado nas ameias leste (cena 2), arrancado no começo da cena 3
  let penP = [0, -50, 0, 0];
  if (t >= T_.pennant - 0.05 && t < T_.snap + 0.35) penP = [32.9, G0 + 7.1, LZ[1], 0.5 + 0.5 * eo((t - T_.pennant + 0.05) / 0.35) - (t > T_.snap + 0.05 ? 1 : 0)];
  const birdT = t >= T_.birds ? t - T_.birds : -1;
  return { ldP: { v4: ld }, ldR: { v4: lr }, rftP, rftR, ramP, ramK, cartP, cartK, pkP: { v4: pk }, pkR: { v4: pr }, penP, birdT };
}

// ------------------------------------------------------------------ estado completo
function estado(t) {
  const c = camAt(t);
  const li = light(t);
  // apresentador
  const f = feet(t);
  CRANK = 9.5 * TAU * ss((t - T_.raise) / (T_.vertical - T_.raise));
  const po = poseAt(t);
  const sp = (distAt(t + 0.05) - distAt(t - 0.05)) / 0.1;
  const walkK = cl(sp / 0.6);
  let yaw = faceAt(t);
  if (walkK > 0.05) { const a = feet(t - 0.08), b = feet(t + 0.08); const dx = b[0] - a[0], dz = b[2] - a[2]; if (Math.hypot(dx, dz) > 1e-3 && Math.hypot(dx, dz) < 1) { const ty = yawTo(dx, dz); let d = ty - yaw; while (d > PI) d -= TAU; while (d < -PI) d += TAU; yaw += d * walkK; } }
  const ph = distAt(t) / 0.95 * PI;
  const sw = Math.sin(ph) * 0.5 * walkK;
  const legs = [po.legs[0] + sw, po.legs[1] - sw, po.legs[2] + Math.max(0, -Math.sin(ph)) * 0.55 * walkK, po.legs[3] + Math.max(0, Math.sin(ph)) * 0.55 * walkK];
  const armR = [po.armR[0] - sw * 0.9 * (1 - cl(po.armR[0] - 0.4)), po.armR[1], po.armR[2] + 0.2 * walkK];
  const armL = [po.armL[0] + sw * 0.9 * (1 - cl(po.armL[0] - 0.4)), po.armL[1], po.armL[2] + 0.2 * walkK];
  const bob = Math.abs(Math.sin(ph)) * 0.035 * walkK;
  const blink = (t % 3.1) < 0.11 ? 1 : 0;
  // pulo para trás (cena 9): recua meio metro
  let back = 0; if (t > T_.knock && t < S.c10) back = 0.55 * ss((t - T_.knock) / 0.4);
  const hx = f[0] + back * Math.sin(yaw), hz = f[2] - back * Math.cos(yaw);

  // obra
  const wallW = 1.16 * ss((t - T_.wall0) / (T_.wall1 - T_.wall0 + 0.08)) + (t > T_.wall1 + 0.1 ? 0.02 : 0);
  const towK = TOW.map((a, i) => t < T_.scaf ? 0 : (t < a ? 0.02 : (t < a + TOWD ? 0.02 + 0.98 * ss((t - a) / TOWD) : 1 + 0.12 * eo((t - a - TOWD) / 0.35))));
  const towBan = eo((t - T_.banners) / 0.6);
  const moatDig = t < T_.dig0 ? 0 : 1.05 * ss((t - T_.dig0) / (T_.sluice - 0.2 - T_.dig0));
  const sluiceK = eo((t - T_.sluice) / 0.35);
  let moatFill = -0.1;
  if (t > T_.sluice) moatFill = t < T_.sluice + 0.25 ? mix(-0.1, 0, (t - T_.sluice) / 0.25) : mix(0, 1.25, cl((t - T_.sluice - 0.25) / (T_.ring - T_.sluice - 0.05)));
  if (t < T_.sluice) moatFill = -0.12;
  // ponte de tábuas: posta durante o fosso, arrancada na cena 8
  let plank = 0;
  if (t > T_.dig0 + 0.6) plank = ss((t - T_.dig0 - 0.6) / 0.8);
  if (t > T_.pry) plank = 1 - ss((t - T_.pry) / 1.0);
  // portas simples abertas para a carroça (cena 9)
  const doorOpen = t >= S.c09 && t < 37.0 ? 1 - ss((t - 36.72) / 0.26) : 0;
  // ponte levadiça
  const dbBuild = ss((t - T_.dbBuild) / 1.1);
  let dbUp = 0;
  if (t > T_.raise) dbUp = ss((t - T_.raise) / (T_.vertical - T_.raise));
  if (t >= S.c09) dbUp = 0;
  if (t > 52.4) dbUp = ss((t - 52.4) / 1.0);
  if (t >= S.c17) dbUp = 0;
  const dbK = [dbBuild, dbUp, t > T_.dbBuild + 0.7 ? 1 : 0, ss((t - T_.dbBuild - 0.1) / 0.9)];
  const crankA = t < T_.raise ? 0 : (t < S.c09 ? CRANK : CRANK);
  // portão e portaria
  const bend = t > T_.knock ? eo((t - T_.knock) / 0.12) * (1 - 0.15 * Math.exp(-(t - T_.knock) * 6) * Math.cos((t - T_.knock) * 40)) : 0;
  const gateY = t < T_.gate10 - 0.1 ? 0 : 0.5 + 0.5 * eo((t - T_.gate10 + 0.1) / 0.5);
  let portLift = 1;
  if (t > T_.slam - 0.1) portLift = 1 - ei((t - T_.slam + 0.1) / 0.15);
  if (t > 44.0) portLift = ss((t - 44.0) / 1.4);
  if (t > 52.65) portLift = 1 - ei((t - 52.65) / 0.18);
  if (t >= S.c17) portLift = 1;
  const gateW = ss((t - T_.gatehouse) / 0.95) * (t > T_.gatehouse + 0.95 ? 1 : 0.999);
  const gateK = [bend, gateY, portLift, t > T_.gatehouse + 0.95 ? 1 : gateW];
  const innK = [t < T_.inner ? 0 : ss((t - T_.inner) / 0.95), t < T_.towers2 ? 0 : 1.1 * ss((t - T_.towers2) / 0.75), t < T_.towers2 + 0.35 ? 0 : 1.1 * ss((t - T_.towers2 - 0.35) / 0.75), 0];
  const keepK = [t < T_.keep0 ? 0 : ss((t - T_.keep0) / 2.4), ss((t - 49.6) / 0.5), eo((t - T_.keepBanner) / 0.55), ss((t - 49.0) / 0.8)];
  const craneOn = t > T_.keep0 - 0.25 && t < 50.9 ? 1 : 0;
  const craneK = [craneOn, t * 1.6, G0 + 1.0 + (G0 + 19.5 - G0 - 1.0) * Math.abs(Math.sin((t - T_.keep0) * 1.25)), 0];
  const errK = [t > S.c02 && t < S.c03 ? (0.32 + 0.12 * Math.sin((t - S.c02) * 7)) * sm(S.c02, S.c02 + 0.5, t) : 0, t > T_.bridge7 - 0.3 && t < S.c08 ? 0.65 * sm(T_.bridge7 - 0.3, T_.bridge7 + 0.2, t) : 0, 0, 0];
  const layK = [bump(t, T_.layer0 - 0.1, T_.layer0 + 0.8), bump(t, T_.layer0 + 0.3, T_.layer0 + 1.2), bump(t, T_.layer0 + 0.7, T_.layer0 + 1.6), bump(t, T_.layer0 + 1.1, T_.layer0 + 2.0)];
  const flare = 0.75 * (t > 7.3 && t < S.c03 + 0.5 ? (t < S.c03 ? ss((t - 7.3) / (S.c03 - 7.3)) : 1 - ss((t - S.c03) / 0.5)) : 0);
  const dustK = t > T_.knock && t < S.c10 + 0.9 ? (t < S.c10 ? 0.25 * eo((t - T_.knock) / 0.2) + 0.75 * ss((t - 37.6) / (S.c10 - 37.6)) : 1 - ss((t - S.c10) / 0.85)) : 0;
  // tremor de câmera na pancada do aríete e no estrondo do rastrilho
  const sh = Math.exp(-Math.max(0, t - T_.knock) * 9) * (t > T_.knock ? 1 : 0) * 0.07 + Math.exp(-Math.max(0, t - T_.slam) * 10) * (t > T_.slam ? 1 : 0) * 0.04;
  const shake = [sh * Math.sin(t * 91), sh * Math.cos(t * 77)];

  const wk = WK.map(n => npcState(n, t)).filter(Boolean);
  const vk = invaderList(t);
  const gW = packGroup(wk, 16), gV = packGroup(vk, 24);

  return {
    camPos: c.pos, camTgt: c.tgt, focal: c.focal, camRoll: 0, shake, expo: 1.0, fade: cl(t / 0.2) * (1 - sm(TL.dur - 0.2, TL.dur, t)),
    sunDir: li.sun, sunCol: li.sunCol, skyTop: li.skyTop, skyHor: li.skyHor, ambCol: li.amb, nightK: li.night,
    wallW, towK, towBan, moatDig, moatFill, sluiceK, plankK: [plank, doorOpen, 0, 0], dbK, crankA, gateK, innK, keepK, craneK,
    errK, layK, flare, dustK, fogK: t < S.c05 ? 0.25 : 0, pileK: t < S.c17 ? 1 : 0,
    wN: gW.n, wP: gW.P, wA: gW.A, wB: gW.B, vN: gV.n, vP: gV.P, vA: gV.A, vB: gV.B,
    ...props(t),
    hP: [hx, f[1] + po.lift + bob, hz], hYaw: yaw, hScale: 1.0, legs, lean: po.lean, armR, armL, headR: po.headR,
    mouth: cl(po.mouthAdd), browUp: po.browUp, blink, smileK: po.smileK, tool: 0, hOn: 1,
  };
}

module.exports = { estado, T_, W, TL, FPS, CAMS, S, blurAt, P, REST, groundY };
