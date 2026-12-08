import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, staticFile, Easing } from 'remotion';
import TL from './timeline.json';

// O que existe nas partes mais profundas do oceano? (Sr. SabeTudo)
// Tudo é marcado pelo áudio pronto (src/timeline.json, feito por tools/timeline.py): cada cena começa na primeira
// palavra dela e cada animação dispara numa palavra. O áudio não é cortado nem acelerado.

export const FPS = TL.fps;
export const DUR = TL.dur;
export const INK = '#1f2a33';
export const FONT = 'Inter, sans-serif';
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const lerp = (t, a, b, c, d, ease) => interpolate(t, [a, b], [c, d], { ...clamp, easing: ease || Easing.inOut(Easing.cubic) });
export const cl01 = v => Math.max(0, Math.min(1, v));
export const hash = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export const pop = (frame, at) => spring({ frame: frame - at * FPS, fps: FPS, config: { damping: 11, stiffness: 160, mass: 0.7 } });
export const useT = () => useCurrentFrame() / FPS;

// ---------- falas, palavras e cenas ----------
export const CUES = TL.cues.map(([name, t0, t1, text, times]) => ({
  name, t0, t1, ws: text.split(' ').map((w, j) => ({ w: w.replace(/\*/g, ''), hot: w.includes('*'), t: times[j][0], e: times[j][1] })),
}));
export const CUE = Object.fromEntries(CUES.map(c => [c.name, c]));
export const SC = TL.scenes.map(([t0, name]) => ({ t0, name }));
SC.forEach((s, i) => { s.t1 = i < SC.length - 1 ? SC[i + 1].t0 : DUR; });
export const SCN = Object.fromEntries(SC.map(s => [s.name, s]));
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
export const SceneCtx = React.createContext(0);
// W(cena, palavra, n): quando a palavra é falada, no tempo da cena atual; A(cena, u): fração u da fala
export const useAt = () => {
  const off = React.useContext(SceneCtx);
  return { W: (name, word, n = 0) => wt(name, word, n) - off, A: (name, u = 0) => CUE[name].t0 + u * (CUE[name].t1 - CUE[name].t0) - off, off };
};

// ---------- interface (mesmo estilo dos vídeos anteriores) ----------
export const Pop = ({ at = 0, children, style }) => {
  const f = useCurrentFrame(); const s = pop(f, at);
  if (f / FPS < at) return null;
  return <div style={{ position: 'absolute', transform: `scale(${s})`, opacity: Math.min(1, s * 3), ...style }}>{children}</div>;
};
export const Show = ({ from, to = 1e9, children, style }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < from || t >= to) return null;
  const s = pop(f, from); const out = cl01((to - t) / 0.22);
  return <div style={{ position: 'absolute', transform: `scale(${s * (0.6 + 0.4 * out)})`, opacity: Math.min(1, s * 3) * out, ...style }}>{children}</div>;
};
export const Card = ({ title, value, sub, color = '#1f8fd1', w = 620, children }) => (
  <div style={{ width: w, background: '#fff', borderRadius: 34, border: `6px solid ${INK}`, boxShadow: `0 14px 0 ${INK}55`, padding: '22px 30px', textAlign: 'center', fontFamily: FONT, boxSizing: 'border-box' }}>
    {title && <div style={{ fontWeight: 900, fontSize: 36, color: INK, letterSpacing: 1, textTransform: 'uppercase' }}>{title}</div>}
    {value && <div style={{ fontWeight: 900, fontSize: 72, color, lineHeight: 1.08, marginTop: 4 }}>{value}</div>}
    {sub && <div style={{ fontWeight: 700, fontSize: 30, color: '#5d6875', marginTop: 6 }}>{sub}</div>}
    {children}
  </div>);
export const Pill = ({ text, bg = '#1f8fd1', color = '#fff', size = 40, glow }) => (
  <div style={{ display: 'inline-block', background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: size, padding: '12px 30px', borderRadius: 999, border: `5px solid ${INK}`,
    whiteSpace: 'nowrap', boxShadow: glow ? `0 0 40px ${glow}, 0 10px 0 ${INK}55` : `0 10px 0 ${INK}55` }}>{text}</div>);
