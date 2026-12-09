import React, { useLayoutEffect, useRef, useMemo } from 'react';
import { outline, Pix } from './pixel';
import { hash } from './lib';

// ===================== utilidades de grade =====================
const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill(null));
const hex2 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2 = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const shade = (h, f = 0.78) => { const [r, g, b] = hex2(h); return rgb2(r * f, g * f, b * f); };
export const light = (h, f = 0.35) => { const [r, g, b] = hex2(h); return rgb2(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); };
export const rot90 = g => { const H = g.length, W = g[0].length; const o = grid(H, W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[W - 1 - x][y] = g[y][x]; return o; }; // anti-horário: cabeça para a esquerda
export const flip = g => g.map(r => r.slice().reverse());
export const sepiaGrid = (g, k = 1) => g.map(r => r.map(c => {
  if (!c) return c; const [R, G, B] = hex2(c); const y = (0.3 * R + 0.59 * G + 0.11 * B) / 255;
  return rgb2(R + (y * 235 + 30 - R) * k, G + (y * 200 + 22 - G) * k, B + (y * 140 + 15 - B) * k);
}));

// fonte 3x5 para números de camisa
const DIG = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };

// ===================== uniformes =====================
export const KITS = {
  pal: { shirt: '#11803d', trim: '#f4f4f4', shorts: '#f4f4f4', socks: '#11803d', num: '#f4f4f4', sponsor: '#f4f4f4' },
  palBranco: { shirt: '#f2f2f2', trim: '#11803d', shorts: '#f2f2f2', socks: '#f2f2f2', num: '#11803d', sponsor: '#11803d' },
  palestra: { shirt: '#f1ead8', trim: '#f1ead8', shorts: '#f1ead8', socks: '#3b2a1c', crest: 'palestra' },
  pal1942: { shirt: '#1d5e34', trim: '#f0ede4', shorts: '#f0ede4', socks: '#1d5e34' },
  toluca: { shirt: '#d21f2c', stripe: '#f4f4f4', stripeMode: 'thin', trim: '#f4f4f4', shorts: '#1b1b1b', socks: '#f4f4f4', num: '#f4f4f4' },
  goleiro: { shirt: '#f2d21c', trim: '#1b1b1b', shorts: '#f2d21c', socks: '#f2d21c', gloves: '#2a2a2a' },
  sundowns: { shirt: '#f7d417', trim: '#127a3c', shorts: '#1f43a0', socks: '#f7d417', num: '#1f43a0' },
  psg: { shirt: '#14245c', stripe: '#d4202e', stripeMode: 'center', trim: '#f4f4f4', shorts: '#14245c', socks: '#14245c', num: '#f4f4f4' },
};
const SKINS = [['#c98a5a', '#a96d43'], ['#8d5b3b', '#6f4429'], ['#e3b38d', '#c4906a'], ['#5f3c26', '#482c1b'], ['#d9a173', '#b47f55']];
const HAIRS = ['#2a1a10', '#141010', '#5a3a1e', '#0e0b0a', '#3b2616'];

