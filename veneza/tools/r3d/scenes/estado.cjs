// Estado do mundo de "Construindo Veneza" em função do tempo GLOBAL do vídeo (s): câmera contínua, apresentador
// (caminho, poses, ferramenta, boca pela voz) e o progresso da obra e da cidade. Todas as cenas usam este módulo,
// então a continuidade entre elas é automática. Os tempos vêm das palavras da narração (src/timeline.json).
const fs = require('fs');
const path = require('path');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'src', 'timeline.json'), 'utf8'));
const FPS = TL.fps;

const cl = (u, a = 0, b = 1) => Math.min(b, Math.max(a, u));
const ss = u => { const c = cl(u); return c * c * (3 - 2 * c); };
const sm = (a, b, t) => ss((t - a) / (b - a));
const eo = u => 1 - Math.pow(1 - cl(u), 3);
const ei = u => Math.pow(cl(u), 3);
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
const norm = s => s.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');

// tempo global do início de uma palavra
function W(cue, word, n = 0) {
  const C = TL.cues.find(c => c[0] === cue); const ws = C[3].replace(/\*/g, '').split(' '); const w = norm(word);
  let seen = 0;
  for (let j = 0; j < ws.length; j++) if (norm(ws[j]).startsWith(w) && seen++ === n) return C[4][j][0];
  throw new Error(`palavra "${word}" fora da fala ${cue}`);
}

// Hermite (Catmull-Rom com tempos desiguais) para trajetórias suaves e contínuas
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

// ------------------------------------------------------------------ câmera: [t, pos(3), alvo(3), focal]
const CAM = [
  [0.0, 2.0, 21.0, 18.0, 0.0, 0.0, -13.0, 1.0],
  [3.3, 5.5, 8.0, 13.5, 0.6, 0.6, -0.5, 1.08],
  [5.6, 4.2, 5.2, 10.8, 0.2, 0.8, 0.6, 1.15],
  [7.3, -1.2, 3.4, 10.4, -2.5, 0.2, 1.6, 1.15],
  [9.6, -2.4, 2.3, 10.8, -3.2, -0.5, 2.0, 1.2],
  [11.7, -2.6, 2.4, 10.6, -3.0, -0.2, 2.0, 1.2],
  [13.2, -6.2, 2.7, 8.4, -2.6, 0.8, 2.4, 1.25],
  [15.2, -3.8, 5.6, 12.6, -0.6, -0.5, 1.0, 1.05],
  [17.8, 1.5, 5.2, 13.6, 0.0, -1.4, 1.0, 1.0],
  [20.2, -5.5, 4.2, 10.6, -1.2, 0.4, 1.0, 1.1],
  [23.6, -3.0, 6.6, 12.6, 0.0, 0.0, 0.5, 1.05],
  [26.2, 2.4, 3.6, 9.6, 0.0, 0.9, 0.8, 1.15],
  [28.2, 3.4, 3.0, 8.2, 0.0, 1.3, 0.8, 1.25],
  [30.2, 4.0, 4.6, 11.2, 0.4, 1.4, 0.8, 1.1],
  [32.8, 5.2, 3.0, 11.6, 0.8, 0.8, 1.5, 1.1],
  [36.6, 2.6, 1.9, 8.6, 0.6, 1.2, 2.2, 1.25],
  [40.0, 3.8, 3.8, 10.8, 0.3, 1.9, 0.8, 1.1],
  [42.5, 4.6, 4.8, 12.2, 0.2, 2.3, 0.4, 1.05],
  [44.6, 5.6, 5.2, 13.6, 0.8, 2.3, 0.6, 1.05],
  [47.6, 9.0, 13.0, 24.0, 2.0, 1.0, -3.0, 1.0],
  [50.5, 12.0, 22.0, 32.0, 2.0, 0.0, -9.0, 1.0],
  [53.0, 14.0, 28.0, 38.0, 3.0, 0.0, -13.0, 1.0],
  [55.3, 15.0, 31.0, 41.0, 3.0, 0.0, -15.0, 1.0],
  [57.9, 4.2, 8.2, 7.4, -0.6, 5.9, 0.4, 1.15],
  [59.9, -3.0, 8.9, 6.2, -0.6, 5.8, -0.4, 1.1],
  [61.8, -3.6, 8.6, 4.2, -0.6, 6.4, 0.2, 1.15],
  [64.0, 4.0, 38.0, 32.0, 0.0, 0.0, -24.0, 1.0],
  [66.6, 16.0, 80.0, 66.0, 0.0, 0.0, -46.0, 1.0],
  [70.0, 22.0, 88.0, 74.0, 1.0, 0.0, -50.0, 1.0],
];

