import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS, DUR, INK, FONT, cl01, hash, wt, SceneCtx, Full, Port, lerp } from './lib';

// ---------- profundidade do submarino ao longo do áudio (metros), presa às palavras ----------
// Zonas reais: sol 0–200 m, crepúsculo 200–1.000, meia-noite 1.000–4.000, abissal 4.000–6.000, fossas 6.000 a ≈11.000 m.
const KEYS = [
  [0, 0], [wt('descida', 'Quanto'), 0], [wt('descida', 'chegar'), 200], [wt('descida', 'escuridão'), 1000],
  [wt('pressao', 'pressão'), 1060], [wt('pressao', 'suportá'), 2000], [wt('impressionante', 'E'), 2300],
  [wt('milhares', 'milhares'), 2300], [wt('milhares', 'profundidade'), 4000], [wt('milhares', 'condições'), 6000],
  [wt('fossa', 'regiões'), 6000], [wt('fossa', 'conhecemos'), 11000], [wt('subida', 'E'), 11000], [wt('subida', 'achou') + 0.4, 0], [DUR + 1, 0],
];
const smooth = u => u * u * (3 - 2 * u);
export const depthAt = T => {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [a, da] = KEYS[i], [b, db] = KEYS[i + 1];
    if (T <= b) return da + (db - da) * smooth(cl01((T - a) / Math.max(1e-6, b - a)));
  }
  return 0;
};
const NF = Math.ceil(DUR * FPS) + 3;
export const DEPTH = new Float32Array(NF), VEL = new Float32Array(NF), SCROLL = new Float32Array(NF);
for (let f = 0; f < NF; f++) DEPTH[f] = depthAt(f / FPS);
for (let f = 1; f < NF; f++) {
  const v = (DEPTH[f] - DEPTH[f - 1]) * FPS;            // m/s
  VEL[f] = Math.max(-1500, Math.min(1500, 0.45 * v));   // px/s de partículas
  SCROLL[f] = SCROLL[f - 1] + (40 + VEL[f]) / FPS;
}
const fi = T => Math.max(0, Math.min(NF - 1, Math.round(T * FPS)));
export const dep = T => DEPTH[fi(T)];
export const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const useAbs = () => useCurrentFrame() / FPS + React.useContext(SceneCtx);

// ---------- cor da água pela profundidade ----------
const WC = [[0, '#63d4f2', '#1d93cc'], [150, '#2aa3d8', '#0f5f99'], [400, '#136aa6', '#082f5a'], [1000, '#0a2448', '#030d1f'],
  [4000, '#051026', '#01040b'], [11000, '#030915', '#000000']];
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mixc = (a, b, u) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
export const waterCols = d => {
  for (let i = 0; i < WC.length - 1; i++) {
    if (d <= WC[i + 1][0]) { const u = smooth(cl01((Math.log(d + 50) - Math.log(WC[i][0] + 50)) / (Math.log(WC[i + 1][0] + 50) - Math.log(WC[i][0] + 50)))); return [mixc(WC[i][1], WC[i + 1][1], u), mixc(WC[i][2], WC[i + 1][2], u)]; }
  }
  return [WC[WC.length - 1][1], WC[WC.length - 1][2]];
};
export const sunK = d => Math.pow(cl01(1 - d / 900), 1.3);

// ---------- definições globais (filtros e gradientes usados por todas as cenas) ----------
const F = ({ id, s, glow }) => (
  <filter id={id} x="-80%" y="-80%" width="260%" height="260%">
    <feGaussianBlur stdDeviation={s} result="b" />
    {glow ? <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge> : null}
  </filter>);