// ===================== jogador: 24 x 42 (8 linhas livres em cima para os braços erguidos) =====================
// pose: stand | run (f 0-3) | up (braços em V) | lift (mãos juntas acima da cabeça) | point (um braço para o alto) | hug (braços abertos) | kick (f 0-1) | crouch
export function jogador({ kit = KITS.pal, pose = 'stand', f = 0, back = false, num = null, skin = 0, hair = 0, smile = false }) {
  const W = 24, H = 44, oy = 8, g = grid(W, H);
  const [SK, SKD] = SKINS[skin % SKINS.length]; const HR = HAIRS[hair % HAIRS.length];
  const bob = pose === 'run' && f % 2 === 1 ? -1 : 0;
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y + oy + bob); if (c && x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, typeof c === 'function' ? c(x, y) : c); };
  const seg = (x0, y0, x1, y1, col, th = 2) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; const c = typeof col === 'function' ? col(u) : col; for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) put(Math.floor(x) + a, Math.floor(y) + b, c); }
  };
  const shirtAt = (x, y) => {
    let c = kit.shirt;
    if (kit.stripe && kit.stripeMode === 'thin' && (x - 7) % 3 === 2) c = kit.stripe;
    if (kit.stripe && kit.stripeMode === 'center' && x >= 10 && x <= 13) c = (x === 10 || x === 13) ? kit.trim : kit.stripe;
    return x >= 16 ? shade(c, 0.82) : c;
  };
  // ---- pernas ----
  const legCol = sockTop => u => (u < sockTop ? (u < 0.12 ? kit.shorts : SK) : u < 0.88 ? kit.socks : '#1c1c1c');
  let L = [[9, 23], [9, 33]], R = [[14, 23], [14, 33]];
  if (pose === 'run') {
    const k = f % 4;
    if (k === 0) { L = [[9, 23], [10, 29]]; R = [[14, 23], [15, 33]]; }
    if (k === 2) { L = [[9, 23], [8, 33]]; R = [[14, 23], [13, 29]]; }
    if (k === 1 || k === 3) { L = [[9, 23], [8, 32]]; R = [[14, 23], [15, 32]]; }
  }
  if (pose === 'up' || pose === 'lift' || pose === 'point') { L = [[9, 23], [8, 33]]; R = [[14, 23], [15, 33]]; }
  if (pose === 'hug') { L = [[9, 23], [7, 33]]; R = [[14, 23], [16, 33]]; }
  if (pose === 'crouch') { L = [[9, 23], [6, 31]]; R = [[14, 23], [17, 31]]; }
  if (pose === 'kick') { if (f % 2 === 0) { R = [[14, 23], [17, 28]]; } else { R = [[14, 23], [12, 34]]; L = [[9, 23], [8, 33]]; } }
  [L, R].forEach(([[x0, y0], [x1, y1]]) => { seg(x0 - 1, y0, x1 - 1, y1, legCol(0.38), 3); rect(x1 - 2, y1 + 1, x1 + 1, y1 + 1, '#1c1c1c'); });
  // ---- calção ----
  rect(7, 19, 16, 22, (x, y) => (y >= 21 && x >= 11 && x <= 12) ? null : (x >= 15 ? shade(kit.shorts, 0.82) : kit.shorts));
  // ---- tronco ----
  rect(7, 9, 16, 18, shirtAt);
  rect(10, 9, 13, 9, kit.trim);
  if (!back) {
    if (kit.sponsor) rect(9, 14, 14, 14, (x) => (x % 2 === 0 ? kit.sponsor : light(kit.shirt, 0.25)));
    if (kit.crest === 'palestra') { rect(13, 11, 15, 13, '#b8262b'); put(14, 11, '#fff'); put(13, 12, '#fff'); put(14, 12, '#fff'); put(15, 12, '#fff'); put(14, 13, '#fff'); }
    else if (kit.num) { put(14, 11, kit.num); put(15, 11, kit.num); put(14, 12, kit.num); put(15, 12, kit.num); }
  } else if (num != null && kit.num) {
    const ds = String(num).split(''); const x0 = ds.length === 1 ? 10 : 8;
    ds.forEach((d, i) => DIG[d].forEach((r, yy) => r.split('').forEach((v, xx) => { if (v === '1') put(x0 + i * 4 + xx, 11 + yy, kit.num); })));
  }
  // ---- braços ----
  const sh = { L: [6, 10], R: [17, 10] };
  let hand = { L: [5, 18], R: [18, 18] };
  if (pose === 'run') { const k = f % 4; if (k === 0) hand = { L: [8, 15], R: [3, 17] }; if (k === 2) hand = { L: [3, 17], R: [15, 15] }; if (k % 2) hand = { L: [4, 17], R: [19, 17] }; }
  if (pose === 'up') hand = f % 2 ? { L: [2, -5], R: [21, -5] } : { L: [3, -6], R: [20, -6] };
  if (pose === 'lift') hand = { L: [10, -7], R: [13, -7] };
  if (pose === 'point') hand = { L: [9, 14], R: [21, -5] };
  if (pose === 'hug') hand = { L: [0, 11], R: [23, 11] };
  if (pose === 'crouch') hand = { L: [3, 15], R: [20, 15] };
  if (pose === 'kick') hand = { L: [2, 13], R: [21, 15] };
  const gl = kit.gloves;
  ['L', 'R'].forEach(s => {
    const [x0, y0] = sh[s], [x1, y1] = hand[s];
    seg(x0, y0, x1, y1, u => (u < 0.36 ? (s === 'R' ? shade(kit.shirt, 0.82) : kit.shirt) : (gl && u > 0.8 ? gl : (s === 'R' ? SKD : SK))), 2);
    rect(x1 - 0, y1, x1 + 1, y1 + 1, gl || (s === 'R' ? SKD : SK));
  });
  // ---- cabeça ----
  rect(11, 8, 12, 8, SKD);
  rect(8, 0, 15, 7, (x, y) => (((x === 8 || x === 15) && (y === 0 || y === 7)) ? null : (x >= 14 ? SKD : SK)));
  if (back) { rect(8, 0, 15, 5, (x, y) => (((x === 8 || x === 15) && y === 0) ? null : ((x + y) % 4 === 0 ? light(HR, 0.15) : HR))); }
  else {
    rect(8, 0, 15, 1, (x, y) => (((x === 8 || x === 15) && y === 0) ? null : HR)); put(8, 2, HR); put(15, 2, HR); put(9, 2, HR); put(14, 2, HR); put(8, 3, HR); put(15, 3, HR);
    put(10, 4, '#1b1410'); put(13, 4, '#1b1410');
    if (smile) { put(10, 6, '#5a1a1a'); put(11, 6, '#7a2222'); put(12, 6, '#7a2222'); put(13, 6, '#5a1a1a'); }
    else { put(11, 6, SKD); put(12, 6, SKD); }
  }
  return outline(g);
}
// goleiro voando: o sprite de braços erguidos girado 90 graus (cabeça e mãos para a esquerda)
export const goleiroVoo = () => rot90(jogador({ kit: KITS.goleiro, pose: 'lift', skin: 2, hair: 1 }));

