import React from 'react';
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { FPS, DUR, INK, YEL, FONT, cl01, hash, pop, Show, Pill, Card, Full, Tag, Captions } from './lib';
import ROT from './rotulos.json';
import EV from './eventos.json';

// Vídeo inteiro: um plano 3D contínuo (tools/r3d, shader scenes/veneza.glsl, renderizado em public/clips/veneza3d_1080.mp4).
// Por cima: brilho leve, rótulos amarelos presos aos objetos (src/rotulos.json), contador de estacas, notas de precisão
// histórica, confete no "Parabéns!", o título VENEZA só na revelação e as legendas palavra a palavra.
export { FPS, DUR };
const full = { position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 };
const center = top => ({ left: 0, width: 1080, top, display: 'flex', justifyContent: 'center' });

const Mundo = () => (
  <>
    <OffthreadVideo src={staticFile('clips/veneza3d_1080.mp4')} muted style={full} />
    <OffthreadVideo src={staticFile('clips/veneza3d_1080.mp4')} muted style={{ ...full, filter: 'blur(14px) brightness(1.05) contrast(1.6) saturate(1.2)', mixBlendMode: 'screen', opacity: 0.2 }} />
  </>);

// contador: cada estaca que chega ao chão no 3D (src/eventos.json, mesmas contas do shader) soma 1
const Contador = () => {
  const t = useCurrentFrame() / FPS;
  const done = EV.estacas.filter(x => x <= t); const n = done.length;
  const last = n ? done[n - 1] : -9; const bump = 1 + 0.07 * Math.exp(-(t - last) * 14);
  return (
    <Show from={13.77} to={17.95} style={center(150)}>
      <div style={{ transform: `scale(${bump})` }}>
        <Pill bg="#8a5a2b" size={58} text="">
          <svg width={46} height={70} viewBox="0 0 46 70"><path d="M8 4 H38 V52 L23 68 L8 52 Z" fill="#d9a066" stroke={INK} strokeWidth={5} strokeLinejoin="round" /><line x1={16} y1={14} x2={16} y2={46} stroke="#a8743f" strokeWidth={4} /></svg>
          <span style={{ fontVariantNumeric: 'tabular-nums', minWidth: 110, textAlign: 'right' }}>{n}</span>
          <span>ESTACAS</span>
        </Pill>
      </div>
    </Show>);
};

const IconO2 = () => (
  <svg width={70} height={70} viewBox="0 0 70 70">
    <text x={35} y={46} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={900} fontSize={34} fill="#fff" stroke={INK} strokeWidth={4} paintOrder="stroke fill">O₂</text>
    <line x1={10} y1={60} x2={60} y2={10} stroke="#ff4d4d" strokeWidth={9} strokeLinecap="round" />
  </svg>);
const IconCheck = ({ s = 56 }) => <svg width={s} height={s} viewBox="0 0 56 56"><path d="M10 29 L23 42 L46 15" fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const IconTempo = () => (
  <svg width={60} height={70} viewBox="0 0 60 70">
    <path d="M10 6 H50 M10 64 H50 M14 6 C14 26 46 30 46 64 M46 6 C46 26 14 30 14 64" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
    <path d="M20 58 Q30 46 40 58 Z" fill="#ffd23f" />
  </svg>);

// confete no "Parabéns!"
const Confete = ({ at }) => {
  const t = useCurrentFrame() / FPS - at;
  if (t < 0 || t > 3.4) return null;
  const C = ['#ffd23f', '#ff5e5e', '#3fb8ff', '#3ddc84', '#ff9f1c', '#ffffff', '#c77dff'];
  return (
    <Full style={{ opacity: cl01((3.4 - t) / 0.5) }}>
      {[...Array(150)].map((_, i) => {
        const side = i % 2 ? 1 : -1; const vx = side * (180 + hash(i, 1) * 520), vy = -(900 + hash(i, 2) * 900);
        const x = 540 + side * 40 + vx * t * (1 - 0.25 * t); const y = 1950 + vy * t + 900 * t * t;
        const r = t * (200 + hash(i, 3) * 600) * (hash(i, 4) > 0.5 ? 1 : -1); const w = 16 + hash(i, 5) * 14, h = 10 + hash(i, 6) * 10;
        return <rect key={i} x={-w / 2} y={-h / 2} width={w} height={h * Math.abs(Math.cos(t * 9 + i))} rx={3} fill={C[i % C.length]} stroke={INK} strokeWidth={2.5}
          transform={`translate(${x} ${y}) rotate(${r})`} />;
      })}
    </Full>);
};

// título da revelação: VENEZA só aparece aqui, letra a letra, na palavra "Veneza"
const Titulo = ({ at }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < at) return null;
  const shine = ((t - at - 0.6) % 2.6) / 0.9;
  return (
    <div style={{ position: 'absolute', ...center(205) }}>
      <div style={{ display: 'flex', gap: 4 }}>
        {'VENEZA'.split('').map((ch, i) => {
          const s = pop(f, at + i * 0.06);
          return <span key={i} style={{ display: 'inline-block', fontFamily: FONT, fontWeight: 900, fontSize: 170, lineHeight: 1, color: YEL, letterSpacing: 2,
            WebkitTextStroke: `26px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 16px 0 ${INK}, 0 0 60px rgba(255,210,63,${0.35 + 0.25 * Math.max(0, 1 - Math.abs(shine - i / 6) * 3)})`,
            transform: `translateY(${(1 - s) * -120}px) scale(${0.4 + 0.6 * s})`, opacity: Math.min(1, s * 3) }}>{ch}</span>;
        })}
      </div>
    </div>);
};

export const Video = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Mundo />
    {ROT.map((r, i) => <Tag key={i} {...r} />)}
    <Contador />
    <Show from={15.6} to={19.6} style={center(1640)}>
      <Card w={960} accent="#3a6fa8" icon={<IconO2 />} title="LAMA SEM OXIGÊNIO" sub="A madeira submersa quase não apodrece" />
    </Show>
    <Show from={44.33} to={46.7} style={center(230)}>
      <Pill bg="#21c46b" size={72} text="CASA PRONTA!"><div style={{ width: 82, height: 82, borderRadius: 999, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconCheck /></div></Pill>
    </Show>
    <Show from={55.97} to={60.7} style={center(200)}>
      <Card w={960} accent="#e07a2f" icon={<IconTempo />} title="AO LONGO DE SÉCULOS" sub="A cidade não foi construída em poucos dias" />
    </Show>
    <Confete at={61.31} />
    <Titulo at={63.85} />
    <Captions />
  </AbsoluteFill>);