export const Defs = () => (
  <svg width={0} height={0} style={{ position: 'absolute' }}>
    <defs>
      <F id="glow" s={12} glow /><F id="glowS" s={5} glow /><F id="glowL" s={26} glow />
      <F id="b2" s={2} /><F id="b4" s={4} /><F id="b8" s={8} /><F id="b16" s={16} /><F id="b30" s={30} /><F id="b60" s={60} />
      <filter id="glowU" filterUnits="userSpaceOnUse" x="-300" y="-600" width="1700" height="3200"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id="wobble" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="26" /></filter>
      <linearGradient id="metalG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4f7fa" /><stop offset=".45" stopColor="#9aa8b6" /><stop offset=".55" stopColor="#c9d3dc" /><stop offset="1" stopColor="#5d6b78" /></linearGradient>
      <linearGradient id="subG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe066" /><stop offset=".6" stopColor="#ffc21a" /><stop offset="1" stopColor="#e08a00" /></linearGradient>
      <linearGradient id="hullG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5b6876" /><stop offset=".35" stopColor="#c3ccd6" /><stop offset=".6" stopColor="#8e9aa7" /><stop offset="1" stopColor="#3c4652" /></linearGradient>
      <linearGradient id="rayG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id="coneG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fffbe0" stopOpacity=".75" /><stop offset="1" stopColor="#bfe9ff" stopOpacity="0" /></linearGradient>
      <linearGradient id="coneD" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#fffbe0" stopOpacity=".8" /><stop offset="1" stopColor="#bfe9ff" stopOpacity="0" /></linearGradient>
      <radialGradient id="lureG"><stop offset="0" stopColor="#f2ffff" /><stop offset=".2" stopColor="#7ff6ff" stopOpacity=".85" /><stop offset="1" stopColor="#00b3ff" stopOpacity="0" /></radialGradient>
      <radialGradient id="gC"><stop offset="0" stopColor="#d8ffff" /><stop offset=".3" stopColor="#3ff0ff" stopOpacity=".7" /><stop offset="1" stopColor="#00a0ff" stopOpacity="0" /></radialGradient>
      <radialGradient id="gM"><stop offset="0" stopColor="#ffe0ff" /><stop offset=".3" stopColor="#ff4fd8" stopOpacity=".7" /><stop offset="1" stopColor="#a000ff" stopOpacity="0" /></radialGradient>
      <radialGradient id="gY"><stop offset="0" stopColor="#fffbe0" /><stop offset=".35" stopColor="#ffd23f" stopOpacity=".7" /><stop offset="1" stopColor="#ff8a00" stopOpacity="0" /></radialGradient>
      <radialGradient id="gG"><stop offset="0" stopColor="#e6ffe9" /><stop offset=".3" stopColor="#4dff9a" stopOpacity=".7" /><stop offset="1" stopColor="#00c060" stopOpacity="0" /></radialGradient>
      <radialGradient id="gW"><stop offset="0" stopColor="#fff" /><stop offset=".4" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <radialGradient id="gR"><stop offset="0" stopColor="#ffe3e3" /><stop offset=".3" stopColor="#ff3b3b" stopOpacity=".75" /><stop offset="1" stopColor="#ff0000" stopOpacity="0" /></radialGradient>
      <radialGradient id="jellyG" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#ffe8ff" stopOpacity=".95" /><stop offset=".45" stopColor="#ff6fe0" stopOpacity=".55" /><stop offset="1" stopColor="#6a3cff" stopOpacity=".15" /></radialGradient>
      <radialGradient id="jellyB" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#e8ffff" stopOpacity=".95" /><stop offset=".45" stopColor="#4fe6ff" stopOpacity=".5" /><stop offset="1" stopColor="#2a5cff" stopOpacity=".12" /></radialGradient>
      <radialGradient id="eyeG" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff6c8" /><stop offset=".35" stopColor="#ffb400" /><stop offset=".8" stopColor="#c04a00" /><stop offset="1" stopColor="#3a1000" /></radialGradient>
      <radialGradient id="vig"><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".8" /></radialGradient>
      <radialGradient id="abyssG" cx=".5" cy="1" r=".9"><stop offset="0" stopColor="#000" /><stop offset=".6" stopColor="#01040a" stopOpacity=".9" /><stop offset="1" stopColor="#01040a" stopOpacity="0" /></radialGradient>
      <linearGradient id="sandG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3dfa6" /><stop offset="1" stopColor="#c9a868" /></linearGradient>
      <linearGradient id="holoG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3ff0ff" stopOpacity=".35" /><stop offset="1" stopColor="#3ff0ff" stopOpacity=".05" /></linearGradient>
    </defs>
  </svg>);

// ---------- água, raios de sol, cáusticas e neve marinha ----------
export const GodRays = ({ k, T, n = 8 }) => k <= 0.01 ? null : (
  <Full style={{ mixBlendMode: 'screen' }}>
    <g filter="url(#b16)" opacity={k}>
      {[...Array(n)].map((_, i) => {
        const cx = 60 + i * (980 / (n - 1)) + Math.sin(T * 0.6 + i * 1.7) * 50; const w = 40 + hash(i, 3) * 100;
        const len = 1200 + hash(i, 4) * 800; const sk = -220 + i * 60 + Math.sin(T * 0.4 + i) * 40;
        return <polygon key={i} points={`${cx - w / 2},-80 ${cx + w / 2},-80 ${cx + sk + w * 1.7},${len} ${cx + sk - w * 1.7},${len}`} fill="url(#rayG)" opacity={0.3 + 0.35 * Math.sin(T * 1.2 + i * 2.1) ** 2} />;
      })}
    </g>
  </Full>);
export const Caustics = ({ k, T, y0 = 0, h = 700, color = '#c8f8ff' }) => k <= 0.02 ? null : (
  <Full style={{ mixBlendMode: 'screen', opacity: k * 0.55 }}>
    <g filter="url(#b2)" stroke={color} strokeWidth={5} fill="none">
      {[...Array(10)].map((_, i) => {
        let d = '';
        for (let x = -40; x <= 1120; x += 30) { const y = y0 + i * (h / 10) + 26 * Math.sin(x * 0.013 + T * 1.5 + i * 1.3) + 16 * Math.sin(x * 0.033 - T * 2.2 + i); d += (x === -40 ? 'M' : 'L') + x + ' ' + y.toFixed(1); }
        return <path key={i} d={d} opacity={1 - i / 11} />;
      })}
      {[...Array(10)].map((_, i) => {
        let d = '';
        for (let y = y0 - 40; y <= y0 + h; y += 30) { const x = i * 120 + 30 * Math.sin(y * 0.016 + T * 1.3 + i * 0.7) + 14 * Math.sin(y * 0.04 + T * 2 + i); d += (y === y0 - 40 ? 'M' : 'L') + x.toFixed(1) + ' ' + y; }
        return <path key={'v' + i} d={d} opacity={0.6} />;
      })}
    </g>
  </Full>);