export const bola = (k = 0) => {
  const g = grid(7, 7), W = '#f6f6f6', D = '#2a2a2a';
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const dx = x - 3, dy = y - 3; if (dx * dx + dy * dy <= 10) g[y][x] = W; }
  const spots = [[[3, 3], [1, 1], [5, 1], [1, 5], [5, 5]], [[3, 2], [1, 4], [5, 4], [3, 5], [2, 1]]][k % 2];
  spots.forEach(([x, y]) => (g[y][x] = D));
  return outline(g);
};

// ===================== taças (torno: perfil de raio por linha, metal iluminado pela esquerda) =====================
const METAL = { gold: ['#7a4a08', '#b8780f', '#e2a516', '#f7cf4a', '#fff2b0'], silver: ['#4a4f58', '#8a919c', '#c3c9d1', '#e6eaee', '#ffffff'] };
function lathe(g, cx, y0, prof, pal, cut) {
  prof.forEach((r, i) => {
    const y = y0 + i; if (r <= 0 || y < 0 || y >= g.length) return;
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const u = (x + 0.5 - cx) / r; if (Math.abs(u) > 1.02 || x < 0 || x >= g[0].length) continue;
      const k = u < -0.78 ? 2 : u < -0.35 ? 4 : u < 0.05 ? 3 : u < 0.6 ? 2 : 1;
      g[y][x] = cut ? cut(x, y, k, pal) : pal[k];
    }
  });
}
function ring(g, cx, cy, rx, ry, th, col) { for (let a = 0; a < 360; a += 2) { const t = a * Math.PI / 180; for (let d = 0; d < th; d++) { const x = Math.round(cx + (rx - d) * Math.cos(t)), y = Math.round(cy + (ry - d) * Math.sin(t)); if (g[y] && x >= 0 && x < g[0].length) g[y][x] = col; } } }
const span = (n, f) => Array.from({ length: n }, (_, i) => f(i / Math.max(1, n - 1), i));

