import React, { useLayoutEffect, useRef } from 'react';
import { INK } from './lib';

// ---------- pixel art desenhada em código: grade de cores -> retângulos (com contorno automático) ----------
const OUT = '#1b1410';
export const outline = g => {
  const h = g.length, w = g[0].length; const o = g.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x]) {
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx])) o[y][x] = OUT;
  }
  return o;
};
export const Pix = ({ g, s = 10, style }) => {
  const h = g.length, w = g[0].length; const rects = [];
  for (let y = 0; y < h; y++) { let x = 0; while (x < w) { const c = g[y][x]; if (!c) { x++; continue; } let e = x; while (e + 1 < w && g[y][e + 1] === c) e++; rects.push(<rect key={y * w + x} x={x} y={y} width={e - x + 1} height={1} fill={c} />); x = e + 1; } }
  return <svg width={w * s} height={h * s} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" style={{ display: 'block', ...style }}>{rects}</svg>;
};
const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill(null));

// menino (Cristiano criança / jovem), 26x42; kit: { a, b (listras), shorts, socks }
export const kid = ({ a = '#f2f2f2', b = null, shorts = '#1d3f8a', socks = '#f2f2f2', ball = true }) => {
  const g = grid(30, 42);
  const SK = '#c98a5a', SKD = '#a96d43', HR = '#2a1a10', HR2 = '#43291a';
  const put = (x, y, c) => { if (y >= 0 && y < 42 && x >= 0 && x < 30) g[y][x] = c; };
  for (let y = 2; y <= 15; y++) for (let x = 6; x <= 18; x++) {
    const dx = (x - 12) / 5.4, dy = (y - 9) / 6.4; if (dx * dx + dy * dy <= 1) put(x, y, x >= 16 ? SKD : SK);
  }
  for (let y = 1; y <= 8; y++) for (let x = 5; x <= 19; x++) {
    const dx = (x - 12) / 6.2, dy = (y - 7.5) / 6.6; if (dx * dx + dy * dy <= 1 && (y <= 5 || x <= 6 || x >= 18 || (y <= 6 && (x + y) % 3 !== 0))) put(x, y, (x + y) % 4 === 0 ? HR2 : HR);
  }
  [[6, 2], [9, 0], [13, 0], [16, 1], [18, 3]].forEach(([x, y]) => { put(x, y, HR); put(x + 1, y, HR); });
  put(10, 10, OUT); put(14, 10, OUT); put(10, 9, '#fff'); put(14, 9, '#fff');
  put(11, 13, SKD); put(12, 13, SKD); put(13, 13, SKD);
  for (let y = 16; y <= 17; y++) for (let x = 11; x <= 13; x++) put(x, y, SKD);
  const shirt = (x, y) => (b && Math.floor((y - 17) / 2) % 2 === 1) ? b : a;
  for (let y = 17; y <= 28; y++) for (let x = 7; x <= 17; x++) put(x, y, x === 17 ? shade(shirt(x, y)) : shirt(x, y));
  for (let y = 17; y <= 21; y++) { put(5, y, shirt(5, y)); put(6, y, shirt(6, y)); put(18, y, shade(shirt(18, y))); put(19, y, shade(shirt(19, y))); }
  for (let y = 22; y <= 27; y++) { put(5, y, SK); put(6, y, SK); put(18, y, SKD); put(19, y, SKD); }
  for (let y = 28; y <= 32; y++) for (let x = 7; x <= 17; x++) if (!(y >= 31 && x >= 11 && x <= 13)) put(x, y, x >= 15 ? shade(shorts) : shorts);
  for (let y = 33; y <= 35; y++) { for (let x = 8; x <= 10; x++) put(x, y, SK); for (let x = 14; x <= 16; x++) put(x, y, SKD); }
  for (let y = 36; y <= 38; y++) { for (let x = 8; x <= 10; x++) put(x, y, socks); for (let x = 14; x <= 16; x++) put(x, y, shade(socks)); }
  for (let x = 7; x <= 11; x++) { put(x, 39, '#222'); put(x, 40, '#222'); } for (let x = 13; x <= 17; x++) { put(x, 39, '#222'); put(x, 40, '#222'); }
  if (ball) for (let y = 34; y <= 40; y++) for (let x = 20; x <= 26; x++) { const dx = x - 23, dy = y - 37; if (dx * dx + dy * dy <= 10) put(x, y, (Math.abs(dx) + Math.abs(dy) <= 1 || (Math.abs(dx) === 2 && Math.abs(dy) === 2)) ? '#2b2b2b' : '#f4f4f4'); }
  return outline(g);
};
function shade(hex) { const n = parseInt(hex.slice(1), 16); const f = 0.78; return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * f).toString(16).padStart(2, '0')).join(''); }

