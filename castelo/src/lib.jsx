import React from 'react';
import { spring, useCurrentFrame } from 'remotion';
import TL from './timeline.json';

// Castelo medieval: tudo é marcado pelo áudio pronto (src/timeline.json, feito por tools/timeline.py).
// Na tela só entram as palavras da narração (legenda palavra a palavra): nenhum texto além do roteiro.

export const FPS = TL.fps;
export const DUR = TL.dur;
export const INK = '#1f2a33';
export const YEL = '#ffd23f';
export const FONT = 'Inter, sans-serif';

export const CUES = TL.cues.map(([name, t0, t1, text, times]) => ({
  name, t0, t1, ws: text.split(' ').map((w, j) => ({ w: w.replace(/\*/g, ''), hot: w.includes('*'), t: times[j][0], e: times[j][1] })),
}));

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