// tipo: brasileiro | copabr | liberta | paulista | mundial ; verde: 0..1 (só no mundial: continentes ficando verdes)
export function taca(tipo, verde = 0) {
  const W = 30, H = 44, g = grid(W, H), cx = 15;
  if (tipo === 'brasileiro') {
    const P = METAL.gold;
    ring(g, 5, 11, 3, 5, 2, P[1]); ring(g, 25, 11, 3, 5, 2, P[1]);
    lathe(g, cx, 4, [...span(14, u => 11 - 7 * u * u), ...span(6, () => 2), 3.5, 3.5, ...span(6, () => 2.2), ...span(3, u => 5 + u), 8, 8, 8, 8, 8.5], P);
    for (let x = 7; x <= 23; x++) { if (g[37] && g[37][x]) g[37][x] = '#2e5a2e'; if (g[38] && g[38][x]) g[38][x] = '#2e5a2e'; }
    lathe(g, cx, 0, [2, 3.2, 3.6, 3.2], METAL.silver);     // bola no topo
  }
  if (tipo === 'copabr') {
    const P = METAL.silver;
    for (let y = 6; y <= 18; y++) { const e = Math.round(6 * Math.sin((y - 6) / 12 * Math.PI)); for (let d = 0; d < 2; d++) { if (g[y][6 - e + d] === null) g[y][Math.max(0, 6 - e + d)] = P[1]; g[y][Math.min(W - 1, 23 + e - d)] = P[1]; } }
    lathe(g, cx, 4, [...span(4, () => 10), ...span(12, u => 10 - 3 * u), ...span(4, u => 6 - 3.5 * u), ...span(5, () => 2.5), ...span(4, u => 4 + 4 * u), 9, 9, 9.5], P);
    for (let y = 9; y <= 13; y++) for (let x = 13; x <= 17; x++) g[y][x] = (y === 9 || y === 13 || x === 13 || x === 17) ? '#e2a516' : '#1d3f8a';  // placa CBF estilizada
    for (let x = 9; x <= 21; x += 3) g[3][x] = '#e2a516';
  }
  if (tipo === 'liberta') {
    const P = METAL.silver;
    lathe(g, cx, 0, [0.8, 1.2, 1.2, 1.6, 1.2, 0.8], ['#e2a516', '#b8780f', '#e2a516', '#f7cf4a', '#fff2b0']);   // jogadorzinho dourado
    lathe(g, cx, 6, span(9, u => 0.5 + 4.6 * Math.sin(u * Math.PI)), P);                                         // bola
    ring(g, 9, 17, 2, 2, 1, P[2]); ring(g, 21, 17, 2, 2, 1, P[2]);
    lathe(g, cx, 15, [...span(7, u => 5 - 2 * u), ...span(5, () => 1.8), 3, 4.5], P);
    const BASE = ['#140d0b', '#22161a', '#2e1e1c', '#3e2a24', '#4e362c'];
    lathe(g, cx, 29, [9.5, ...span(12, () => 9), 9.5], BASE, (x, y, k) => (y > 29 && y < 42 && (y - 30) % 3 !== 2 && (x - 7) % 4 !== 3 && Math.abs(x + 0.5 - cx) < 7.5) ? (k >= 3 ? METAL.silver[4] : k >= 2 ? METAL.silver[3] : METAL.silver[2]) : BASE[k]);
    for (let x = 6; x <= 24; x++) { if (g[29][x]) g[29][x] = METAL.silver[3]; if (g[42] && g[42][x]) g[42][x] = METAL.silver[2]; }
  }
  if (tipo === 'paulista') {
    const P = METAL.gold;
    for (let y = 4; y <= 20; y++) { g[y][4] = P[1]; g[y][25] = P[1]; } for (let x = 4; x <= 7; x++) { g[4][x] = P[1]; g[20][x + 2] = P[1]; g[4][x + 18] = P[1]; g[20][x + 16] = P[1]; }
    lathe(g, cx, 2, [...span(22, u => 9.5 - 5.5 * Math.sqrt(u)), ...span(5, () => 2.2), 3.5, ...span(5, u => 4 + 3 * u), 8, 8, 8.5], P);
    for (let x = 9; x <= 21; x++) if (g[12][x]) g[12][x] = P[0];
  }
  if (tipo === 'mundial') {
    const P = METAL.gold, rr = 10;
    for (let y = 0; y <= 2 * rr; y++) for (let x = 0; x <= 2 * rr; x++) {
      const dx = (x - rr) / rr, dy = (y - rr) / rr; const d = dx * dx + dy * dy; if (d > 1) continue;
      const lon = Math.asin(Math.max(-1, Math.min(1, dx / Math.sqrt(Math.max(1e-6, 1 - dy * dy))))) * 180 / Math.PI - 40, lat = -Math.asin(dy) * 180 / Math.PI;
      const land = terra(lon, lat);
      const k = dx < -0.5 ? 2 : dx < -0.1 && dy < 0 ? 4 : dx < 0.3 ? 3 : dx < 0.7 ? 2 : 1;
      const dist = Math.hypot(lon + 50, lat + 10);
      g[y + 1][x + cx - rr] = land ? (dist < verde * 260 ? ['#0b5a2a', '#0e6e33', '#139142', '#22b052', '#5fd47e'][k] : P[Math.max(0, k - 2)]) : P[k];
    }
    lathe(g, cx, 22, [...span(5, u => 2 + 1.5 * u), ...span(6, u => 4 - 1.5 * Math.sin(u * Math.PI)), ...span(4, u => 5 + 2 * u), 8, 8, 8.5], P);
    for (let x = 8; x <= 22; x++) if (g[38] && g[38][x]) g[38][x] = '#2e5a2e';
  }
  return outline(g);
}

