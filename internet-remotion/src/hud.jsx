import React from 'react';
import { AbsoluteFill, useCurrentFrame, spring } from 'remotion';
import { FPS, FONT, cl01, hash, Full } from './lib';

// Etiquetas de vidro escuro por cima das cenas 3D (mesma família visual das telas dentro das cenas).
// Os horários são locais da cena (W(cena, palavra)), e cada etiqueta entra com mola e sai com fade.
const COR = { ok: '#21c46b', no: '#ff3b30', warn: '#ffb020', net: '#35b6ff', gold: '#ffd23f' };
const Icon = ({ kind, s }) => {
  const c = COR[kind] || kind;
  const k = s / 2;
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} style={{ flex: 'none' }}>
      <circle cx={k} cy={k} r={k - 2} fill={c} />
      {kind === 'ok' && <path d={`M${s * 0.28} ${s * 0.52} L${s * 0.44} ${s * 0.68} L${s * 0.73} ${s * 0.36}`} stroke="#fff" strokeWidth={s * 0.12} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {kind === 'no' && <path d={`M${s * 0.33} ${s * 0.33} L${s * 0.67} ${s * 0.67} M${s * 0.67} ${s * 0.33} L${s * 0.33} ${s * 0.67}`} stroke="#fff" strokeWidth={s * 0.12} strokeLinecap="round" />}
      {kind === 'warn' && <><rect x={k - s * 0.06} y={s * 0.22} width={s * 0.12} height={s * 0.36} rx={s * 0.06} fill="#1a1205" /><circle cx={k} cy={s * 0.72} r={s * 0.07} fill="#1a1205" /></>}
      {kind === 'net' && [0, 1, 2].map(i => <path key={i} d={`M${k - s * (0.12 + i * 0.1)} ${s * (0.6 - i * 0.04)} A ${s * (0.17 + i * 0.14)} ${s * (0.17 + i * 0.14)} 0 0 1 ${k + s * (0.12 + i * 0.1)} ${s * (0.6 - i * 0.04)}`} stroke="#fff" strokeWidth={s * 0.07} fill="none" strokeLinecap="round" transform={`translate(0 ${-i * s * 0.05})`} />)}
      {kind === 'dotG' && <circle cx={k} cy={k} r={k * 0.4} fill="#fff" />}
    </svg>);
};
// etiqueta: ícone + texto em placa de vidro
export const Chip = ({ at, to = 1e9, x = 540, y, kind = 'ok', text, size = 46, glow = true, anchor = 'center' }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < at - 0.01 || t > to + 0.3) return null;
  const s = spring({ frame: f - at * FPS, fps: FPS, config: { damping: 13, stiffness: 190, mass: 0.6 } });
  const out = cl01((to + 0.3 - t) / 0.3);
  const c = COR[kind] || '#ffffff';
  const tx = anchor === 'center' ? '-50%' : anchor === 'right' ? '-100%' : '0%';
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(${tx}, -50%) translateY(${(1 - s) * 40}px) scale(${0.75 + 0.25 * s})`, opacity: Math.min(1, s * 2) * out,
      display: 'flex', alignItems: 'center', gap: size * 0.38, padding: `${size * 0.28}px ${size * 0.62}px ${size * 0.28}px ${size * 0.3}px`, borderRadius: 999,
      background: 'linear-gradient(180deg, rgba(20,26,40,.82), rgba(8,10,18,.86))', border: `3px solid ${c}`,
      boxShadow: glow ? `0 0 38px ${c}88, inset 0 0 22px ${c}33, 0 12px 30px rgba(0,0,0,.5)` : '0 12px 30px rgba(0,0,0,.5)', whiteSpace: 'nowrap' }}>
      <Icon kind={kind} s={size * 1.25} />
      <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color: '#fff', letterSpacing: 1, textShadow: '0 3px 0 rgba(0,0,0,.5)' }}>{text}</span>
    </div>);
};
// título grande com brilho (ex.: "24 HORAS")
export const Big = ({ at, to = 1e9, y, text, color = '#ffffff', glowC = '#ff3b30', size = 170, sub }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < at - 0.01 || t > to + 0.3) return null;
  const s = spring({ frame: f - at * FPS, fps: FPS, config: { damping: 9, stiffness: 160, mass: 0.7 } });
  const out = cl01((to + 0.3 - t) / 0.3);
  return (
    <div style={{ position: 'absolute', left: 0, width: 1080, top: y, transform: `translateY(-50%) scale(${0.5 + 0.5 * s})`, opacity: Math.min(1, s * 2) * out, textAlign: 'center', fontFamily: FONT }}>
      <div style={{ fontWeight: 900, fontSize: size, color, lineHeight: 1, letterSpacing: 2, textShadow: `0 0 30px ${glowC}, 0 0 80px ${glowC}aa, 0 10px 0 rgba(0,0,0,.55)` }}>{text}</div>
      {sub && <div style={{ fontWeight: 800, fontSize: size * 0.28, color: '#fff', marginTop: 12, letterSpacing: 6, textShadow: '0 4px 0 rgba(0,0,0,.6)' }}>{sub}</div>}
    </div>);
};
// painel de status (energia): nome + ícone grande
export const Status = ({ at, x, y, kind, title, sub }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < at - 0.01) return null;
  const s = spring({ frame: f - at * FPS, fps: FPS, config: { damping: 11, stiffness: 170, mass: 0.6 } });
  const c = COR[kind];
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 440, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 2),
      padding: '30px 20px 26px', borderRadius: 36, background: 'linear-gradient(180deg, rgba(20,26,40,.85), rgba(6,8,14,.9))', border: `4px solid ${c}`,
      boxShadow: `0 0 50px ${c}99, inset 0 0 30px ${c}33`, textAlign: 'center', fontFamily: FONT }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}><Icon kind={kind} s={120} /></div>
      <div style={{ fontWeight: 900, fontSize: 54, color: '#fff', marginTop: 14, lineHeight: 1.05 }}>{title}</div>
      {sub && <div style={{ fontWeight: 800, fontSize: 34, color: c, marginTop: 8, letterSpacing: 2 }}>{sub}</div>}
    </div>);
};
// transição de falha digital (combina com o tema "internet caiu")
export const Glitch = ({ dur = 0.32, color = '#35b6ff' }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t > dur) return null;
  const u = 1 - t / dur;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: 0.35 * u * u }} />
      <Full>{[...Array(14)].map((_, i) => {
        const y = hash(i + f * 13, 3) * 1920; const h = 20 + hash(i + f * 7, 4) * 110; const dx = (hash(i + f, 5) - 0.5) * 220 * u;
        return <rect key={i} x={dx} y={y} width={1080} height={h} fill={i % 3 === 0 ? color : i % 3 === 1 ? '#ff2d55' : '#ffffff'} opacity={0.22 * u} style={{ mixBlendMode: 'screen' }} />;
      })}</Full>
    </AbsoluteFill>);
};
export const Flash = ({ color = '#fff', dur = 0.4 }) => {
  const t = useCurrentFrame() / FPS;
  if (t > dur) return null;
  return <AbsoluteFill style={{ background: color, opacity: 1 - cl01(t / dur) }} />;
};