export const TopCard = ({ from, to, top = 120, ...p }) => <Show from={from} to={to} style={{ left: 0, width: 1080, top, display: 'flex', justifyContent: 'center' }}><Card w={820} {...p} /></Show>;
export const TopPill = ({ from, to, top = 140, ...p }) => <Show from={from} to={to} style={{ left: 0, width: 1080, top, display: 'flex', justifyContent: 'center' }}><Pill {...p} /></Show>;
export const Full = ({ children, style }) => <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style }}>{children}</svg>;
// câmera: zoom, deslocamento e giro aplicados a tudo o que está dentro
export const Cam = ({ z = 1, x = 0, y = 0, r = 0, origin = '50% 50%', children, style }) => (
  <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${z})`, transformOrigin: origin, ...style }}>{children}</AbsoluteFill>);

// ---------- Sr. SabeTudo: a arte original do criador, em camadas ----------
// A boca é a própria arte em 11 estados (public/mouth/m00..m10), escolhidos pela energia da voz em cada quadro;
// sem boca desenhada por cima. A mão que aponta gira no pulso; pálpebras piscam; reações discretas. Nunca é espelhado.
const HAND = '150,470 185,412 240,393 292,418 332,468 372,520 368,572 332,607 150,607 118,560';
export const Sabetudo = ({ x, y, s = 1, t0 = -1, react, talk = true, wave = 0 }) => {
  const f = useCurrentFrame(); const off = React.useContext(SceneCtx); const T = f / FPS; const t = T - t0;
  const enter = spring({ frame: f - t0 * FPS, fps: FPS, config: { damping: 10, stiffness: 120 } });
  const bob = Math.sin(t * 3.4) * 10;
  const shake = react === 'sweat' ? Math.sin(t * 22) * 1.2 : react === 'wow' ? Math.sin(t * 30) * 1.2 : react === 'laugh' ? Math.sin(t * 26) * 2.5 : 0;
  const sway = Math.sin(t * 1.7) * 2 + shake;
  const W = 729 * s, H = 607 * s;
  const open = !talk ? 0 : (TL.mouth[Math.round((T + off) * FPS)] || 0);
  const hr = Math.sin(t * 4.2) * 3 + open * 7 + wave * Math.sin(t * 9) * 14;
  const blink = (t % 3.3) < 0.13 ? 1 : 0;
  const lid = react === 'laugh' ? 0.55 : blink;
  const flush = react === 'sweat' ? 0.5 + 0.3 * Math.sin(t * 8) : react === 'laugh' ? 0.6 : 0;
  const id = `s${Math.round(x)}_${Math.round(y)}_${Math.round(s * 100)}`;
  const mouthLvl = Math.round(cl01(open) * 10);
  const Lid = ({ cx, cy }) => <g><clipPath id={`${id}l${cx}`}><circle cx={cx} cy={cy} r={27} /></clipPath>
    <rect clipPath={`url(#${id}l${cx})`} x={cx - 30} y={cy - 28} width={60} height={56 * lid} fill="#f0b996" stroke={INK} strokeWidth={lid > 0.05 ? 4 : 0} /></g>;
  return (
    <div style={{ position: 'absolute', left: x - W / 2, top: y - H, width: W, height: H, transformOrigin: '50% 100%',
      transform: `translateY(${(1 - enter) * 500 + bob}px) rotate(${sway}deg)` }}>
      <svg viewBox="0 0 729 607" width={W} height={H} style={{ overflow: 'visible', filter: 'drop-shadow(0 18px 0 rgba(0,0,0,.25))' }}>
        <defs>
          <mask id={`${id}m`}><rect width={729} height={607} fill="#fff" /><polygon points={HAND} fill="#000" /></mask>
          <clipPath id={`${id}h`}><polygon points={HAND} /></clipPath>
        </defs>
        <polygon points={HAND} fill="#f2f4f7" />
        <path d="M300 520 Q340 500 375 520 L372 607 L300 607 Z" fill="#46506b" />
        {[...Array(11)].map((_, k) => <image key={k} href={staticFile(`mouth/m${String(k).padStart(2, '0')}.png`)} width={729} height={607} mask={`url(#${id}m)`} opacity={k === mouthLvl ? 1 : 0} />)}
        <ellipse cx={330} cy={300} rx={34} ry={18} fill="#ff4d4d" opacity={flush * 0.6} /><ellipse cx={520} cy={300} rx={30} ry={16} fill="#ff4d4d" opacity={flush * 0.6} />
        <Lid cx={377} cy={246} /><Lid cx={490} cy={251} />
        <g transform={`rotate(${hr} 250 600)`}><image href={staticFile('sabetudo.png')} width={729} height={607} clipPath={`url(#${id}h)`} /></g>
        {react === 'sweat' && [0, 1, 2].map(i => { const p = ((t * 0.9 + i / 3) % 1); return <path key={i} d="M0 -22 Q16 0 0 12 Q-16 0 0 -22 Z" transform={`translate(${590 + i * 22} ${150 + p * 120}) scale(${1.2 - p * 0.4})`} fill="#7cc8ff" stroke={INK} strokeWidth={4} opacity={1 - p} />; })}
        {react === 'wow' && [...Array(6)].map((_, i) => { const a = -Math.PI / 2 + (i - 2.5) * 0.35; const r2 = 360 + 20 * Math.sin(t * 10); return <line key={i} x1={433 + Math.cos(a) * 320} y1={250 + Math.sin(a) * 320} x2={433 + Math.cos(a) * r2} y2={250 + Math.sin(a) * r2} stroke="#ffd23f" strokeWidth={12} strokeLinecap="round" />; })}
      </svg>
    </div>);
};
export const Corner = p => <Sabetudo x={850} y={1975} s={0.64} {...p} />;