// ===================== mapa-múndi grosseiro (1 grau) para o globo =====================
const CONT = [
  [[-168, 66], [-162, 70], [-140, 70], [-120, 72], [-95, 72], [-80, 68], [-62, 60], [-55, 52], [-66, 45], [-70, 41], [-76, 35], [-80, 26], [-82, 30], [-90, 29], [-97, 26], [-97, 20], [-90, 16], [-84, 10], [-78, 8], [-83, 15], [-88, 15], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-125, 49], [-135, 58], [-150, 60], [-165, 60]],
  [[-73, 78], [-60, 82], [-30, 83], [-20, 75], [-22, 70], [-42, 60], [-52, 64], [-58, 75]],
  [[-78, 8], [-72, 12], [-62, 11], [-52, 5], [-35, -5], [-35, -9], [-39, -15], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-63, -41], [-66, -46], [-69, -52], [-74, -52], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 1], [-77, 7]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [0, 50], [4, 52], [8, 54], [10, 58], [5, 62], [12, 66], [20, 70], [30, 70], [40, 67], [45, 60], [40, 45], [30, 41], [26, 37], [20, 38], [15, 40], [12, 44], [8, 44], [3, 42], [0, 38], [-6, 36]],
  [[-17, 21], [-16, 12], [-8, 4], [5, 5], [9, 4], [10, -2], [13, -12], [12, -18], [15, -27], [18, -34], [25, -34], [32, -28], [35, -22], [40, -15], [41, -2], [51, 11], [43, 12], [37, 20], [33, 31], [25, 32], [11, 33], [10, 37], [0, 36], [-9, 33], [-13, 27]],
  [[26, 40], [36, 36], [35, 32], [44, 30], [48, 29], [57, 25], [60, 22], [67, 24], [72, 20], [77, 8], [80, 15], [88, 22], [92, 21], [98, 16], [100, 7], [103, 2], [105, 10], [109, 12], [108, 21], [117, 23], [122, 30], [121, 38], [127, 40], [130, 43], [140, 48], [142, 53], [160, 60], [170, 62], [180, 66], [180, 70], [140, 72], [115, 74], [100, 77], [80, 73], [68, 70], [55, 68], [45, 67], [40, 67], [45, 60], [40, 45], [30, 41]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -18], [153, -25], [151, -34], [144, -38], [138, -35], [131, -31], [117, -35], [114, -28]],
  [[-5, 50], [1, 51], [-2, 57], [-6, 58]], [[44, -25], [50, -15], [49, -12], [44, -16]], [[95, 5], [105, -6], [115, -8], [120, -5], [110, 2], [100, 3]], [[130, 31], [141, 35], [142, 42], [139, 41], [132, 34]],
];
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
let MASK = null;
export function terra(lon, lat) {
  if (!MASK) {
    MASK = new Uint8Array(360 * 180);
    for (let la = 0; la < 180; la++) for (let lo = 0; lo < 360; lo++) { const x = lo - 180 + 0.5, y = 90 - la - 0.5; MASK[la * 360 + lo] = (y < -66 || CONT.some(p => inPoly(x, y, p))) ? 1 : 0; }
  }
  let lo = Math.floor(((lon + 180) % 360 + 360) % 360), la = Math.floor(90 - lat); la = Math.max(0, Math.min(179, la));
  return MASK[la * 360 + lo] === 1;
}

