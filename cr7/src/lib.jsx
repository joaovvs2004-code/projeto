import React from 'react';
import { interpolate, spring, useCurrentFrame, Easing, staticFile, delayRender, continueRender } from 'remotion';
import TL from './timeline.json';

// Tudo é marcado pela narração pronta (src/timeline.json, feito por tools/timeline.py).
export const FPS = TL.fps;
export const DUR = TL.dur;
export const S = TL.S;
export const WORDS = TL.words;
export const SEGS = TL.segs;
export const BG = '#e8e1d3', INK = '#151515', RED = '#d7262e', YEL = '#ffcc1f', CREAM = '#fff8ea', GREEN = '#127a3e', GOLD = '#e2a516';
export const ANTON = 'Anton, Impact, sans-serif', HAND = 'Caveat, cursive', MONO = 'SpaceMono, monospace';

if (typeof document !== 'undefined' && !window.__fontesCR7) {
  window.__fontesCR7 = true;
  const h = delayRender('fontes');
  Promise.all([['Anton', 'anton-latin-400-normal.woff2', '400'], ['Caveat', 'caveat-latin-700-normal.woff2', '700'], ['SpaceMono', 'space-mono-latin-700-normal.woff2', '700']]
    .map(([f, file, w]) => new FontFace(f, `url(${staticFile('fonts/' + file)})`, { weight: w }).load().then(x => document.fonts.add(x))))
    .then(() => continueRender(h)).catch(() => continueRender(h));
}

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const cl01 = v => Math.max(0, Math.min(1, v));
export const lerp = (t, a, b, c, d, ease) => interpolate(t, [a, b], [c, d], { ...clamp, easing: ease || Easing.inOut(Easing.cubic) });
export const hash = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export const useT = () => useCurrentFrame() / FPS;
export const pop = (t, at, damping = 12) => at > t ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping, stiffness: 170, mass: 0.7 } });

const norm = s => s.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');
// instante em que a palavra é dita (n-ésima vez a partir de "after")
export const W = (word, n = 0, after = 0) => {
  const x = norm(word);
  for (const exact of [true, false]) {
    let seen = 0;
    for (const o of WORDS) { if (o.t < after) continue; const y = norm(o.w); if ((exact ? y === x : y.startsWith(x)) && seen++ === n) return o.t; }
  }
  throw new Error('palavra não encontrada: ' + word);
};

// ---------- peças no estilo dos vídeos de história (fundo bege quadriculado, etiquetas com borda e sombra dura) ----------
export const Fundo = ({ stripes }) => (
  <div style={{ position: 'absolute', inset: 0, background: BG,
    backgroundImage: `${stripes ? 'repeating-linear-gradient(135deg, rgba(0,0,0,0.035) 0 26px, transparent 26px 60px),' : ''}linear-gradient(rgba(0,0,0,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(0,0,0,0.06) 2px, transparent 2px)`,
    backgroundSize: `${stripes ? 'auto,' : ''}54px 54px, 54px 54px` }} />
);

// cena: entra e sai com um corte rápido (escala e opacidade)
export const Cena = ({ from, to, children, fade = 0.2 }) => {
  const t = useT();
  if (t < from - 0.01 || t >= to) return null;
  const a = cl01((t - from) / fade), b = cl01((to - t) / fade);
  const k = Easing.out(Easing.cubic)(a);
  return <div style={{ position: 'absolute', inset: 0, opacity: Math.min(a * 1.6, b * 1.6, 1), transform: `scale(${0.96 + 0.04 * k}) translateY(${(1 - k) * 30}px)` }}>{children}</div>;
};

export const Box = ({ x, y, w, h, children, style }) => <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>;

// entrada com mola num instante
export const In = ({ at, x = 0, y = 0, rot = 0, from = 'scale', children, style, out }) => {
  const t = useT(); const p = pop(t, at);
  if (p <= 0) return null;
  const o = out !== undefined ? cl01((out - t) / 0.2) : 1;
  if (out !== undefined && t > out) return null;
  const tr = from === 'left' ? `translateX(${(1 - p) * -260}px)` : from === 'right' ? `translateX(${(1 - p) * 260}px)` : from === 'up' ? `translateY(${(1 - p) * 140}px)` : `scale(${p})`;
  return <div style={{ position: 'absolute', left: x, top: y, transform: `${tr} rotate(${rot}deg)`, transformOrigin: 'center', opacity: Math.min(1, p * 2) * o, ...style }}>{children}</div>;
};