// Sr. SabeTudo atrás da escotilha do minissubmarino (a arte não muda: só fica recortada pelo vidro redondo)
export const Port = ({ cx = 540, cy = 760, r = 300, react, talk = true, light = 1, warm = 1, reflect, wave = 0, tilt = 0 }) => {
  const t = useT(); const s = (2 * r * 1.1) / 729;
  return (
    <>
      <div style={{ position: 'absolute', left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: '50%', overflow: 'hidden',
        background: `radial-gradient(circle at 50% 35%, ${warm ? '#ffe2a8' : '#bfe6ff'}, ${warm ? '#c98a3d' : '#3d7fa8'} 62%, ${warm ? '#4a2c12' : '#0d2a40'})` }}>
        <svg width={2 * r} height={2 * r} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[...Array(5)].map((_, i) => <line key={i} x1={0} y1={r * 0.3 + i * r * 0.36} x2={2 * r} y2={r * 0.3 + i * r * 0.36} stroke="#00000022" strokeWidth={6} />)}
          <circle cx={r * 1.62} cy={r * 0.5} r={r * 0.07} fill="#ff5a5a" opacity={0.5 + 0.5 * Math.sin(t * 6)} />
          <circle cx={r * 1.62} cy={r * 0.72} r={r * 0.07} fill="#5affb0" opacity={0.6} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, transform: `rotate(${tilt}deg)`, transformOrigin: '50% 60%' }}><Sabetudo x={r - 68.5 * s} y={0.8 * r + 357 * s} s={s} react={react} talk={talk} wave={wave} /></div>
        {light < 1 && <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: 1 - light }} />}
        {reflect}
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 30% 22%, rgba(255,255,255,.38), rgba(255,255,255,0) 32%), linear-gradient(135deg, rgba(160,220,255,.18), rgba(0,40,80,.28))' }} />
      </div>
      <Full>
        <circle cx={cx} cy={cy} r={r + r * 0.09} fill="none" stroke="url(#metalG)" strokeWidth={r * 0.2} />
        <circle cx={cx} cy={cy} r={r + r * 0.19} fill="none" stroke={INK} strokeWidth={7} />
        <circle cx={cx} cy={cy} r={r - 2} fill="none" stroke={INK} strokeWidth={7} />
        {[...Array(12)].map((_, i) => { const a = i / 12 * Math.PI * 2; return <circle key={i} cx={cx + Math.cos(a) * r * 1.09} cy={cy + Math.sin(a) * r * 1.09} r={r * 0.035} fill="#d9e2ec" stroke={INK} strokeWidth={4} />; })}
      </Full>
    </>);
};