// ===================== globo em pixel (canvas pequeno ampliado) =====================
// rot: longitude no centro; verde: 0..1, a partir do Brasil
export const Globo = ({ size = 600, res = 64, rot = -50, verde = 0, tilt = 12 }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const c = ref.current, x = c.getContext('2d'), im = x.createImageData(res, res), r = res / 2 - 1;
    const ct = Math.cos(tilt * Math.PI / 180), st = Math.sin(tilt * Math.PI / 180);
    for (let py = 0; py < res; py++) for (let px = 0; px < res; px++) {
      const nx = (px + 0.5 - res / 2) / r, ny = (py + 0.5 - res / 2) / r, d = nx * nx + ny * ny, o = (py * res + px) * 4;
      if (d > 1) { im.data[o + 3] = 0; continue; }
      const nz = Math.sqrt(1 - d);
      const y2 = ny * ct - nz * st, z2 = ny * st + nz * ct;          // inclinação do eixo
      const lat = -Math.asin(y2) * 180 / Math.PI, lon = Math.atan2(nx, z2) * 180 / Math.PI + rot;
      const lam = 0.45 + 0.55 * Math.max(0, -0.45 * nx - 0.35 * ny + 0.82 * nz);
      const band = Math.round(lam * 4) / 4;
      let col;
      if (terra(lon, lat)) {
        const dist = Math.acos(Math.max(-1, Math.min(1, Math.sin(lat * Math.PI / 180) * Math.sin(-10 * Math.PI / 180) + Math.cos(lat * Math.PI / 180) * Math.cos(-10 * Math.PI / 180) * Math.cos((lon + 52) * Math.PI / 180)))) * 180 / Math.PI;
        col = dist < verde * 185 ? [24, 150, 68] : [206, 186, 132];
      } else col = [38, 104, 178];
      const edge = d > 0.86 ? 0.7 : 1;
      im.data[o] = col[0] * band * edge; im.data[o + 1] = col[1] * band * edge; im.data[o + 2] = col[2] * band * edge; im.data[o + 3] = 255;
      if (d > 0.93) { im.data[o] = 20; im.data[o + 1] = 18; im.data[o + 2] = 30; }
    }
    x.putImageData(im, 0, 0);
  });
  return <canvas ref={ref} width={res} height={res} style={{ width: size, height: size, imageRendering: 'pixelated', display: 'block' }} />;
};

// torcida: pessoinhas de 2x4 pixels (cabelo, rosto, camisa), fileiras desencontradas; algumas pulam e erguem os braços
const PELE = ['#e3b38d', '#c98a5a', '#8d5b3b', '#5f3c26', '#d9a173'], CAB = ['#2a1a10', '#141010', '#5a3a1e', '#0e0b0a', '#b08a50'];
export function drawCrowd(x, y0, y1, w, cols, f, seed = 1, seat = '#30303a') {
  x.fillStyle = seat; x.fillRect(0, y0, w, y1 - y0);
  for (let by = y0, r = 0; by + 4 <= y1; by += 5, r++) {
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, by + 4, w, 1);
    for (let px = (r % 2) * 2 - 1, c = 0; px < w; px += 3, c++) {
      const hsh = hash(c * 3.1 + r * 17.7, seed);
      const jump = hash(c + r * 5.3, f + seed * 7 + Math.floor(c / 6)) > 0.86;
      const yy = by - (jump ? 1 : 0);
      const shirt = cols[Math.floor(hsh * cols.length)];
      x.fillStyle = CAB[Math.floor(hash(c, r + seed) * CAB.length)]; x.fillRect(px, yy, 2, 1);
      x.fillStyle = PELE[Math.floor(hash(c + 1, r + seed) * PELE.length)]; x.fillRect(px, yy + 1, 2, 1);
      x.fillStyle = shirt; x.fillRect(px, yy + 2, 2, 2);
      if (jump) { x.fillStyle = PELE[Math.floor(hash(c + 1, r + seed) * PELE.length)]; x.fillRect(px - 1, yy - 1, 1, 2); x.fillRect(px + 2, yy - 1, 1, 2); }
    }
  }
}

