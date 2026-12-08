import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { FPS, Captions, Full, cl01, hash } from './lib';
import { Defs } from './fx';

// Abertura de 3 s (só para o trecho 0–3 s do vídeo final). Não usa o Sr. SabeTudo nem muda a narração:
// uma criatura abissal surge da escuridão, com mandíbula que abre e olhos luminosos.
// No fim (2,6 s–3,0 s) o quadro original de 3,00 s entra aos poucos, para a passagem ser contínua.

const eo = u => 1 - (1 - cl01(u)) ** 3;
const ease = u => { const c = cl01(u); return c * c * (3 - 2 * c); };

const Eye = ({ x, y, k, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={k}>
    <circle r={60} fill="url(#gY)" opacity={0.7} />
    <ellipse rx={26} ry={26} fill="#ffe066" filter="url(#glowS)" />
    <ellipse rx={7} ry={20} fill="#000" />
  </g>);

const Monstro = ({ jaw, eyeK, pulse }) => {
  const o = jaw;
  const up = [...Array(9)].map((_, i) => ({ x: 270 + i * 66, h: 80 + hash(i, 201) * 60 }));
  const lo = [...Array(8)].map((_, i) => ({ x: 300 + i * 70, h: 70 + hash(i, 202) * 55 }));
  const base = 1110 + o * 200;
  return (
    <g>
      <ellipse cx={540} cy={820} rx={560} ry={460} fill="url(#gC)" opacity={0.15 + 0.1 * pulse} />
      {[...Array(9)].map((_, i) => {
        const a = Math.PI + (i + 1) / 10 * Math.PI; const x = 540 + Math.cos(a) * 380; const y = 1010 + Math.sin(a) * 470;
        return <polygon key={i} points={`${x - 26},${y + 10} ${x + 26},${y + 10} ${x},${y - 70}`} fill="#03070f" stroke="#0b2238" strokeWidth={4} />;
      })}
      <path d="M150 1010 Q170 540 540 500 Q910 540 930 1010 Q930 1090 860 1100 L220 1100 Q150 1090 150 1010 Z" fill="#03070f" stroke="#0b2238" strokeWidth={6} />
      <path d="M230 1095 Q540 1150 850 1095 Q840 1130 540 1140 Q240 1130 230 1095 Z" fill="#000" />
      {up.map((tt, i) => <polygon key={'u' + i} points={`${tt.x - 22},1095 ${tt.x + 22},1095 ${tt.x},${1095 + tt.h}`} fill="#e8eef5" stroke="#0b1118" strokeWidth={2} />)}
      <g opacity={cl01((o - 0.2) / 0.4)}>
        <path d={`M260 ${base - 10} Q540 ${base + 60} 820 ${base - 10} Q800 ${base + 60} 540 ${base + 110} Q280 ${base + 60} 260 ${base - 10} Z`} fill="#03070f" stroke="#0b2238" strokeWidth={6} />
        {lo.map((tt, i) => <polygon key={'l' + i} points={`${tt.x - 20},${base} ${tt.x + 20},${base} ${tt.x},${base - tt.h}`} fill="#e8eef5" stroke="#0b1118" strokeWidth={2} />)}
      </g>
      {[...Array(18)].map((_, i) => {
        const x = 230 + hash(i, 211) * 620, y = 620 + hash(i, 212) * 380;
        const f = 0.4 + 0.6 * Math.abs(Math.sin(pulse * 3 + i));
        return <circle key={i} cx={x} cy={y} r={5 + hash(i, 213) * 6} fill="#3ff0ff" opacity={f * 0.6 * eyeK} filter="url(#glowS)" />;
      })}
      <Eye x={380} y={800} k={eyeK} s={3.2} />
      <Eye x={700} y={790} k={eyeK} s={3.2} />
    </g>);
};

export const Gancho = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const z = 1.45 - 0.45 * eo(t / 2.6);
  const drift = Math.sin(t * 1.3) * 10 * (1 - t / 3);
  const shake = t > 2.0 && t < 2.35 ? Math.sin(t * 90) * 6 * (1 - (t - 2.0) / 0.35) : 0;
  const reveal = eo((t - 0.2) / 1.3);
  const r = 220 + 900 * reveal;
  const blink = t > 0.55 && t < 0.65 ? 0.15 : 1;
  const eyeK = eo((t - 0.2) / 0.3) * blink * (1 + 0.35 * cl01((t - 2.0) / 0.6));
  const jaw = ease((t - 1.3) / 0.7);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const blend = cl01((t - 2.6) / 0.4);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Defs />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0b1f3a, #02050c 60%, #000)' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${drift + shake}px, ${shake * 0.5}px) scale(${z})`, transformOrigin: '50% 45%' }}>
          <Full><Monstro jaw={jaw} eyeK={eyeK} pulse={pulse} /></Full>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, rgba(0,0,0,0) ${r * 0.5}px, rgba(0,0,0,1) ${r}px)` }} />
      <Img src={staticFile('still30.png')} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: blend }} />
      <Captions />
    </AbsoluteFill>);
};