const SL = [{ n: 70, r: [1.4, 3], par: 0.35, op: 0.35 }, { n: 42, r: [3, 5.5], par: 0.75, op: 0.55 }, { n: 12, r: [8, 16], par: 1.7, op: 0.45, blur: 'url(#b4)' }];
export const Snow = ({ layer = 1, k = 1, color = '#e8f6ff', mask, freeze }) => {
  const T0 = useAbs(); const T = freeze != null ? freeze : T0; const f = fi(T); const sc = SCROLL[f]; const v = freeze != null ? 0 : VEL[f]; const L = SL[layer];
  if (k <= 0.01) return null;
  return (
    <Full style={{ opacity: k }}>
      <g filter={L.blur} mask={mask}>
        {[...Array(L.n)].map((_, i) => {
          const x = hash(i, layer + 11) * 1080 + Math.sin(T * 0.5 + i) * 18;
          const y = (((hash(i, layer + 21) * 2100 - sc * L.par) % 2100) + 2100) % 2100 - 90;
          const r = L.r[0] + hash(i, layer + 31) * (L.r[1] - L.r[0]); const st = Math.min(500, Math.abs(v) * L.par * 0.07);
          return st > r * 1.5
            ? <line key={i} x1={x} y1={y} x2={x} y2={y + Math.sign(v) * st} stroke={color} strokeWidth={r * 1.3} strokeLinecap="round" opacity={L.op * 0.8} />
            : <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={L.op * (0.55 + 0.45 * Math.sin(T * 2 + i * 1.7))} />;
        })}
      </g>
    </Full>);
};
// fundo submarino completo: cor pela profundidade, raios, cáusticas e duas camadas de neve
export const Ocean = ({ d, rays, caus, snow = 1, dark = 0, top, bottom }) => {
  const T = useAbs(); const dd = d != null ? d : dep(T); const [c1, c2] = waterCols(dd); const sk = sunK(dd);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top || c1}, ${bottom || c2})` }}>
      <GodRays k={rays != null ? rays : sk} T={T} />
      <Caustics k={caus != null ? caus : sk * 0.8} T={T} />
      <Snow layer={0} k={snow} /><Snow layer={1} k={snow} />
      {dark > 0 && <AbsoluteFill style={{ background: '#000', opacity: dark }} />}
    </AbsoluteFill>);
};
export const Vignette = ({ k = 1 }) => <Full style={{ opacity: k }}><rect width={1080} height={1920} fill="url(#vig)" /></Full>;
export const Bubbles = ({ x, y, n = 14, spread = 70, rise = 500, rate = 0.8, size = 1, t0 = -99, t1 = 1e9, seed = 1 }) => {
  const T = useCurrentFrame() / FPS;
  return <Full>{[...Array(n)].map((_, i) => {
    const age = T - t0 - hash(i, seed + 5) / rate; if (age < 0) return null;
    const p = (age * rate) % 1; const born = T - p / rate; if (born > t1) return null;
    const r = (5 + hash(i, seed + 6) * 13) * size * (0.6 + p * 0.7);
    const bx = x + (hash(i, seed + 7) - 0.5) * spread + Math.sin(T * 5 + i) * 10 * p; const by = y - p * rise;
    return <g key={i} opacity={(1 - p) * 0.9}><circle cx={bx} cy={by} r={r} fill="rgba(210,245,255,0.18)" stroke="#e8fbff" strokeWidth={2.5} /><circle cx={bx - r * 0.35} cy={by - r * 0.35} r={r * 0.25} fill="#fff" /></g>;
  })}</Full>;
};
// batimento: 1 no pico, 0 entre batidas
export const beat = (t, bpm = 80) => { const p = (t * bpm / 60) % 1; return Math.exp(-p * 9) + 0.6 * Math.exp(-Math.abs(p - 0.28) * 14) * (p > 0.2 ? 1 : 0); };

// ---------- criaturas (SVG em coordenadas locais; posicione com <g transform>) ----------
const Teeth = ({ pts, h = 22, up, fill = '#f4f0e6' }) => <g>{pts.map(([x, y], i) => <polygon key={i} points={`${x - 6},${y} ${x + 6},${y} ${x},${y + (up ? -h : h) * (0.7 + 0.5 * hash(i, 9))}`} fill={fill} stroke="#0b1118" strokeWidth={2} />)}</g>;
export const Angler = ({ lure = 1, T = 0, mouth = 0.5, lit = 0.35, sil }) => {
  const sw = Math.sin(T * 2.2) * 8; const body = sil ? '#000' : '#26323f';
  const lx = 235 + sw, ly = -175 + Math.cos(T * 2.2) * 5;
  return (
    <g>
      {lure > 0.01 && <circle cx={lx} cy={ly} r={160} fill="url(#lureG)" opacity={lure * 0.55} />}
      <path d="M-180 -10 L-290 -95 L-262 -5 L-292 85 Z" fill={body} stroke="#05090e" strokeWidth={5} />
      <path d={`M-200 0 Q-160 -125 10 -118 Q160 -110 200 ${-28 - mouth * 20} L110 6 L200 ${36 + mouth * 34} Q150 120 10 120 Q-150 112 -200 0 Z`} fill={body} stroke="#05090e" strokeWidth={6} />
      {!sil && <path d="M-150 -40 Q-40 -105 120 -80" stroke={`rgba(130,240,255,${lit})`} strokeWidth={10} fill="none" strokeLinecap="round" filter="url(#b4)" />}
      <path d={`M110 6 L200 ${-28 - mouth * 20} L196 ${36 + mouth * 34} Z`} fill="#05080c" />
      <Teeth pts={[[128, -6], [148, -13], [168, -20], [188, -27]].map(([x, y]) => [x, y - mouth * 14 * (x - 110) / 90])} h={26} />
      <Teeth pts={[[130, 16], [150, 24], [170, 32], [190, 40]].map(([x, y]) => [x, y + mouth * 26 * (x - 110) / 90])} h={24} up />
      <path d="M-40 60 Q-10 120 40 90" fill={body} stroke="#05090e" strokeWidth={4} />
      <circle cx={70} cy={-52} r={17} fill={sil ? '#000' : '#dfe8ee'} stroke="#05090e" strokeWidth={3} /><circle cx={74} cy={-52} r={7} fill="#05080c" />
      <path d={`M40 -112 Q30 -200 ${lx - 60} ${ly - 30} Q${lx - 20} ${ly - 30} ${lx} ${ly}`} stroke={sil ? '#000' : '#3a4856'} strokeWidth={8} fill="none" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={16} fill={lure > 0.05 ? '#d9ffff' : '#2b3946'} filter={lure > 0.05 ? 'url(#glowS)' : undefined} opacity={0.4 + 0.6 * Math.max(lure, 0.3)} />
    </g>);
};
export const Viper = ({ T = 0, open = 1, sil, glow = 1 }) => {
  const body = sil ? '#000' : '#1d2b3a'; const wig = Math.sin(T * 6) * 10;
  return (
    <g>
      <path d={`M-330 ${wig} L-420 ${-60 + wig} L-400 ${wig} L-420 ${60 + wig} Z`} fill={body} stroke="#04080c" strokeWidth={5} />
      <path d={`M-340 ${wig} Q-220 -48 -20 -56 Q130 -62 200 -30 L210 8 Q130 52 -20 48 Q-220 46 -340 ${wig} Z`} fill={body} stroke="#04080c" strokeWidth={6} />
      {!sil && [...Array(13)].map((_, i) => <circle key={i} cx={-290 + i * 34} cy={30 - Math.abs(i - 7) * 0.8} r={6} fill="#7ff6ff" opacity={glow * (0.5 + 0.5 * Math.sin(T * 5 + i))} filter="url(#glowS)" />)}
      <path d="M-40 -56 Q-60 -150 10 -170" stroke={sil ? '#000' : '#2c3c4c'} strokeWidth={6} fill="none" />
      <circle cx={10} cy={-170} r={9} fill="#9ffaff" opacity={sil ? 0 : glow} filter="url(#glowS)" />
      <g transform={`rotate(${open * 28} 120 6)`}>
        <path d="M110 6 L250 18 L240 40 Q170 44 110 30 Z" fill={body} stroke="#04080c" strokeWidth={5} />
        <Teeth pts={[[160, 22], [200, 24], [236, 24]]} h={70} up fill="#fffaf0" />
      </g>
      <Teeth pts={[[150, -24], [180, -22], [206, -16]]} h={52} fill="#fffaf0" />
      <circle cx={150} cy={-28} r={20} fill={sil ? '#000' : '#cfe3ee'} stroke="#04080c" strokeWidth={3} /><circle cx={155} cy={-28} r={10} fill="#05080c" />
    </g>);
};
export const GlassSquid = ({ T = 0, xray = 0 }) => {
  const sway = Math.sin(T * 1.6) * 4;
  return (
    <g transform={`rotate(${sway})`}>
      <path d="M0 -320 Q120 -230 110 -20 Q100 120 0 150 Q-100 120 -110 -20 Q-120 -230 0 -320 Z" fill="rgba(220,245,255,0.10)" stroke={`rgba(220,250,255,${0.55 + xray * 0.45})`} strokeWidth={5 + xray * 4} filter={xray > 0.05 ? 'url(#glowS)' : undefined} />
      <path d="M-70 -200 Q-40 -280 0 -300" stroke="rgba(255,255,255,.55)" strokeWidth={10} fill="none" strokeLinecap="round" filter="url(#b4)" />
      <ellipse cx={0} cy={-60} rx={26} ry={95} fill="rgba(255,150,90,0.55)" stroke="rgba(255,190,140,.8)" strokeWidth={3} />
      <ellipse cx={0} cy={-170} rx={10} ry={55} fill="rgba(255,220,160,0.35)" />
      {[[-46, 140], [46, 140]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={26} fill="rgba(30,40,70,.85)" stroke="#bfefff" strokeWidth={3} /><circle cx={x + 6} cy={y - 6} r={7} fill="#fff" /><circle cx={x} cy={y + 30} r={7} fill="#7ff6ff" filter="url(#glowS)" /></g>)}
      {[...Array(8)].map((_, i) => { const a = (i - 3.5) * 0.18; const L = 150 + (i % 2) * 40; return <path key={i} d={`M${(i - 3.5) * 14} 160 Q${(i - 3.5) * 22 + Math.sin(T * 3 + i) * 20} ${160 + L * 0.5} ${(i - 3.5) * 30 + Math.sin(T * 2 + i) * 30} ${160 + L}`} stroke={`rgba(220,250,255,${0.5 + xray * 0.4})`} strokeWidth={6 - Math.abs(a) * 4} fill="none" strokeLinecap="round" />; })}
    </g>);
};
export const Jelly = ({ T = 0, r = 160, glow = 1, pink, sil }) => {
  const p = 1 + Math.sin(T * 3) * 0.06; const w = r * p, h = r * 0.85 / p;
  const edge = [...Array(13)].map((_, i) => { const x = -w + (2 * w * i) / 12; return `${x.toFixed(1)},${(h * 0.12 + (i % 2) * h * 0.08).toFixed(1)}`; }).join(' L');
  return (
    <g>
      {glow > 0.02 && <circle cx={0} cy={-h * 0.2} r={r * 2.1} fill={pink ? 'url(#gM)' : 'url(#gC)'} opacity={0.45 * glow} />}
      {[...Array(9)].map((_, i) => { const x = -w * 0.8 + i * (w * 1.6 / 8); return <path key={i} d={`M${x} ${h * 0.1} Q${x + Math.sin(T * 2 + i) * 30} ${h + r * 0.6} ${x + Math.sin(T * 1.5 + i) * 50} ${h + r * 2.1}`} stroke={sil ? '#000' : pink ? '#ff9fe8' : '#9ff6ff'} strokeOpacity={sil ? 1 : 0.35 + 0.5 * glow} strokeWidth={4} fill="none" />; })}
      {[0, 1, 2].map(i => <path key={'o' + i} d={`M${(i - 1) * r * 0.25} ${h * 0.1} Q${(i - 1) * r * 0.5 + Math.sin(T * 2.4 + i) * 25} ${h + r * 0.4} ${(i - 1) * r * 0.2} ${h + r * 1.2}`} stroke={sil ? '#000' : pink ? '#ffd0f4' : '#d8ffff'} strokeOpacity={0.6} strokeWidth={14} strokeLinecap="round" fill="none" filter={sil ? undefined : 'url(#b2)'} />)}
      <path d={`M${-w} ${h * 0.12} Q${-w} ${-h} 0 ${-h} Q${w} ${-h} ${w} ${h * 0.12} L${edge} Z`} fill={sil ? '#000' : pink ? 'url(#jellyG)' : 'url(#jellyB)'} stroke={sil ? '#000' : pink ? '#ffc4f2' : '#c8fbff'} strokeWidth={4} />
      {!sil && <path d={`M${-w * 0.6} ${-h * 0.35} Q${-w * 0.4} ${-h * 0.85} 0 ${-h * 0.88}`} stroke="#fff" strokeOpacity={0.6} strokeWidth={8} fill="none" strokeLinecap="round" />}
      {!sil && [0, 1, 2, 3].map(i => <ellipse key={'g' + i} cx={(i - 1.5) * w * 0.32} cy={-h * 0.25} rx={w * 0.1} ry={h * 0.22} fill="none" stroke="#fff" strokeOpacity={0.35 * glow} strokeWidth={4} />)}
    </g>);
};
export const Lantern = ({ T = 0, s = 1, glow = 1, c = '#7ff6ff' }) => (
  <g transform={`scale(${s})`}>
    <path d={`M-60 0 Q-20 -26 40 -14 L60 0 L40 14 Q-20 26 -60 0 Z M-56 0 L-84 ${-18 + Math.sin(T * 9) * 6} L-84 ${18 + Math.sin(T * 9) * 6} Z`} fill="#2a3a4c" stroke="#081018" strokeWidth={3} />
    <circle cx={36} cy={-4} r={6} fill="#dff" />
    {[...Array(5)].map((_, i) => <circle key={i} cx={-36 + i * 15} cy={10} r={4} fill={c} opacity={glow} filter="url(#glowS)" />)}
  </g>);
export const Fish = ({ T = 0, c = '#ff8a3d', s = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d={`M-50 0 Q-10 -30 40 -10 L56 0 L40 10 Q-10 30 -50 0 Z M-46 0 L-76 ${-20 + Math.sin(T * 10) * 6} L-76 ${20 + Math.sin(T * 10) * 6} Z`} fill={c} stroke={INK} strokeWidth={4} />
    <circle cx={30} cy={-4} r={5} fill="#fff" /><circle cx={31} cy={-4} r={2.4} fill={INK} />
  </g>);
export const Eye = ({ open = 1, T = 0, r = 170, look = 0 }) => (
  <g>
    <ellipse cx={0} cy={0} rx={r * 1.5} ry={r * 1.05} fill="#1a0c06" opacity={0.85} filter="url(#b8)" />
    <clipPath id={`eye${r}`}><ellipse cx={0} cy={0} rx={r * 1.25} ry={r * 0.82 * Math.max(0.02, open)} /></clipPath>
    <g clipPath={`url(#eye${r})`}>
      <ellipse cx={0} cy={0} rx={r * 1.3} ry={r} fill="#f3e9c8" />
      <circle cx={look * r * 0.3} cy={0} r={r * 0.72} fill="url(#eyeG)" />
      <ellipse cx={look * r * 0.3} cy={0} rx={r * 0.13} ry={r * 0.6} fill="#0a0300" />
      <ellipse cx={look * r * 0.3 - r * 0.25} cy={-r * 0.3} rx={r * 0.16} ry={r * 0.1} fill="#fff" opacity={0.85} />
    </g>
    <ellipse cx={0} cy={0} rx={r * 1.25} ry={r * 0.82 * Math.max(0.02, open)} fill="none" stroke="#2a1206" strokeWidth={10} />
    <circle cx={0} cy={0} r={r * 1.6} fill="url(#gY)" opacity={0.25 * open} />
  </g>);