// ===================== estádio em pixel (canvas 135 x 240, cada pixel = 8 px na tela) =====================
// t: tempo (torcida mexendo), noite, flash (0..1), torcida: cores
const TORCIDA_PAL = ['#11803d', '#0c5c2c', '#f2f2f2', '#d9d9d9', '#1a1a1a', '#11803d', '#f2f2f2', '#e8c9a0', '#8d5b3b'];
export const Estadio = ({ t = 0, w = 135, h = 240, horizonte = 118, noite = true, flash = 0, torcida = TORCIDA_PAL, cam = 0, campo = true }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const c = ref.current, x = c.getContext('2d');
    const f = Math.floor(t * 10);
    // céu
    for (let y = 0; y < 40; y++) { const k = y / 40; x.fillStyle = noite ? `rgb(${8 + 14 * k},${12 + 22 * k},${34 + 40 * k})` : `rgb(${120 + 60 * k},${170 + 40 * k},${220})`; x.fillRect(0, y, w, 1); }
    if (noite) for (let i = 0; i < 30; i++) { const sx = Math.floor(hash(i, 3) * w), sy = Math.floor(hash(i, 4) * 30); if (hash(i + f * 0.01, 9) > 0.2) { x.fillStyle = '#cfd8ff'; x.fillRect(sx, sy, 1, 1); } }
    // arquibancadas: três anéis com marquises escuras entre eles
    [[30, 58], [60, 88], [90, horizonte]].forEach(([y0, y1], i) => {
      drawCrowd(x, y0, y1, w, torcida, f, i + 1 + Math.floor(cam));
      x.fillStyle = `rgba(0,0,0,${0.32 - 0.12 * i})`; x.fillRect(0, y0, w, y1 - y0);
      x.fillStyle = '#1c1c24'; x.fillRect(0, y1, w, 2);
    });
    // flashes de câmeras na torcida
    for (let i = 0; i < 6; i++) { if (hash(i, f) > 0.6) { x.fillStyle = '#ffffff'; x.fillRect(Math.floor(hash(i * 3, f) * w), 32 + Math.floor(hash(i * 5, f) * (horizonte - 40)), 1, 1); } }
    // torres de refletor
    if (noite) [12, w - 13].forEach(px => {
      x.fillStyle = '#3a3a44'; x.fillRect(px, 8, 1, 30);
      for (let gy = 0; gy < 5; gy++) for (let gx = -4; gx <= 4; gx++) { x.fillStyle = (gx + gy) % 2 ? '#fff6c8' : '#ffffff'; x.fillRect(px + gx, 3 + gy, 1, 1); }
      const gr = x.createRadialGradient(px, 5, 1, px, 5, 30); gr.addColorStop(0, 'rgba(255,250,210,0.55)'); gr.addColorStop(1, 'rgba(255,250,210,0)'); x.fillStyle = gr; x.fillRect(px - 30, 0, 60, 40);
    });
    // placas de publicidade
    for (let xx = 0; xx < w; xx++) { x.fillStyle = Math.floor((xx + cam) / 22) % 2 ? '#0e6e33' : '#14245c'; x.fillRect(xx, horizonte, 1, 5); if (xx % 3 === 0 && (xx + f) % 7 < 4) { x.fillStyle = '#fff'; x.fillRect(xx, horizonte + 2, 1, 1); } }
    // gramado com faixas
    if (campo) for (let y = horizonte + 5; y < h; y++) {
      const d = (y - horizonte) / (h - horizonte); const band = Math.floor(Math.pow(d, 0.6) * 9) % 2;
      x.fillStyle = band ? '#2f8a3a' : '#3a9a44'; x.fillRect(0, y, w, 1);
    }
    if (campo) { x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(0, horizonte + 14, w, 1); }
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(0, 0, w, h); }
  });
  return <canvas ref={ref} width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, width: w * 8, height: h * 8, imageRendering: 'pixelated' }} />;
};