// Bola de Ouro, 16x24
export const ballon = () => {
  const g = grid(18, 26); const G = '#f2c029', GD = '#c08a12', GL = '#ffe07a';
  for (let y = 1; y <= 12; y++) for (let x = 2; x <= 15; x++) { const dx = (x - 8.5) / 6.2, dy = (y - 6.5) / 5.8; const d = dx * dx + dy * dy; if (d <= 1) g[y][x] = (x + y) % 4 === 0 && d < 0.8 ? GD : (dx < -0.2 && dy < -0.2 ? GL : G); }
  for (let y = 13; y <= 14; y++) for (let x = 7; x <= 10; x++) g[y][x] = GD;
  for (let y = 15; y <= 24; y++) { const half = 3 + Math.floor((y - 15) / 3); for (let x = 8.5 - half; x <= 8.5 + half; x++) g[y][Math.floor(x)] = (y === 20 || y === 21) ? '#3a2a10' : (x < 8 ? GL : G); }
  return outline(g);
};
// taça da Eurocopa (prata), 16x34
export const euro = () => {
  const g = grid(18, 36); const P = '#d9dde3', PD = '#9aa1ab', PL = '#ffffff';
  for (let y = 1; y <= 34; y++) {
    let half;
    if (y <= 3) half = 7; else if (y <= 18) half = Math.round(6 - (y - 4) * 0.28); else if (y <= 25) half = 1; else if (y <= 27) half = 4; else half = 6;
    for (let x = 9 - half; x <= 8 + half; x++) g[y][x] = x === 9 - half + 1 ? PL : x >= 7 + half ? PD : P;
  }
  for (let x = 3; x <= 14; x++) g[2][x] = PD;
  return outline(g);
};
// bandeira de Portugal ondulando, 36x24
export const bandeira = (ph = 0) => {
  const W = 36, H = 24; const g = grid(W, H + 6);
  for (let x = 0; x < W; x++) {
    const off = Math.round(2 + 2 * Math.sin(x * 0.35 + ph));
    for (let y = 0; y < H; y++) {
      let c = x < 14 ? '#0f6b33' : '#d7262e';
      const dx = x - 14, dy = y - 12; const d = dx * dx + dy * dy;
      if (d <= 36) c = '#f4c430'; if (d <= 16) c = '#d7262e'; if (d <= 8 && Math.abs(dx) <= 2) c = '#ffffff';
      if (Math.sin(x * 0.35 + ph) > 0.6) c = shade(c);
      g[y + off][x] = c;
    }
  }
  return outline(g);
};
export const coracao = () => {
  const m = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
  return outline(m.map(r => [...r].map(c => c === '#' ? '#e23a3a' : null)));
};
export const aviao = () => {
  const m = ['....##....', '....##....', '...####...', '##########', '##########', '....##....', '....##....', '...####...'];
  return outline(m.map(r => [...r].map(c => c === '#' ? '#ffffff' : null)));
};
// escudo do Sporting simplificado (verde, com faixa clara)
export const sporting = () => {
  const g = grid(24, 28);
  for (let y = 1; y <= 26; y++) for (let x = 1; x <= 22; x++) {
    const inside = y <= 16 ? true : Math.abs(x - 11.5) <= (26 - y) * 1.15;
    if (!inside) continue;
    const edge = x <= 2 || x >= 21 || y <= 2 || (y > 16 && Math.abs(x - 11.5) > (26 - y) * 1.15 - 1.6);
    g[y][x] = edge ? '#f2c029' : (y >= 8 && y <= 11 ? '#ffffff' : '#127a3e');
  }
  return outline(g);
};
// fila de prédios de Lisboa (fachadas coloridas e telhados de barro) e o elétrico amarelo
export const lisboa = () => {
  const W = 72, H = 34; const g = grid(W, H);
  const cores = ['#f3d36b', '#f2a7a0', '#f4efe2', '#9cc7e0', '#f0b46a', '#e8e0c8'];
  let x = 0, i = 0;
  while (x < W) {
    const bw = 7 + (i * 5) % 4, bh = 14 + (i * 7) % 9; const c = cores[i % cores.length];
    for (let y = H - 8 - bh; y < H - 8; y++) for (let k = x; k < Math.min(W, x + bw - 1); k++) {
      const roof = y < H - 8 - bh + 2; const win = !roof && (k - x) % 3 === 1 && (y - (H - 8 - bh)) % 3 === 0;
      g[y][k] = roof ? '#b5482e' : win ? '#3a4b5e' : c;
    }
    x += bw; i++;
  }
  for (let y = H - 8; y < H; y++) for (let k = 0; k < W; k++) g[y][k] = y < H - 6 ? '#8b8b8b' : '#5c5c5c';
  for (let y = H - 14; y < H - 7; y++) for (let k = 30; k < 46; k++) g[y][k] = (y === H - 12 && k % 3 !== 0 && k > 31 && k < 45) ? '#3a4b5e' : y === H - 8 ? '#b81d1d' : '#f2c029';
  return outline(g);
};