export const GlowEyes = ({ T = 0, on = 1, blink = 0, s = 1, c = '#c9ff4d' }) => (
  <g transform={`scale(${s})`} opacity={on}>
    {[-26, 26].map((x, i) => <g key={i}><circle cx={x} cy={0} r={34} fill={`url(#gG)`} opacity={0.6} /><ellipse cx={x} cy={0} rx={15} ry={15 * (1 - blink)} fill={c} filter="url(#glowS)" /><ellipse cx={x} cy={0} rx={4} ry={12 * (1 - blink)} fill="#000" /></g>)}
  </g>);
export const Siphon = ({ T = 0, k = 1, n = 18, len = 900 }) => (
  <g>{[...Array(n)].map((_, i) => {
    const u = i / (n - 1); const x = u * len; const y = Math.sin(u * 7 + T * 1.5) * 50; const on = cl01(k * n - i);
    return <g key={i}><circle cx={x} cy={y} r={34} fill="url(#gM)" opacity={on * 0.7} /><ellipse cx={x} cy={y} rx={17} ry={13} fill={on > 0.5 ? '#ffd6fb' : '#3a2f48'} stroke="#ff9fe8" strokeOpacity={0.6} strokeWidth={3} /></g>;
  })}</g>);
export const ROV = ({ T = 0, arm = 0, lights = 1 }) => (
  <g>
    {lights > 0 && <g style={{ mixBlendMode: 'screen' }} opacity={lights}><polygon points="190,40 900,-160 900,420" fill="url(#coneG)" transform="scale(-1,1)" filter="url(#b16)" /></g>}
    <rect x={-200} y={-150} width={400} height={90} rx={22} fill="#ffc21a" stroke={INK} strokeWidth={7} />
    <rect x={-190} y={-60} width={380} height={170} rx={14} fill="none" stroke="#c9d3dc" strokeWidth={14} />
    <rect x={-190} y={-60} width={380} height={170} rx={14} fill="rgba(20,30,40,.7)" stroke={INK} strokeWidth={5} />
    {[-150, 150].map((x, i) => <g key={i}><rect x={x - 30} y={-40} width={60} height={70} rx={10} fill="#3c4652" stroke={INK} strokeWidth={5} />{[0, 1, 2].map(b => <line key={b} x1={x} y1={-5} x2={x + Math.cos(T * 25 + b * 2.1) * 26} y2={-5 + Math.sin(T * 25 + b * 2.1) * 26} stroke="#9aa8b6" strokeWidth={6} />)}</g>)}
    <circle cx={0} cy={20} r={38} fill="#0b1520" stroke="#c9d3dc" strokeWidth={8} /><circle cx={0} cy={20} r={16} fill="#3ff0ff" filter="url(#glowS)" />
    {[-90, 90].map((x, i) => <g key={'l' + i}><circle cx={x + (i ? 110 : -110)} cy={70} r={22} fill={lights ? '#fffbe0' : '#555'} stroke={INK} strokeWidth={4} filter={lights ? 'url(#glowS)' : undefined} /></g>)}
    <g transform={`translate(-120 110) rotate(${20 + arm * 40})`}>
      <rect x={-12} y={0} width={24} height={110} rx={10} fill="#9aa8b6" stroke={INK} strokeWidth={5} />
      <g transform={`translate(0 110) rotate(${-50 - arm * 30})`}>
        <rect x={-10} y={0} width={20} height={90} rx={8} fill="#9aa8b6" stroke={INK} strokeWidth={5} />
        <path d={`M-14 90 L${-24 - arm * 10} 125 M14 90 L${24 + arm * 10} 125`} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      </g>
    </g>
    <circle cx={140} cy={-160} r={9} fill="#ff4d4d" opacity={0.5 + 0.5 * Math.sin(T * 8)} />
  </g>);