// ===================== área do gol (visto de trás dos atacantes, como na foto do lance) =====================
// rede: impacto (0..1) faz a rede estufar no ponto da bola
export const AreaGol = ({ t = 0, impacto = 0, bx = 20, by = 132, flash = 0 }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const c = ref.current, x = c.getContext('2d'), w = 135, h = 240, f = Math.floor(t * 10);
    const TOR = ['#f2f2f2', '#e6e6e6', '#11803d', '#0c5c2c', '#f2f2f2', '#11803d', '#1a1a1a', '#d9d9d9'];
    [[0, 30], [32, 62], [64, 96]].forEach(([y0, y1], i) => { drawCrowd(x, y0, y1, w, TOR, f, i + 5); x.fillStyle = '#1c1c24'; x.fillRect(0, y1, w, 2); });
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 0, w, 96);
    // grade e placas atrás do gol
    for (let xx = 0; xx < w; xx++) { x.fillStyle = Math.floor(xx / 18) % 2 ? '#0e6e33' : '#1f2a44'; x.fillRect(xx, 96, 1, 10); if (xx % 4 === 1) { x.fillStyle = '#ffffff'; x.fillRect(xx, 100, 1, 2); } }
    // gramado
    for (let y = 106; y < h; y++) { const band = Math.floor(Math.pow((y - 106) / (h - 106), 0.7) * 8) % 2; x.fillStyle = band ? '#3c9a46' : '#46a650'; x.fillRect(0, y, w, 1); }
    x.fillStyle = '#ffffff'; x.fillRect(0, 150, w, 1);                       // linha do gol
    // rede (losangos) com estufamento perto da bola
    const top = 92, gy = 150, L = 6, R = 128;
    for (let y = top + 1; y < gy; y++) for (let xx = L + 1; xx < R; xx++) {
      const dx = xx - bx, dy = y - by, dd = Math.sqrt(dx * dx + dy * dy);
      const push = impacto * Math.max(0, 1 - dd / 16) * 3;
      const u = xx - push * Math.sign(dx || 1), v = y - push * Math.sign(dy || 1);
      if (Math.floor(u + v) % 4 === 0 || Math.floor(u - v + 400) % 4 === 0) { x.fillStyle = 'rgba(245,245,245,0.75)'; x.fillRect(xx, y, 1, 1); }
    }
    // traves
    x.fillStyle = '#ffffff'; x.fillRect(L, top, R - L + 2, 2); x.fillRect(L, top, 2, gy - top); x.fillRect(R, top, 2, gy - top);
    x.fillStyle = '#c9c9c9'; x.fillRect(L + 1, top + 2, 1, gy - top - 2); x.fillRect(R + 1, top + 2, 1, gy - top - 2);
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(0, 0, w, h); }
  });
  return <canvas ref={ref} width={135} height={240} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, imageRendering: 'pixelated' }} />;
};

// sprite posicionado na grade de 8 px (x, y em pixels da arte, pé no y)
export const Spr = ({ g, x, y, s = 8, style }) => (
  <div style={{ position: 'absolute', left: Math.round(x) * s - Math.floor(g[0].length / 2) * s, top: Math.round(y) * s - g.length * s, ...style }}><Pix g={g} s={s} /></div>
);

// confete em pixel caindo
export const Confete = ({ t, t0, n = 90, cores = ['#11803d', '#f4f4f4', '#ffcc1f', '#22b052'], area = [0, 0, 1080, 1500], s = 12 }) => {
  if (t < t0) return null;
  const u = t - t0;
  return <>{Array.from({ length: n }, (_, i) => {
    const x = area[0] + hash(i, 11) * area[2] + Math.sin(u * 3 + i) * 20;
    const y = area[1] - 60 + ((hash(i, 12) * area[3] * 0.6 + u * (260 + 220 * hash(i, 13))) % (area[3] + 60));
    return <div key={i} style={{ position: 'absolute', left: Math.round(x / s) * s, top: Math.round(y / s) * s, width: s, height: (Math.floor(u * 8 + i) % 2) ? s : s / 2, background: cores[i % cores.length] }} />;
  })}</>;
};