// ---------- mapa em pixel (Madeira, Portugal, Espanha, norte da África) ----------
const EURO = [[-9.3, 43.0], [-8.0, 43.7], [-7.0, 43.55], [-5.8, 43.6], [-4.0, 43.45], [-2.0, 43.35], [-1.5, 43.4], [-1.25, 44.6], [-1.2, 46.2], [-2.2, 47.2], [-4.5, 47.9], [-4.7, 48.6], [-3.0, 48.8], [-1.6, 48.7], [-1.4, 49.7], [0.2, 49.7], [1.6, 50.9], [6, 51.5], [8, 51.5], [8, 43.5], [6, 43.1], [4.5, 43.4], [3.2, 43.3], [3.1, 42.4], [3.2, 41.9], [2.2, 41.3], [0.9, 41.0], [0.0, 39.9], [-0.3, 39.4], [0.2, 38.8], [-0.5, 38.3], [-0.8, 37.6], [-1.6, 37.3], [-2.1, 36.7], [-3.0, 36.75], [-4.4, 36.7], [-5.3, 36.1], [-5.6, 36.0], [-6.3, 36.5], [-6.4, 36.8], [-7.4, 37.2], [-8.0, 37.0], [-8.9, 37.0], [-8.8, 37.9], [-8.8, 38.5], [-9.2, 38.7], [-9.5, 38.75], [-9.3, 39.4], [-8.9, 40.2], [-8.7, 41.2], [-8.9, 41.9]];
const AFR = [[-5.9, 35.8], [-5.3, 35.9], [-4.4, 35.2], [-2.0, 35.1], [0.0, 35.8], [1.0, 36.5], [3, 36.8], [8, 37], [8, 10], [-17.5, 10], [-17.1, 14.7], [-16.5, 19.5], [-16.0, 21], [-17.0, 21.0], [-15.0, 24.5], [-14.5, 26], [-13.2, 27.6], [-11.5, 28.2], [-9.8, 29.5], [-9.6, 30.4], [-9.8, 31.5], [-8.5, 33.3], [-6.8, 34.0], [-6.2, 35.2]];
const PT = [[-7.4, 37.2], [-8.0, 37.0], [-8.9, 37.0], [-8.8, 37.9], [-8.8, 38.5], [-9.2, 38.7], [-9.5, 38.75], [-9.3, 39.4], [-8.9, 40.2], [-8.7, 41.2], [-8.9, 41.9], [-8.2, 42.1], [-6.2, 41.95], [-6.8, 41.0], [-6.9, 40.2], [-7.0, 39.6], [-7.3, 39.4], [-7.0, 38.9], [-7.3, 38.2], [-7.5, 37.2]];
const ILHAS = [[-16.95, 32.75, 0.32, 0.09], [-16.33, 33.07, 0.08, 0.05], [-16.6, 28.3, 0.25, 0.15], [-15.6, 27.95, 0.2, 0.18], [-13.7, 29.0, 0.2, 0.15], [-14.0, 28.4, 0.35, 0.15], [-17.85, 28.65, 0.1, 0.15], [-17.2, 28.1, 0.1, 0.08], [-18.0, 27.75, 0.12, 0.08]];
export const MW = 135, MH = 240, MS = 8;
export const proj = (v, lon, lat) => { const s = MW / v.span; return [(lon - v.lon) * s + MW / 2, (v.lat - lat) * s * 1.25 + MH / 2]; };
export const Mapa = ({ v, pt = 0, rota = 0, t = 0 }) => {
  const ref = useRef();
  useLayoutEffect(() => {
    const c = ref.current.getContext('2d');
    c.fillStyle = '#1d4f86'; c.fillRect(0, 0, MW, MH);
    c.fillStyle = '#2a63a0';
    for (let y = 0; y < MH; y += 3) for (let x = 0; x < MW; x++) if ((x + Math.floor(y * 1.7) + Math.floor(t * 4)) % 9 === 0) c.fillRect(x, y, 2, 1);
    const poly = (P, fill, stroke) => { c.beginPath(); P.forEach(([lo, la], i) => { const [x, y] = proj(v, lo, la); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); } };
    poly(EURO, '#cdbd8c', '#5b4a2e'); poly(AFR, '#d8c48e', '#5b4a2e');
    const r = Math.round(205 + (215 - 205) * pt), gg = Math.round(189 + (38 - 189) * pt), b = Math.round(140 + (46 - 140) * pt);
    poly(PT, `rgb(${r},${gg},${b})`, '#5b4a2e');
    ILHAS.forEach(([lo, la, rw, rh], i) => {
      const [x, y] = proj(v, lo, la); const s = MW / v.span;
      const w = Math.max(2, Math.round(rw * 2 * s)), h = Math.max(2, Math.round(rh * 2 * s * 1.25));
      c.fillStyle = i < 2 ? (pt > 0 ? `rgb(${r},${gg},${b})` : '#cdbd8c') : '#d8c48e'; c.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    });
    if (rota > 0) {
      const [x0, y0] = proj(v, -16.91, 32.65), [x1, y1] = proj(v, -9.14, 38.72);
      const n = 40; c.fillStyle = '#ffcc1f';
      for (let i = 0; i <= n * rota; i++) { if (i % 3 === 2) continue; const u = i / n; const mx = (x0 + x1) / 2 - 10, my = (y0 + y1) / 2 - 6;
        const x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
    }
  });
  return <canvas ref={ref} width={MW} height={MH} style={{ position: 'absolute', left: 0, top: 0, width: MW * MS, height: MH * MS, imageRendering: 'pixelated' }} />;
};
// ponto da rota no instante u (para o avião)
export const rotaPt = (v, u) => {
  const [x0, y0] = proj(v, -16.91, 32.65), [x1, y1] = proj(v, -9.14, 38.72); const mx = (x0 + x1) / 2 - 10, my = (y0 + y1) / 2 - 6;
  return [((1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1) * MS, ((1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1) * MS];
};