// Minissubmarino visto de frente, com o Sr. SabeTudo na escotilha (arte original, só recortada pelo vidro)
export const SubExt = ({ x, y, s = 1, rot = 0, lights = 0, react, wave = 0, talk = true, portLight = 1, T = 0, warm = 1 }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, transform: `rotate(${rot}deg) scale(${s})` }}>
    <svg style={{ position: 'absolute', left: -1500, top: -900, overflow: 'visible' }} width={3000} height={2600} viewBox="-1500 -900 3000 2600">
      {lights > 0.01 && <g style={{ mixBlendMode: 'screen' }} opacity={lights} filter="url(#b16)">
        <polygon points="262,110 1300,700 500,1500" fill="url(#coneD)" />
        <polygon points="262,110 1300,700 500,1500" fill="url(#coneD)" transform="scale(-1,1)" />
      </g>}
      <rect x={-34} y={-330} width={14} height={110} fill="#5d6b78" stroke={INK} strokeWidth={5} />
      <circle cx={-27} cy={-338} r={11} fill="#ff4d4d" opacity={0.5 + 0.5 * Math.sin(T * 6)} />
      <rect x={-110} y={-260} width={220} height={100} rx={34} fill="url(#subG)" stroke={INK} strokeWidth={8} />
      {[-1, 1].map(sd => <g key={sd}>
        <rect x={sd > 0 ? 300 : -370} y={-50} width={70} height={110} rx={20} fill="#9aa8b6" stroke={INK} strokeWidth={7} />
        {[0, 1, 2].map(b => <line key={b} x1={sd * 335} y1={5} x2={sd * 335 + Math.cos(T * 30 + b * 2.1) * 30} y2={5 + Math.sin(T * 30 + b * 2.1) * 40} stroke={INK} strokeWidth={7} strokeLinecap="round" />)}
      </g>)}
      <ellipse cx={0} cy={0} rx={320} ry={200} fill="url(#subG)" stroke={INK} strokeWidth={9} />
      <path d="M-300 70 Q0 150 300 70" stroke="#e05a00" strokeWidth={22} fill="none" />
      <ellipse cx={-150} cy={-120} rx={90} ry={30} fill="#fff" opacity={0.35} transform="rotate(-18 -150 -120)" />
      {[-1, 1].map(sd => <g key={'l' + sd}>
        <rect x={sd > 0 ? 220 : -300} y={92} width={80} height={44} rx={18} fill="#5d6b78" stroke={INK} strokeWidth={6} />
        <circle cx={sd * 262} cy={114} r={22} fill={lights > 0.3 ? '#fffbe0' : '#9fb3c4'} stroke={INK} strokeWidth={5} filter={lights > 0.3 ? 'url(#glowS)' : undefined} />
      </g>)}
      <path d="M-200 190 L-230 245 L230 245 L200 190" stroke={INK} strokeWidth={9} fill="none" strokeLinejoin="round" />
      <rect x={-250} y={238} width={500} height={18} rx={9} fill="#5d6b78" stroke={INK} strokeWidth={5} />
    </svg>
    <Port cx={0} cy={-20} r={118} react={react} talk={talk} wave={wave} light={portLight} warm={warm} />
  </div>);