// ---------- legendas palavra a palavra (grupos de 3) ----------
export const Captions = () => {
  const t = useCurrentFrame() / FPS;
  const i = CUES.findIndex((c, j) => t >= c.t0 && t < Math.min(c.t1 + 0.3, j < CUES.length - 1 ? CUES[j + 1].t0 : 1e9));
  if (i < 0) return null;
  const cue = CUES[i];
  let k = cue.ws.findIndex(o => o.t > t) - 1; if (k < -1) k = cue.ws.length - 1; if (k === -2) k = cue.ws.length - 1;
  if (k < 0) return null;
  const g = Math.floor(k / 3) * 3; const grp = cue.ws.slice(g, g + 3);
  return (
    <div style={{ position: 'absolute', top: 1035, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 86, lineHeight: 1.1, padding: '0 70px', boxSizing: 'border-box' }}>
      {grp.map((o, j) => {
        const on = g + j <= k; const s = on ? spring({ frame: (t - o.t) * FPS, fps: FPS, config: { damping: 12, stiffness: 220 } }) : 0;
        return <span key={g + j} style={{ display: 'inline-block', margin: '0 11px', color: o.hot ? '#ffd23f' : '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', opacity: on ? 1 : 0, transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 20}px)`, textShadow: `0 8px 0 ${INK}` }}>{o.w}</span>;
      })}
    </div>);
};

// ---------- transições (sempre um instante antes da fala da cena nova) ----------
export const Transition = ({ kind, color = '#ffffff' }) => {
  const t = useCurrentFrame() / FPS;
  if (t > 0.5) return null;
  if (kind === 'flash') return <AbsoluteFill style={{ background: color, opacity: 1 - cl01(t / 0.4) }} />;
  if (kind === 'wipe') return <AbsoluteFill style={{ background: color, transform: `translateX(${-cl01(t / 0.34) * 1080}px)` }} />;
  if (kind === 'ink') return <Full>{[...Array(9)].map((_, i) => <circle key={i} cx={hash(i, 7) * 1080} cy={hash(i, 8) * 1920} r={(520 + hash(i, 9) * 300) * (1 - cl01(t / 0.42))} fill="#02040a" />)}</Full>;
  if (kind === 'sonar') { const u = cl01(t / 0.45); return <><AbsoluteFill style={{ background: color, opacity: 0.55 * (1 - cl01(t / 0.25)) }} /><Full><circle cx={540} cy={900} r={60 + u * 1400} fill="none" stroke={color} strokeWidth={40 * (1 - u)} opacity={1 - u} /></Full></>; }
  // bolhas: uma cortina de bolhas sobe e revela a cena
  const u = cl01(t / 0.5);
  return <Full>{[...Array(40)].map((_, i) => { const y = 2100 - (u * 2600 + hash(i, 3) * 600) + 300; const r = 60 + hash(i, 4) * 120;
    return <g key={i} opacity={1 - u * 0.6}><circle cx={hash(i, 2) * 1080} cy={y} r={r} fill="rgba(210,245,255,0.55)" stroke="#fff" strokeWidth={5} /><circle cx={hash(i, 2) * 1080 - r * 0.35} cy={y - r * 0.35} r={r * 0.22} fill="#fff" /></g>; })}</Full>;
};
