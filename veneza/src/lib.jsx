import React from 'react';
import { interpolate, spring, useCurrentFrame, Easing } from 'remotion';
import TL from './timeline.json';
import { proj, anchor } from './proj';

// Construindo Veneza: tudo é marcado pelo áudio pronto (src/timeline.json, feito por tools/timeline.py).
// Cada rótulo aparece na palavra dele e fica preso ao objeto no mundo 3D (projeção pela câmera do shader, src/proj.js).

export const FPS = TL.fps;
export const DUR = TL.dur;
export const INK = '#1f2a33';
export const YEL = '#ffd23f';
export const FONT = 'Inter, sans-serif';
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const lerp = (t, a, b, c, d, ease) => interpolate(t, [a, b], [c, d], { ...clamp, easing: ease || Easing.inOut(Easing.cubic) });
export const cl01 = v => Math.max(0, Math.min(1, v));
export const hash = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export const pop = (frame, at) => spring({ frame: frame - at * FPS, fps: FPS, config: { damping: 11, stiffness: 160, mass: 0.7 } });

// ---------- falas e palavras ----------
export const CUES = TL.cues.map(([name, t0, t1, text, times]) => ({
  name, t0, t1, ws: text.split(' ').map((w, j) => ({ w: w.replace(/\*/g, ''), hot: w.includes('*'), t: times[j][0], e: times[j][1] })),
}));
export const CUE = Object.fromEntries(CUES.map(c => [c.name, c]));
const norm = s => s.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');
// instante absoluto da n-ésima vez que a palavra aparece na fala da cena
export const wt = (name, word, n = 0) => {
  const c = CUE[name]; const w = norm(word);
  for (const exact of [true, false]) {
    let seen = 0;
    for (const o of c.ws) { const x = norm(o.w); if ((exact ? x === w : x.startsWith(w)) && seen++ === n) return o.t; }
  }
  throw new Error(`palavra "${word}" não está na fala "${name}"`);
};

// ---------- peças de interface ----------
export const Show = ({ from, to = 1e9, children, style }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < from || t >= to) return null;
  const s = pop(f, from); const out = cl01((to - t) / 0.22);
  return <div style={{ position: 'absolute', transform: `scale(${s * (0.6 + 0.4 * out)})`, opacity: Math.min(1, s * 3) * out, ...style }}>{children}</div>;
};
export const Pill = ({ text, bg = '#1f8fd1', color = '#fff', size = 40, children }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: size, padding: '12px 32px', borderRadius: 999,
    border: `6px solid ${INK}`, whiteSpace: 'nowrap', boxShadow: `0 10px 0 ${INK}66` }}>{children}{text}</div>);
export const Card = ({ title, sub, w = 820, accent = '#1f8fd1', icon }) => (
  <div style={{ width: w, background: '#fff', borderRadius: 34, border: `6px solid ${INK}`, boxShadow: `0 14px 0 ${INK}55`, padding: '20px 30px', fontFamily: FONT,
    boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 24 }}>
    {icon && <div style={{ flex: 'none', width: 92, height: 92, borderRadius: 999, background: accent, border: `5px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>}
    <div style={{ textAlign: 'left' }}>
      <div style={{ fontWeight: 900, fontSize: 46, color: INK, lineHeight: 1.1 }}>{title}</div>
      {sub && <div style={{ fontWeight: 800, fontSize: 35, color: '#4c5866', marginTop: 6, lineHeight: 1.2 }}>{sub}</div>}
    </div>
  </div>);
export const Full = ({ children, style }) => <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style }}>{children}</svg>;

// ---------- rótulo amarelo preso a um ponto do mundo 3D ----------
// dy: altura do texto acima do ponto (px); flat: o texto fica em cima do próprio ponto (escrito no corte do terreno)
const textStyle = (size, color) => ({ fontFamily: FONT, fontWeight: 900, fontSize: size, color, letterSpacing: 1, lineHeight: 1.05, whiteSpace: 'nowrap',
  WebkitTextStroke: `${Math.round(size * 0.24)}px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 ${Math.round(size * 0.1)}px 0 ${INK}` });
export const Tag = ({ t0, t1, txt, sub, P, dy = -150, flat, size = 62 }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < t0 || t >= t1) return null;
  const [ax, ay, z] = proj(anchor(P, t), t); if (z <= 0) return null;
  const s = pop(f, t0); const out = cl01((t1 - t) / 0.25); const a = Math.min(1, s * 3) * out;
  const w = txt.length * size * 0.66, subSize = Math.round(size * 0.72);
  const tx = Math.max(w / 2 + 30, Math.min(1050 - w / 2, ax)), ty = flat ? ay : ay + dy;
  const bottom = ty + size * 0.55 + (sub ? subSize * 1.25 : 0);
  const grow = cl01(s);
  const ly = bottom + (ay - 14 - bottom) * (1 - grow);
  return (
    <>
      {!flat && <Full style={{ opacity: a }}>
        <line x1={ax} y1={ay - 14} x2={tx} y2={ly} stroke={INK} strokeWidth={15} strokeLinecap="round" />
        <line x1={ax} y1={ay - 14} x2={tx} y2={ly} stroke="#fff" strokeWidth={7} strokeLinecap="round" />
        <circle cx={ax} cy={ay} r={12 * Math.min(1.2, s)} fill={YEL} stroke={INK} strokeWidth={6} />
      </Full>}
      <div style={{ position: 'absolute', left: tx, top: ty, transform: `translate(-50%, -50%) scale(${0.55 + 0.45 * s})`, opacity: a, textAlign: 'center' }}>
        <div style={textStyle(size, YEL)}>{txt}</div>
        {sub && <div style={{ ...textStyle(subSize, '#fff'), marginTop: 8 }}>{sub}</div>}
      </div>
    </>);
};

// ---------- legendas palavra a palavra (grupos de 3, palavras-chave em amarelo) ----------
export const CAP_TOP = 1400;
export const Captions = () => {
  const t = useCurrentFrame() / FPS;
  const i = CUES.findIndex((c, j) => t >= c.t0 && t < Math.min(c.t1 + 0.3, j < CUES.length - 1 ? CUES[j + 1].t0 : 1e9));
  if (i < 0) return null;
  const cue = CUES[i];
  let k = cue.ws.findIndex(o => o.t > t) - 1; if (k === -2) k = cue.ws.length - 1;
  if (k < 0) return null;
  const g = Math.floor(k / 3) * 3; const grp = cue.ws.slice(g, g + 3);
  return (
    <div style={{ position: 'absolute', top: CAP_TOP, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 86, lineHeight: 1.1, padding: '0 60px', boxSizing: 'border-box' }}>
      {grp.map((o, j) => {
        const on = g + j <= k; const s = on ? spring({ frame: (t - o.t) * FPS, fps: FPS, config: { damping: 12, stiffness: 220 } }) : 0;
        return <span key={g + j} style={{ display: 'inline-block', margin: '0 17px', color: o.hot ? YEL : '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', opacity: on ? 1 : 0,
          transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 20}px)`, textShadow: `0 8px 0 ${INK}` }}>{o.w}</span>;
      })}
    </div>);
};