// ---------- medidor de coragem (😱 ... 😎) ----------
export const Courage = ({ x = 540, y = 220, w = 760, val = 0.5, s = 1, glow = 0 }) => {
  const nx = -w / 2 + 70 + cl01(val) * (w - 140);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, transform: `scale(${s})` }}>
      <div style={{ position: 'absolute', left: -w / 2, top: -95, width: w, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#fff', WebkitTextStroke: `10px ${INK}`, paintOrder: 'stroke fill', letterSpacing: 2 }}>MEDIDOR DE CORAGEM</div>
      <svg style={{ position: 'absolute', left: -w / 2 - 20, top: -60, overflow: 'visible' }} width={w + 40} height={140}>
        <defs><linearGradient id="couG" x1="0" x2="1"><stop offset="0" stopColor="#ff4d4d" /><stop offset=".5" stopColor="#ffd23f" /><stop offset="1" stopColor="#4dff9a" /></linearGradient></defs>
        <rect x={20} y={30} width={w} height={64} rx={32} fill="url(#couG)" stroke={INK} strokeWidth={7} />
        {glow > 0 && <rect x={20} y={30} width={w} height={64} rx={32} fill="none" stroke="#fff" strokeWidth={6} opacity={glow} filter="url(#glowS)" />}
        <g transform={`translate(${w / 2 + 20 + nx} 62)`}>
          <polygon points="-22,-52 22,-52 0,-6" fill="#fff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <circle cx={0} cy={0} r={18} fill="#fff" stroke={INK} strokeWidth={6} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: -w / 2 - 70, top: -48, fontSize: 92 }}>😱</div>
      <div style={{ position: 'absolute', left: w / 2 - 22, top: -48, fontSize: 92 }}>😎</div>
    </div>);
};