// ------------------------------------------------------------------ apresentador
const ALT = [-0.7, 5.67, 0.6];   // altana
// caminho dos pés: [t, x, y, z]
const PATH = [
  [0.0, 4.6, 0.25, -3.8], [3.3, 1.9, 0.25, 1.0],
  [5.9, 1.9, 0.25, 1.0], [7.1, -2.3, 0.25, 1.9],
  [11.9, -2.3, 0.25, 1.9], [12.6, -2.9, 0.25, 2.62],
  [18.5, -2.9, 0.25, 2.62], [19.4, -3.2, 0.25, 1.5],
  [26.2, -3.2, 0.25, 1.5], [26.6, -2.45, 0.67, 1.3], [27.1, -0.3, 0.67, 0.9],
  [28.5, -0.3, 0.67, 0.9], [29.3, 3.0, 0.25, 2.3],
  [32.2, 3.0, 0.25, 2.3], [32.6, 3.35, 0.75, 1.75],
  [40.7, 3.35, 0.75, 1.75], [41.1, 3.2, 0.26, 2.3],
  [53.4, 3.2, 0.26, 2.3],
];
// direção para onde olha (yaw) quando parado: ângulo para olhar (dx,dz) = atan2(-dx, dz)
const yawTo = (dx, dz) => Math.atan2(-dx, dz);
const FACE = [   // [t, yaw] — usado quando ele não está andando
  [0, yawTo(-0.5, 1)], [3.4, yawTo(-0.4, 1)], [4.2, yawTo(-0.55, 0.35)], [5.9, yawTo(-1, 0.1)],
  [7.2, yawTo(-1, 0.4)], [11.0, yawTo(-0.6, 1)], [12.7, yawTo(1, 0)], [18.4, yawTo(1, 0)], [19.6, yawTo(0.8, 0.6)],
  [22.3, yawTo(1, 0.1)], [26.0, yawTo(1, 0.2)], [27.2, yawTo(0.35, 1)], [28.6, yawTo(1, 0.3)],
  [29.4, yawTo(-1, 0.25)], [33.0, yawTo(-0.8, 0.6)], [36.0, yawTo(-1, 0.4)], [40.0, yawTo(-0.6, 1)],
  [42.6, yawTo(-0.3, 1)], [45.3, yawTo(-1, 0.2)], [46.4, yawTo(0.6, 0.8)], [47.6, yawTo(-0.3, 1)],
  [49.2, yawTo(-0.4, -1)], [51.5, yawTo(0.8, -0.6)], [53.4, yawTo(-0.2, 1)],
  [55.4, yawTo(0.6, 0.8)], [58.5, yawTo(0.4, 1)], [60.0, yawTo(-0.7, 0.7)], [61.2, yawTo(-0.8, 0.6)], [63.0, yawTo(-0.6, 0.8)],
];
function faceAt(t) {   // gira suave por 0,5 s a partir de cada chave
  let y = FACE[0][1];
  for (let i = 1; i < FACE.length; i++) {
    if (t < FACE[i][0]) break;
    let d = FACE[i][1] - y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    y += d * ss((t - FACE[i][0]) / 0.5);
  }
  return y;
}
function feet(t) {
  if (t >= 55.4) return ALT;
  let i = 0; while (i < PATH.length - 1 && t > PATH[i + 1][0]) i++;
  if (i >= PATH.length - 1) return PATH[PATH.length - 1].slice(1);
  const a = PATH[i], b = PATH[i + 1];
  if (b[1] === a[1] && b[2] === a[2] && b[3] === a[3]) return a.slice(1);
  const u = (t - a[0]) / (b[0] - a[0]);
  const k = ss(u);
  const p = [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
  if (b[2] !== a[2]) p[1] = mix(a[2], b[2], ss(u * 1.6 - 0.3)) + 0.18 * Math.sin(Math.PI * cl(u));   // degrau/pulo
  return p;
}
// distância percorrida (para a fase da caminhada)
const DIST = []; { let d = 0, pr = feet(0); for (let f = 0; f <= Math.ceil(TL.dur * FPS) + 2; f++) { const q = feet(f / FPS); d += Math.hypot(q[0] - pr[0], q[2] - pr[2]); DIST.push(d); pr = q; } }
const distAt = t => { const f = cl(t * FPS, 0, DIST.length - 1); const i = Math.floor(f); return DIST[i] + (DIST[Math.min(i + 1, DIST.length - 1)] - DIST[i]) * (f - i); };

// poses: armR/armL (frente, fora, cotovelo), legs (R, L, joelhoR, joelhoL), lean, headR (aceno, virar, inclinar)
const REST = { armR: [0.05, 0.12, 0.15], armL: [0.05, 0.12, 0.15], legs: [0, 0, 0, 0], lean: 0, headR: [0, 0, 0], browUp: 0.3, smileK: 0.5, lift: 0 };
const P = {
  idle: t => ({ ...REST, armR: [0.05 + 0.03 * Math.sin(t * 1.7), 0.12, 0.18], armL: [0.05 - 0.03 * Math.sin(t * 1.7), 0.12, 0.18], headR: [0.03 * Math.sin(t * 0.9), 0.08 * Math.sin(t * 0.6), 0] }),
  look: t => ({ ...REST, armR: [0.05, 0.12, 0.2], armL: [0.05, 0.12, 0.2], headR: [-0.05, 0.55 * Math.sin(t * 1.3), 0.05 * Math.sin(t * 1.3)] }),
  point: t => ({ ...REST, armR: [1.5, 0.12, 0.08], armL: [0.1, 0.15, 0.3], lean: 0.05, headR: [0.0, -0.15, 0], browUp: 0.6, smileK: 0.8 }),
  pointDown: t => ({ ...REST, armR: [0.95, 0.2, 0.05], armL: [0.1, 0.15, 0.3], lean: 0.12, headR: [0.35, -0.1, 0], browUp: 0.5, smileK: 0.8 }),
  present: t => ({ ...REST, armR: [1.0, 0.65, 0.5], armL: [0.3, 0.3, 0.6], headR: [0.0, 0.25, 0.05], browUp: 0.6, smileK: 0.9 }),
  think: t => ({ ...REST, armR: [1.25, -0.05, 2.35], armL: [0.55, 0.35, 1.6], headR: [0.1, 0.0, 0.18], browUp: 0.15, smileK: 0.2 }),
  surprise: t => ({ ...REST, armR: [2.35, 0.75, 2.1], armL: [2.35, 0.75, 2.1], lean: -0.12, headR: [-0.12, 0, 0], browUp: 1.0, smileK: 0.0, mouthAdd: 0.6 }),
  worried: t => ({ ...REST, armR: [0.9, 0.35, 0.9 + 0.1 * Math.sin(t * 9)], armL: [0.9, 0.35, 0.9 - 0.1 * Math.sin(t * 9)], lean: -0.1, headR: [0.15, 0.0, 0.08 * Math.sin(t * 3)], browUp: 1.0, smileK: 0.0 }),
  celebrate: t => { const j = Math.abs(Math.sin(t * 5.2)); return ({ ...REST, armR: [2.95, 0.35, 0.2], armL: [2.95, 0.35, 0.2], lean: -0.05, headR: [-0.15, 0, 0], browUp: 0.9, smileK: 1.0, mouthAdd: 0.4, lift: 0.28 * j, legs: [0.25 * j, 0.25 * j, 0.5 * j, 0.5 * j] }); },
  thumbs: t => ({ ...REST, armR: [1.35, 0.25, 1.4], armL: [0.05, 0.12, 0.2], headR: [0.05, -0.1, 0.05], browUp: 0.6, smileK: 1.0 }),
  wave: t => ({ ...REST, armR: [2.7, 0.45 + 0.3 * Math.sin(t * 9), 0.5], armL: [0.05, 0.12, 0.2], headR: [-0.05, 0, 0.05], browUp: 0.7, smileK: 1.0 }),
  place: t => { const c = 0.5 + 0.5 * Math.sin(t * 5.5); return ({ ...REST, armR: [0.8 + 0.5 * c, 0.1, 0.7 - 0.4 * c], armL: [0.8 + 0.5 * c, 0.1, 0.7 - 0.4 * c], lean: 0.18 + 0.15 * (1 - c), headR: [0.3, 0, 0], browUp: 0.4, smileK: 0.6, tool: 2 }); },
  stomp: t => { const j = Math.max(0, Math.sin((t - 27.15) * 7.0)); return ({ ...REST, armR: [0.4, 0.6, 0.4], armL: [0.4, 0.6, 0.4], headR: [0.25, 0, 0], browUp: 0.6, smileK: 0.9, lift: 0.3 * j, legs: [0.3 * j, 0.3 * j, 0.6 * j, 0.6 * j] }); },
  hammer: t => {   // ciclo de 0,6 s; impacto em fase 0,75
    const ph = ((t - HAM0) / 0.6) % 1; let k;
    if (ph < 0.55) k = ss(ph / 0.55); else if (ph < 0.75) k = 1 - ei((ph - 0.55) / 0.2); else k = 0.25 * ss((ph - 0.75) / 0.25);
    return ({ ...REST, armR: mix([0.7, 0.1, 0.12], [2.75, 0.12, 1.35], k), armL: mix([0.72, -0.05, 0.3], [2.4, 0.0, 1.5], k), lean: mix(0.32, -0.06, k), headR: [0.3, 0, 0], legs: [0.15, -0.15, 0.1, 0.1], browUp: 0.4, smileK: 0.5, tool: 1 });
  },
};
const HAM0 = 12.45;   // início do martelar (impactos em HAM0 + 0,45 + 0,6 k)
const HAM1 = 17.3;
// agenda de poses: [t, nome]
const ACT = [
  [0, 'look'], [3.35, 'idle'], [4.55, 'pointDown'], [5.8, 'idle'], [7.2, 'look'], [8.1, 'point'], [9.6, 'idle'], [10.85, 'surprise'],
  [12.0, 'idle'], [HAM0, 'hammer'], [HAM1, 'idle'], [18.6, 'think'], [20.3, 'present'], [21.9, 'idle'], [22.5, 'point'], [25.9, 'idle'],
  [27.1, 'stomp'], [28.0, 'thumbs'], [28.6, 'idle'], [29.4, 'place'], [32.0, 'idle'], [32.9, 'worried'], [35.6, 'pointDown'], [39.0, 'thumbs'],
  [40.6, 'idle'], [43.5, 'celebrate'], [44.9, 'idle'], [45.6, 'look'], [46.6, 'think'], [48.6, 'present'], [50.9, 'point'], [53.2, 'present'],
  [55.4, 'wave'], [58.4, 'present'], [61.2, 'celebrate'], [62.9, 'wave'], [64.5, 'present'],
];
function poseAt(t) {
  let i = 0; while (i < ACT.length - 1 && t >= ACT[i + 1][0]) i++;
  const cur = P[ACT[i][1]](t), prev = i > 0 ? P[ACT[i - 1][1]](t) : cur;
  const k = i > 0 ? ss((t - ACT[i][0]) / 0.28) : 1;
  const o = {};
  for (const key of ['armR', 'armL', 'legs', 'lean', 'headR', 'browUp', 'smileK', 'lift']) o[key] = mix(prev[key] ?? REST[key], cur[key] ?? REST[key], k);
  o.tool = k > 0.5 ? (cur.tool || 0) : (prev.tool || 0);
  o.mouthAdd = mix(prev.mouthAdd || 0, cur.mouthAdd || 0, k);
  return o;
}

// ------------------------------------------------------------------ eventos (também usados pelo som)
const T_ = {
  outline: W('terreno', 'casa') - 0.1,
  flag: W('terreno', 'ali') - 0.05,
  blockDrop: W('problema', 'problema') - 0.35, blockLand: W('problema', 'problema') + 0.15,
  sink0: W('problema', 'lama') - 0.5, sink1: W('problema', 'peso') + 0.55,
  stkWave: 14.0,
  platL1: W('plataforma', 'coloca') - 0.15, platL2: W('plataforma', 'camadas') + 0.25, platL3: W('plataforma', 'sobre') + 0.1,
  stone0: W('construcoes', 'começa') + 0.1, brick0: W('construcoes', 'pedras') - 0.1,
  flood0: W('construcoes', 'água') - 0.3, flood1: W('construcoes', 'paredes') + 0.2,
  base0: W('construcoes', 'pedras', 1) - 0.2, base1: W('construcoes', 'base') + 0.1,
  recede: W('construcoes', 'desenvolve'), walls1: W('construcoes', 'proteger') + 0.3,
  roof: W('expansao', 'primeira') - 0.05, det: W('expansao', 'casa') - 0.15,
  houses: W('expansao', 'constrói'), canals: W('expansao', 'abre'), boats: W('expansao', 'circulação') - 0.3, bridges: W('expansao', 'conecta'),
  grow2: W('revelacao', 'se') - 0.1, grow3: W('revelacao', 'parabéns') - 0.3, veneza: W('revelacao', 'veneza'),
};
const impacts = []; for (let k = 0; HAM0 + 0.45 + 0.6 * k < HAM1; k++) impacts.push(HAM0 + 0.45 + 0.6 * k);

function estado(t) {
  const c = spline(CAM, t);
  const f = feet(t), po = poseAt(t);
  // andando?
  const sp = (distAt(t + 0.05) - distAt(t - 0.05)) / 0.1;
  const walkK = cl(sp / 0.6);
  let yaw = faceAt(t);
  if (walkK > 0.05) { const a = feet(t - 0.08), b = feet(t + 0.08); const dx = b[0] - a[0], dz = b[2] - a[2]; if (Math.hypot(dx, dz) > 1e-3) { let ty = yawTo(dx, dz); let d = ty - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += d * walkK; } }
  const ph = distAt(t) / 0.95 * Math.PI;
  const sw = Math.sin(ph) * 0.5 * walkK;
  const legs = [po.legs[0] + sw, po.legs[1] - sw, po.legs[2] + Math.max(0, -Math.sin(ph)) * 0.55 * walkK, po.legs[3] + Math.max(0, Math.sin(ph)) * 0.55 * walkK];
  const armR = [po.armR[0] - sw * 0.9 * (1 - cl(po.armR[0] - 0.4)), po.armR[1], po.armR[2] + 0.2 * walkK];
  const armL = [po.armL[0] + sw * 0.9 * (1 - cl(po.armL[0] - 0.4)), po.armL[1], po.armL[2] + 0.2 * walkK];
  const bob = Math.abs(Math.sin(ph)) * 0.035 * walkK;
  const fr = Math.min(TL.mouth.length - 1, Math.round(t * FPS));
  const mouth = cl(TL.mouth[fr] * 0.85 + po.mouthAdd);
  const blink = (t % 3.3) < 0.11 ? 1 : 0;

  // obra
  const outK = cl(sm(T_.outline, T_.outline + 0.4, t) - sm(T_.blockDrop - 0.5, T_.blockDrop, t)) + 0.8 * cl(sm(19.9, 20.3, t) - sm(22.2, 22.6, t));
  const flagW = eo((t - T_.flag) / 0.35) * (1 + 0.25 * Math.sin(cl((t - T_.flag) / 0.35) * Math.PI)) * (1 - sm(11.8, 12.2, t));
  let blk = [-4.0, 0.75, 2.55, 0];
  if (t > T_.blockDrop) {
    const u = cl((t - T_.blockDrop) / (T_.blockLand - T_.blockDrop));
    let y = 0.75 + 6.0 * (1 - u * u);
    if (t > T_.blockLand) y = 0.75 + 0.06 * Math.max(0, Math.sin((t - T_.blockLand) * 18)) * Math.exp(-(t - T_.blockLand) * 8);
    if (t > T_.sink0) { const s = cl((t - T_.sink0) / (T_.sink1 - T_.sink0)); y -= 0.35 * ss(s / 0.35) + 2.25 * ei(s); }
    blk = [-4.0, y, 2.55, 1];
  }
  const bulge = t > T_.sink0 ? 0.9 * sm(T_.sink0, T_.sink0 + 1.2, t) * (1 - 0.35 * sm(T_.sink1 - 0.6, T_.sink1 + 0.4, t)) : 0;
  let heroK = -1; if (t > 12.0) { heroK = 0; for (let k = 0; k < 3; k++) heroK += 0.3333 * eo((t - impacts[k]) / 0.08); }
  const stkT = t > T_.stkWave ? t - T_.stkWave : -1;
  const platK = [t > T_.platL1 ? t - T_.platL1 : -1, t > T_.platL2 ? t - T_.platL2 : -1, t > T_.platL3 ? t - T_.platL3 : -1];
  // paredes: 1ª fiada de pedra, depois tijolos; mais tarde a base de pedra sobe por fiadas
  let wallH = 0;
  if (t > T_.stone0) wallH = 0.105 * eo((t - T_.stone0) / 0.6);
  if (t > T_.brick0) wallH = 0.105 + 0.6 * ss((t - T_.brick0) / 1.5);
  if (t > T_.walls1 - 1.2) wallH = mix(0.705, 1.0, ss((t - (T_.walls1 - 1.2)) / 1.3));
  let stoneH = 0.34;
  if (t > T_.base0) { const n = cl((t - T_.base0) / (T_.base1 - T_.base0)) * 3; stoneH = 0.34 + 0.34 * (Math.floor(n) + eo((n % 1) / 0.35)); stoneH = Math.min(stoneH, 1.36); }
  const wLvl = 0.92 * sm(T_.flood0, T_.flood0 + 1.6, t) * (1 - sm(T_.recede, T_.recede + 1.8, t));
  const wavA = 1 + 1.6 * sm(T_.flood0, T_.flood0 + 0.8, t) * (1 - sm(T_.recede, T_.recede + 1.5, t));
  const wetK = 0.67 + (1.95 - 0.67) * sm(T_.flood0 + 0.8, T_.flood1, t) - 1.4 * sm(T_.recede + 0.5, T_.walls1, t);
  const roofK = sm(T_.roof, T_.roof + 0.55, t);
  const detK = eo((t - T_.det) / 0.5);
  const pileK = t > 28.3 ? 1 : 0;
  let cityG = 0;
  if (t > T_.houses) cityG = 17 * ss((t - T_.houses) / 1.8);
  if (t > T_.canals) cityG = mix(17, 21, ss((t - T_.canals) / 4.0));
  if (t > T_.grow2) cityG = mix(21, 118, ss((t - T_.grow2) / (T_.grow3 - T_.grow2 + 0.2)));
  const canalK = sm(T_.canals + 0.05, T_.canals + 1.4, t);
  const boatK = eo((t - T_.boats) / 0.7);
  const bridgeK = sm(T_.bridges + 0.05, T_.bridges + 1.5, t);
  const sx = mix(16, 28, sm(45.5, 55.0, t)), sx2 = mix(sx, 40, sm(57.5, 61.8, t));
  const sz = mix(-62, -80, sm(45.5, 55.0, t)), sz2 = mix(sz, -108, sm(57.5, 61.8, t));

  return {
    sunDir: [-0.5, 0.78, 0.38].map(v => v / Math.hypot(-0.5, 0.78, 0.38)),
    camPos: c.slice(0, 3), camTgt: c.slice(3, 6), focal: c[6], camRoll: 0, shake: [0, 0], expo: 1.05, fade: cl(t / 0.25) * (1 - sm(TL.dur - 0.25, TL.dur, t)),
    hP: [f[0], f[1] + po.lift + bob, f[2]], hYaw: yaw, hScale: 0.8, legs, lean: po.lean, armR, armL, headR: po.headR,
    mouth, browUp: po.browUp, blink, smileK: po.smileK, tool: po.tool, hOn: 1,
    slab: [-sx2, sx2, sz2, 3.0], wLvl, wavA, outK, flag: [-2.25, 0.25, 2.88, flagW], blk, bulge, heroK, stkT, platK,
    treeK: treeK(cityG), wallK: [wallH, stoneH], wetK, roofK, detK, pileK, cityG, canalK, bridgeK, boatK,
  };
}

const TREES = [[-3.6, -4.6], [3.9, -5.2], [-1.2, -6.0], [-5.4, -10.6], [-6.2, -11.8], [4.2, -15.5], [5.4, -16.8], [-2.6, -24.6], [-0.9, -25.6], [6.4, -32.6], [-6.4, -39.6], [2.4, -48.6]];
const treeK = g => TREES.map(([x, z]) => 1 - ss((g - Math.hypot(x, z - 0.4) + 3) / 3));
module.exports = { estado, T_, impacts, W, TL, FPS, CAM };