export const Tag = ({ children, bg = '#fff', color = INK, size = 70, pad = '6px 26px', border = 7, shadow = 9, style }) => (
  <div style={{ display: 'inline-block', background: bg, color, fontFamily: ANTON, fontSize: size, lineHeight: 1.12, padding: pad, border: `${border}px solid ${INK}`,
    boxShadow: `${shadow}px ${shadow}px 0 ${INK}`, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: 1, ...style }}>{children}</div>
);
export const Nota = ({ children, size = 64, color = RED, style }) => (
  <div style={{ fontFamily: HAND, fontWeight: 700, fontSize: size, color, whiteSpace: 'nowrap', lineHeight: 1, ...style }}>{children}</div>
);
// cartão de data: faixa vermelha e número grande
export const Data = ({ label, value, w = 520, size = 150 }) => (
  <div style={{ width: w, background: CREAM, border: `8px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, textAlign: 'center' }}>
    <div style={{ background: RED, color: '#fff', fontFamily: MONO, fontSize: 34, padding: '8px 0', borderBottom: `8px solid ${INK}`, letterSpacing: 4 }}>{label}</div>
    <div style={{ fontFamily: ANTON, fontSize: size, color: INK, lineHeight: 1.15 }}>{value}</div>
  </div>
);
// moldura de "gravação" com cantos marcados, como nos vídeos de referência
export const Moldura = ({ w, h, label, children, color = INK }) => (
  <div style={{ position: 'relative', width: w, height: h }}>
    {children}
    {[[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].map(([cx, cy, sx, sy], i) => (
      <div key={i} style={{ position: 'absolute', left: cx ? w - 50 : -14, top: cy ? h - 50 : -14, width: 64, height: 64,
        borderLeft: sx > 0 ? `7px solid ${color}` : 'none', borderRight: sx < 0 ? `7px solid ${color}` : 'none',
        borderTop: sy > 0 ? `7px solid ${color}` : 'none', borderBottom: sy < 0 ? `7px solid ${color}` : 'none' }} />
    ))}
    {label && <div style={{ position: 'absolute', left: 30, top: 22, fontFamily: MONO, fontSize: 28, color: '#fff', textShadow: `2px 2px 0 ${INK}` }}>● {label}</div>}
  </div>
);
export const Img = ({ src, w, h, style, fit = 'contain', pos = 'center' }) => (
  <img src={staticFile('img/' + src)} style={{ width: w, height: h, objectFit: fit, objectPosition: pos, imageRendering: 'pixelated', display: 'block', ...style }} />
);
// cartão com escudo
export const Escudo = ({ src, size = 300, bg = '#fff', pad = 22, children }) => (
  <div style={{ width: size, height: size, background: bg, border: `8px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: pad, boxSizing: 'border-box' }}>
    {src ? <Img src={src} w="100%" h="100%" /> : children}
  </div>
);

// ---------- topo: capítulo atual e contador ----------
const CAPS = [[S.madeira, 'Nº 01 — MADEIRA, 1985'], [S.rota, 'Nº 02 — SPORTING, LISBOA'], [S.manutd, 'Nº 03 — MANCHESTER UNITED'],
  [S.real, 'Nº 04 — REAL MADRID'], [S.depois, 'Nº 05 — NOVOS DESAFIOS'], [S.portugal, 'Nº 06 — PORTUGAL'], [S.garoto, 'CR7 — A LENDA']];
export const Topo = () => {
  const t = useT();
  let cap = -1; CAPS.forEach(([a], i) => { if (t >= a) cap = i; });
  const label = cap < 0 ? 'CR7 — 6 CAPÍTULOS' : CAPS[cap][1];
  const since = cap < 0 ? 0 : CAPS[cap][0];
  const p = cap < 0 ? 1 : pop(t, since);
  return (
    <>
      <div style={{ position: 'absolute', left: 44, top: 60, transform: `scale(${0.8 + 0.2 * p})`, transformOrigin: 'left center', background: '#fff', border: `5px solid ${INK}`, boxShadow: `6px 6px 0 ${INK}`,
        borderRadius: 14, padding: '6px 18px', fontFamily: MONO, fontSize: 28, color: INK, letterSpacing: 1 }}>{label}</div>
      <div style={{ position: 'absolute', right: 44, top: 62, display: 'flex', gap: 10 }}>
        {[1, 2, 3, 4, 5, 6].map(i => {
          const on = cap + 1 === i; const done = cap + 1 > i && cap < 6;
          return <div key={i} style={{ width: 46, height: 46, borderRadius: 10, border: `4px solid ${INK}`, background: on ? RED : done ? INK : '#fff', color: on || done ? '#fff' : INK,
            fontFamily: MONO, fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: on ? `scale(${1 + 0.25 * (1 - p)})` : 'none' }}>{i}</div>;
        })}
      </div>
    </>
  );
};

// ---------- legendas: palavra por palavra, em grupos de até 3, destaque em caixa amarela ----------
const CHUNKS = [];
SEGS.forEach(([i0, i1, a, b], si) => {
  const next = SEGS[si + 1] ? SEGS[si + 1][2] : b + 2;
  for (let i = i0; i < i1; i += 3) {
    const ws = WORDS.slice(i, Math.min(i + 3, i1));
    const end = i + 3 < i1 ? WORDS[i + 3].t : Math.min(b + 0.45, next - 0.02);
    CHUNKS.push({ ws, t0: ws[0].t, t1: end });
  }
});
export const Legendas = ({ top = 1455 }) => {
  const t = useT();
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1);
  if (!c) return null;
  return (
    <div style={{ position: 'absolute', left: 30, right: 30, top, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '6px 22px', alignItems: 'center' }}>
      {c.ws.map((w, i) => {
        if (t < w.t) return <span key={i} style={{ visibility: 'hidden', fontFamily: ANTON, fontSize: 92 }}>{w.w}</span>;
        const p = pop(t, w.t, 10);
        const txt = w.w.toUpperCase();
        return w.hot ? (
          <span key={i} style={{ fontFamily: ANTON, fontSize: 92, color: INK, background: YEL, border: `7px solid ${INK}`, boxShadow: `7px 7px 0 ${INK}`, padding: '0 18px', lineHeight: 1.15,
            transform: `scale(${0.5 + 0.5 * p}) rotate(-2deg)`, display: 'inline-block' }}>{txt}</span>
        ) : (
          <span key={i} style={{ fontFamily: ANTON, fontSize: 92, color: '#fff', WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', lineHeight: 1.15,
            transform: `scale(${0.5 + 0.5 * p})`, display: 'inline-block', textShadow: `0 7px 0 ${INK}` }}>{txt}</span>
        );
      })}
    </div>
  );
};