// ---------- profundímetro e manômetro (presentes do mergulho até o fim) ----------
const ZB = [0, 200, 1000, 4000, 6000, 11000]; const ZU = [0, 0.12, 0.3, 0.6, 0.75, 1];
const ZN = [['ZONA DO SOL', '#ffd23f'], ['ZONA DO CREPÚSCULO', '#3fa9f5'], ['ZONA DA MEIA-NOITE', '#6a6cf0'], ['ZONA ABISSAL', '#a65cf0'], ['FOSSAS', '#ff4f9a']];
export const zoneOf = d => { for (let i = 0; i < 5; i++) if (d < ZB[i + 1] + 1 || i === 4) return i; return 4; };
const uOf = d => { for (let i = 0; i < 5; i++) if (d <= ZB[i + 1]) return ZU[i] + (ZU[i + 1] - ZU[i]) * (d - ZB[i]) / (ZB[i + 1] - ZB[i]); return 1; };
const T_TEASE = [wt('pergunta', 'profundas'), wt('criaturas', 'planeta') + 0.9];
const T_ON = wt('mergulho', 'Vem') + 0.1;
const T_CRACK = wt('naopara', 'não'); const T_EXT = wt('naopara', 'aí');
const T_ATM = wt('pressao', 'pressão');
const T_OFF = wt('comente', 'Comente');
export const DepthHUD = () => {
  const T = useCurrentFrame() / FPS;
  const tease = T >= T_TEASE[0] && T < T_TEASE[1]; const on = T >= T_ON;
  if ((!tease && !on) || T > T_OFF + 0.3) return null;
  const X = 26, Y0 = 290, Y1 = 900, BW = 44;
  const umax = lerp(T, T_EXT - 0.1, T_EXT + 0.35, 0.75, 1);
  const yOf = u => Y0 + (u / umax) * (Y1 - Y0);
  const d = on ? dep(T) : 0; const z = zoneOf(d); const my = yOf(uOf(d));
  const inA = on ? lerp(T, T_ON, T_ON + 0.35, 0, 1) * cl01((T_OFF + 0.3 - T) / 0.3) : lerp(T, T_TEASE[0], T_TEASE[0] + 0.3, 0, 1) * cl01((T_TEASE[1] - T) / 0.25);
  const crack = cl01((T - T_CRACK) / 0.5) * (T < T_EXT + 0.6 ? 1 : cl01(1 - (T - T_EXT - 0.6) / 0.3));
  const shake = T > T_CRACK && T < T_EXT + 0.5 ? Math.sin(T * 70) * 4 : 0;
  const atm = 1 + d / 10;
  return (
    <AbsoluteFill style={{ opacity: inA, transform: `translateX(${(1 - inA) * -120 + shake}px)` }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', overflow: 'visible' }}>
        <rect x={X - 8} y={Y0 - 12} width={BW + 16} height={Y1 - Y0 + 24} rx={30} fill="rgba(5,15,30,.55)" stroke="#fff" strokeWidth={5} />
        <clipPath id="hudClip"><rect x={X} y={Y0} width={BW} height={Y1 - Y0} rx={20} /></clipPath>
        <g clipPath="url(#hudClip)">
          {ZN.map(([, c], i) => <rect key={i} x={X} y={yOf(ZU[i])} width={BW} height={Math.max(0, yOf(ZU[i + 1]) - yOf(ZU[i]))} fill={c} opacity={on ? 0.85 : 0.35} />)}
          {on && <rect x={X} y={Y0} width={BW} height={Math.max(0, my - Y0)} fill="#fff" opacity={0.35} />}
          {tease && <rect x={X} y={Y0} width={BW} height={Y1 - Y0} fill="#000" opacity={0.5 + 0.3 * Math.sin(T * 8)} />}
        </g>
        {ZU.slice(1, 5).map((u, i) => <line key={i} x1={X - 4} x2={X + BW + 4} y1={yOf(u)} y2={yOf(u)} stroke="#fff" strokeWidth={3} opacity={yOf(u) <= Y1 + 1 ? 0.9 : 0} />)}
        {crack > 0 && <g stroke="#fff" strokeWidth={3} fill="none" opacity={crack} filter="url(#glowS)">
          <path d={`M${X} ${Y1 - 10} L${X + 18} ${Y1 - 60} L${X + 8} ${Y1 - 110} L${X + 30} ${Y1 - 170} M${X + 18} ${Y1 - 60} L${X + 40} ${Y1 - 80} M${X + 8} ${Y1 - 110} L${X - 6} ${Y1 - 140}`} />
        </g>}
        {on && <g transform={`translate(${X + BW / 2} ${my})`} filter="url(#glowS)">
          <circle r={22 + 4 * Math.sin(T * 6)} fill="#fff" opacity={0.35} /><circle r={14} fill="#fff" stroke={INK} strokeWidth={5} />
          <polygon points="26,0 44,-12 44,12" fill="#fff" stroke={INK} strokeWidth={3} />
        </g>}
      </svg>
      {on && <div style={{ position: 'absolute', left: X + BW + 30, top: my - 22, fontFamily: FONT, fontWeight: 900, fontSize: 26, color: ZN[z][1], WebkitTextStroke: `7px ${INK}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap' }}>{ZN[z][0]}</div>}
      <div style={{ position: 'absolute', left: 14, top: Y1 + 26, display: 'flex', gap: 12 }}>
        <div style={{ background: '#fff', border: `5px solid ${INK}`, borderRadius: 999, padding: '6px 20px', fontFamily: FONT, fontWeight: 900, fontSize: 38, color: INK, boxShadow: `0 7px 0 ${INK}55`, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          {tease ? <span style={{ opacity: 0.55 + 0.45 * Math.sin(T * 9) }}>???? m</span> : <>{d >= 10990 ? '≈ ' : ''}{fmt(d >= 10990 ? 11000 : d < 1000 ? Math.round(d) : Math.round(d / 10) * 10)} m</>}
        </div>
        {on && T >= T_ATM && <div style={{ background: '#ffd23f', border: `5px solid ${INK}`, borderRadius: 999, padding: '6px 20px', fontFamily: FONT, fontWeight: 900, fontSize: 38, color: INK, boxShadow: `0 7px 0 ${INK}55`, whiteSpace: 'nowrap', transform: `scale(${lerp(T, T_ATM, T_ATM + 0.25, 0.3, 1, t => 1 - (1 - t) ** 3)})`, fontVariantNumeric: 'tabular-nums' }}>
          {fmt(atm)} atm
        </div>}
      </div>
    </AbsoluteFill>);
};
// manômetro grande (0 a max atm)
export const Gauge = ({ atm, max = 1200, r = 150, label = 'PRESSÃO', red = 0 }) => {
  const a0 = -220, a1 = 40; const a = a0 + (a1 - a0) * cl01(atm / max);
  const pt = (ang, rr) => [Math.cos(ang * Math.PI / 180) * rr, Math.sin(ang * Math.PI / 180) * rr];
  return (
    <g>
      <circle r={r + 22} fill="url(#metalG)" stroke={INK} strokeWidth={8} />
      <circle r={r} fill="#f7fbff" stroke={INK} strokeWidth={6} />
      {red > 0 && <circle r={r} fill="#ff3b3b" opacity={red * 0.25} />}
      {[...Array(13)].map((_, i) => { const ang = a0 + (a1 - a0) * i / 12; const [x1, y1] = pt(ang, r - 10); const [x2, y2] = pt(ang, r - (i % 3 === 0 ? 38 : 24)); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i >= 9 ? '#e0262f' : INK} strokeWidth={i % 3 === 0 ? 7 : 4} />; })}
      <text y={r * 0.45} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={r * 0.2} fill={INK}>{label}</text>
      <g transform={`rotate(${a})`}><polygon points={`0,-10 ${r - 30},0 0,10 -24,0`} fill="#e0262f" stroke={INK} strokeWidth={4} /></g>
      <circle r={16} fill={INK} />
    </g>);
};
export const CornerPort = ({ react, wave = 0, warm = 1 }) => {
  const T = useAbs();
  return <div style={{ position: 'absolute', left: 0, top: Math.sin(T * 2) * 8, width: 1080, height: 1920 }}><Port cx={880} cy={1690} r={150} react={react} wave={wave} warm={warm} /></div>;
};
