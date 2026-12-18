import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig, staticFile, Easing } from 'remotion';
import TL from './timeline.json';

export const FPS = 30;
export const DUR = TL.dur;
const INK = '#1f2a33';
const FONT = 'Inter, sans-serif';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const lerp = (t, a, b, c, d, ease) => interpolate(t, [a, b], [c, d], { ...clamp, easing: ease || Easing.inOut(Easing.cubic) });

// ---------- helpers ----------
const useT = () => useCurrentFrame() / FPS;
const SceneCtx = React.createContext(0);
const pop = (frame, at, fps = FPS) => spring({ frame: frame - at * fps, fps, config: { damping: 11, stiffness: 160, mass: 0.7 } });

const Pop = ({ at = 0, children, style, from = 0 }) => {
  const f = useCurrentFrame();
  const s = pop(f, at);
  return <div style={{ position: 'absolute', transform: `scale(${from + (1 - from) * s})`, opacity: Math.min(1, s * 3), ...style }}>{children}</div>;
};

const Card = ({ title, value, sub, color = '#e53935', w = 620 }) => (
  <div style={{ width: w, background: '#fff', borderRadius: 34, border: `6px solid ${INK}`, boxShadow: `0 14px 0 ${INK}22`, padding: '26px 30px', textAlign: 'center', fontFamily: FONT }}>
    {title && <div style={{ fontWeight: 900, fontSize: 38, color: INK, letterSpacing: 1, textTransform: 'uppercase' }}>{title}</div>}
    {value && <div style={{ fontWeight: 900, fontSize: 78, color, lineHeight: 1.08, marginTop: 6 }}>{value}</div>}
    {sub && <div style={{ fontWeight: 600, fontSize: 32, color: '#6b6577', marginTop: 8 }}>{sub}</div>}
  </div>
);

const Pill = ({ text, bg = '#1f4fd1', color = '#fff', size = 40 }) => (
  <div style={{ display: 'inline-block', background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: size, padding: '12px 30px', borderRadius: 999, border: `5px solid ${INK}`, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{text}</div>
);

// ---------- backgrounds ----------
const Room = ({ wall = '#e8eef2', wall2 = '#cfdde6', floor = '#d9cfc2', night = false, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${wall}, ${wall2})` }}>
    <svg width={1080} height={1920} style={{ position: 'absolute' }}>
      <rect x={0} y={1420} width={1080} height={500} fill={floor} />
      <rect x={0} y={1412} width={1080} height={16} fill={INK} opacity={0.15} />
      {night && <rect width={1080} height={1920} fill="#0b1640" opacity={0.45} />}
    </svg>
    {children}
  </AbsoluteFill>
);

const Graph = ({ children }) => (
  <AbsoluteFill style={{ background: '#f6f1e6' }}>
    <svg width={1080} height={1920} style={{ position: 'absolute' }}>
      <defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#d9cfbd" strokeWidth="2" /></pattern>
        <radialGradient id="vig"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.18" /></radialGradient></defs>
      <rect width={1080} height={1920} fill="url(#g)" />
      <rect width={1080} height={1920} fill="url(#vig)" />
    </svg>
    {children}
  </AbsoluteFill>
);

// ---------- characters & props ----------
// Sr. SabeTudo: the creator's own artwork, split into layers in SVG (viewBox = the cut-out's pixels, 729x607):
// body, pointing hand (rotates around the wrist), a mouth over the beard that moves with the caption syllables,
// eyelids, and reaction extras (sweat, sleep, nausea, wow, serious).
const HAND = '150,470 185,412 240,393 292,418 332,468 372,520 368,572 332,607 150,607 118,560';
const vowels = w => Math.max(1, (w.match(/[aeiouáéíóúâêôãõà]+/gi) || []).length);
const talkAt = t => {
  const cue = words.find(c => t >= c.t0 && t < c.t1); if (!cue) return 0;
  for (let i = 0; i < cue.ws.length; i++) {
    const o = cue.ws[i], end = i < cue.ws.length - 1 ? cue.ws[i + 1].t : o.t + 0.35;
    if (t >= o.t && t < end) { const u = (t - o.t) / (end - o.t); return Math.abs(Math.sin(Math.PI * vowels(o.w) * Math.min(1, u * 1.15))); }
  }
  return 0;
};
const Sabetudo = ({ x, y, s = 1, pose = 'idle', t0 = 0, flip = false, bubble, hold, react, talk = true }) => {
  const f = useCurrentFrame(); const off = React.useContext(SceneCtx); const T = f / FPS; const t = T - t0;
  const enter = spring({ frame: f - t0 * FPS, fps: FPS, config: { damping: 10, stiffness: 120 } });
  const leave = hold ? spring({ frame: f - (t0 + hold) * FPS, fps: FPS, config: { damping: 14 } }) : 0;
  const bob = Math.sin(t * 3.4) * 10;
  const shake = react === 'serious' ? Math.sin(t * 14) * 3 * Math.max(0, Math.sin(t * 1.2)) : react === 'gag' ? Math.sin(t * 22) * 1.5 : 0;
  const sway = Math.sin(t * 1.7) * (pose === 'wave' ? 5 : 2) + shake;
  const W = 729 * s, H = 607 * s;
  const open = react === 'gag' ? 0 : react === 'sleepy' ? 0.15 + 0.85 * Math.max(0, Math.sin(t * 1.4)) ** 3 : talk ? talkAt(T + off) : 0;
  let hr = Math.sin(t * 4.2) * 3 + open * 7, hx = 0, hy = 0;
  if (pose === 'wave') hr = -18 + Math.sin(t * 9) * 14;
  if (pose === 'down') hr = 14 + Math.sin(t * 6) * 6;
  if (react === 'gag') { const k = Math.min(1, Math.max(0, (t - 0.3) / 0.35)); hx = 170 * k; hy = -150 * k; hr = -25 * k + Math.sin(t * 20) * 2 * k; }
  const blink = (t % 3.3) < 0.13 ? 1 : 0;
  const lid = react === 'sleepy' ? 0.55 + 0.35 * Math.max(0, Math.sin(t * 1.4)) : react === 'gag' ? 0.45 : react === 'serious' ? 0.3 : blink;
  const green = react === 'gag' ? Math.min(1, t / 0.5) : 0;
  const flush = react === 'sweat' ? 0.5 + 0.3 * Math.sin(t * 8) : 0;
  const id = `s${Math.round(x)}_${Math.round(y)}`;
  const mouthLvl = Math.round(Math.min(1, Math.max(0, open)) * 10);
  const Lid = ({ cx, cy }) => <g><clipPath id={`${id}l${cx}`}><circle cx={cx} cy={cy} r={27} /></clipPath>
    <rect clipPath={`url(#${id}l${cx})`} x={cx - 30} y={cy - 28} width={60} height={56 * lid} fill="#f0b996" stroke={INK} strokeWidth={lid > 0.05 ? 4 : 0} /></g>;
  return (
    <div style={{ position: 'absolute', left: x - W / 2, top: y - H, width: W, height: H, transformOrigin: '50% 100%',
      transform: `translateY(${(1 - enter + leave) * 500 + bob}px) rotate(${sway}deg) scale(${flip ? -1 : 1}, 1)` }}>
      <svg viewBox="0 0 729 607" width={W} height={H} style={{ overflow: 'visible', filter: 'drop-shadow(0 18px 0 rgba(0,0,0,.18))' }}>
        <defs>
          <mask id={`${id}m`}><rect width={729} height={607} fill="#fff" /><polygon points={HAND} fill="#000" /></mask>
          <clipPath id={`${id}h`}><polygon points={HAND} /></clipPath>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#5fd16b" stopOpacity="0.8" /><stop offset="1" stopColor="#5fd16b" stopOpacity="0" /></radialGradient>
        </defs>
        <polygon points={HAND} fill="#f2f4f7" />
        <path d="M300 520 Q340 500 375 520 L372 607 L300 607 Z" fill="#46506b" />
        {[...Array(11)].map((_, k) => <image key={k} href={staticFile(`mouth/m${String(k).padStart(2, '0')}.png`)} width={729} height={607} mask={`url(#${id}m)`} opacity={k === mouthLvl ? 1 : 0} />)}
        <ellipse cx={440} cy={290} rx={150} ry={110} fill={`url(#${id}g)`} opacity={green} style={{ mixBlendMode: 'multiply' }} />
        <ellipse cx={330} cy={300} rx={34} ry={18} fill="#ff4d4d" opacity={flush * 0.6} /><ellipse cx={520} cy={300} rx={30} ry={16} fill="#ff4d4d" opacity={flush * 0.6} />

        <Lid cx={377} cy={246} /><Lid cx={490} cy={251} />
        <g transform={`translate(${hx} ${hy}) rotate(${hr} 250 600)`}><image href={staticFile('sabetudo.png')} width={729} height={607} clipPath={`url(#${id}h)`} /></g>
        {react === 'sweat' && [0, 1, 2].map(i => { const p = ((t * 0.9 + i / 3) % 1); return <path key={i} d="M0 -22 Q16 0 0 12 Q-16 0 0 -22 Z" transform={`translate(${590 + i * 22} ${150 + p * 120}) scale(${1.2 - p * 0.4})`} fill="#7cc8ff" stroke={INK} strokeWidth={4} opacity={1 - p} />; })}
        {react === 'sleepy' && [0, 1, 2].map(i => { const p = ((t * 0.5 + i / 3) % 1); return <text key={i} x={600 + p * 80} y={150 - p * 140} fontFamily={FONT} fontWeight={900} fontSize={40 + p * 30} fill="#fff" stroke={INK} strokeWidth={5} paintOrder="stroke" opacity={1 - p}>Z</text>; })}
        {react === 'gag' && [0, 1].map(i => <path key={i} d={`M${570 + i * 40} ${340 + Math.sin(t * 6 + i) * 8} q 15 -14 0 -28 q -15 -14 0 -28`} stroke="#4caf50" strokeWidth={8} fill="none" strokeLinecap="round" opacity={green} />)}
        {react === 'wow' && [...Array(6)].map((_, i) => { const a = -Math.PI / 2 + (i - 2.5) * 0.35; const r2 = 360 + 20 * Math.sin(t * 10); return <line key={i} x1={433 + Math.cos(a) * 320} y1={250 + Math.sin(a) * 320} x2={433 + Math.cos(a) * r2} y2={250 + Math.sin(a) * r2} stroke="#ffd23f" strokeWidth={12} strokeLinecap="round" />; })}
      </svg>
      {bubble && <div style={{ position: 'absolute', left: flip ? 'auto' : W * 0.62, right: flip ? W * 0.62 : 'auto', top: -H * 0.08, transform: `scale(${flip ? -1 : 1},1) scale(${spring({ frame: f - (t0 + 0.4) * FPS, fps: FPS, config: { damping: 9 } })})`,
        transformOrigin: flip ? '100% 100%' : '0 100%', background: '#fff', border: `6px solid ${INK}`, borderRadius: 30, padding: '14px 26px', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: INK, whiteSpace: 'nowrap' }}>{bubble}</div>}
    </div>);
};

// generic can, no real brand
const Can = ({ x = 0, y = 0, s = 1, open = false, inline = false, rot = 0 }) => {
  const g = (
    <g transform={inline ? '' : `translate(${x} ${y}) scale(${s}) rotate(${rot})`}>
      <defs><linearGradient id="cang" x1="0" x2="1"><stop offset="0" stopColor="#c9ced6" /><stop offset="0.35" stopColor="#ffffff" /><stop offset="0.7" stopColor="#e9ecf0" /><stop offset="1" stopColor="#aab1bb" /></linearGradient></defs>
      <rect x={-90} y={-170} width={180} height={340} rx={26} fill="url(#cang)" stroke={INK} strokeWidth={8} />
      <rect x={-80} y={-196} width={160} height={36} rx={14} fill="#b9c0ca" stroke={INK} strokeWidth={7} />
      {open ? <ellipse cx={20} cy={-196} rx={26} ry={9} fill={INK} /> : <rect x={0} y={-206} width={50} height={16} rx={8} fill="#8d96a3" stroke={INK} strokeWidth={5} />}
      <path d="M18 -120 L-34 10 L0 10 L-22 120 L46 -20 L10 -20 L34 -120 Z" fill="#3aa0ff" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <text x={0} y={150} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={INK}>VOLT</text>
      <text x={0} y={-132} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} fill="#3aa0ff" letterSpacing={4}>ULTRA</text>
    </g>);
  if (inline) return g;
  return <svg width={1080} height={1920} style={{ position: 'absolute', overflow: 'visible' }}>{g}</svg>;
};

// ---------- captions: word by word ----------
const words = TL.cues.map(([t0, text], i) => {
  const t1 = i < TL.cues.length - 1 ? TL.cues[i + 1][0] - 0.2 : TL.capEnd;
  const ws = text.split(' ').map(w => ({ w: w.replace(/\*/g, ''), hot: w.includes('*') }));
  const tot = ws.reduce((a, b) => a + b.w.length + 3, 0);
  const span = Math.min(t1 - t0, tot / 13);
  let acc = t0;
  ws.forEach(o => { o.t = acc; acc += (o.w.length + 3) / tot * span; });
  return { t0, t1, ws };
});
const Captions = () => {
  const t = useT();
  const cue = words.find(c => t >= c.t0 && t < c.t1);
  if (!cue) return null;
  let k = cue.ws.findIndex(o => o.t > t) - 1; if (k < -1) k = cue.ws.length - 1; if (k === -2) k = cue.ws.length - 1;
  if (k < 0) return null;
  const g = Math.floor(k / 3) * 3;
  const grp = cue.ws.slice(g, g + 3);
  return (
    <div style={{ position: 'absolute', top: 1000, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 92, lineHeight: 1.1, padding: '0 50px', boxSizing: 'border-box' }}>
      {grp.map((o, i) => {
        const on = g + i <= k;
        const s = on ? spring({ frame: (t - o.t) * FPS, fps: FPS, config: { damping: 12, stiffness: 220 } }) : 0;
        return <span key={g + i} style={{ display: 'inline-block', margin: '0 12px', color: o.hot ? '#ffd23f' : '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', opacity: on ? 1 : 0, transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 20}px)`, textShadow: `0 8px 0 ${INK}` }}>{o.w}</span>;
      })}
    </div>);
};

// ---------- scenes ----------

// ---------- cenas (sonhos) ----------
const cl01 = v => Math.max(0, Math.min(1, v));
const hash = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

const Rays = ({ t, c1, c2, n = 16, cx = 540, cy = 760, op = 0.16 }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    <g transform={`rotate(${t * 14} ${cx} ${cy})`}>
      {[...Array(n)].map((_, i) => <path key={i} d={`M${cx} ${cy} L${cx + 2600} ${cy - 300} L${cx + 2600} ${cy + 300} Z`} fill={i % 2 ? c1 : c2} opacity={op} transform={`rotate(${i * (360 / n)} ${cx} ${cy})`} />)}
    </g>
  </svg>);

const Stars = ({ t, n = 40, h = 1300, color = '#fff' }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    {[...Array(n)].map((_, i) => <circle key={i} cx={hash(i) * 1080} cy={hash(i, 2) * h} r={2 + hash(i, 3) * 4} fill={color} opacity={0.2 + 0.6 * Math.abs(Math.sin(t * (1 + hash(i, 4) * 2) + i))} />)}
  </svg>);

const Show = ({ from, to = 1e9, children, style }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < from || t >= to) return null;
  const s = pop(f, from); const out = cl01((to - t) / 0.25);
  return <div style={{ position: 'absolute', transform: `scale(${s * (0.6 + 0.4 * out)})`, opacity: Math.min(1, s * 3) * out, ...style }}>{children}</div>;
};

const starPts = (R, r) => [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r : R; return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`; }).join(' ');

const ICON = {
  castle: () => <g>
    <rect x={-34} y={-10} width={68} height={44} fill="#b388ff" stroke={INK} strokeWidth={5} />
    <rect x={-48} y={-30} width={24} height={64} fill="#9c6bff" stroke={INK} strokeWidth={5} />
    <rect x={24} y={-30} width={24} height={64} fill="#9c6bff" stroke={INK} strokeWidth={5} />
    <path d="M-52 -30 L-36 -56 L-20 -30 Z M20 -30 L36 -56 L52 -30 Z" fill="#ff5c8a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-10} y={10} width={20} height={24} rx={10} fill={INK} />
  </g>,
  fish: () => <g>
    <path d="M28 0 L54 -24 L54 24 Z" fill="#ff9f1c" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M-46 0 Q-8 -36 32 0 Q-8 36 -46 0 Z" fill="#ffbf47" stroke={INK} strokeWidth={5} />
    <circle cx={-24} cy={-6} r={5} fill={INK} />
  </g>,
  star: () => <polygon points={starPts(48, 21)} fill="#ffd23f" stroke={INK} strokeWidth={5} strokeLinejoin="round" />,
  moon: () => <path d="M12 -46 A46 46 0 1 0 12 46 A36 36 0 1 1 12 -46 Z" fill="#ffe066" stroke={INK} strokeWidth={5} />,
  balloon: () => <g>
    <path d="M0 34 Q-8 50 4 64" stroke={INK} strokeWidth={4} fill="none" />
    <ellipse cx={0} cy={-6} rx={32} ry={40} fill="#ff4d6d" stroke={INK} strokeWidth={5} />
    <ellipse cx={-10} cy={-20} rx={7} ry={11} fill="#fff" opacity={0.7} />
  </g>,
  rainbow: () => <g>
    {['#ff4d6d', '#ffd23f', '#2ec4b6'].map((c, i) => <path key={i} d={`M${-48 + i * 13} 18 A${48 - i * 13} ${48 - i * 13} 0 0 1 ${48 - i * 13} 18`} stroke={c} strokeWidth={13} fill="none" />)}
    <circle cx={-44} cy={22} r={13} fill="#fff" stroke={INK} strokeWidth={4} /><circle cx={44} cy={22} r={13} fill="#fff" stroke={INK} strokeWidth={4} />
  </g>,
};

const Particles = ({ x, y, k, seed = 1, n = 18, spread = 150, size = 12 }) => (k <= 0 || k >= 1) ? null : (
  <g>{[...Array(n)].map((_, i) => { const a = hash(i, seed) * Math.PI * 2; const d = k * (50 + hash(i, seed + 7) * spread);
    return <rect key={i} x={x + Math.cos(a) * d - size / 2} y={y + Math.sin(a) * d - size / 2 - k * 80} width={size} height={size} rx={3}
      fill={i % 3 === 0 ? '#ffd23f' : i % 3 === 1 ? '#fff' : '#b388ff'} opacity={1 - k} transform={`rotate(${k * 180 + i * 20} ${x} ${y})`} />; })}</g>);

// um sonho dentro de uma bolha: surge, flutua e se desfaz em partículas
const Dream = ({ kind, x, y, r = 70, t, f, appear = 0, gone = 1e9, color = '#fff' }) => {
  const s = pop(f, appear);
  if (t < appear) return null;
  const k = cl01((t - gone) / 0.9);
  const fy = y + Math.sin(t * 1.7 + x * 0.013) * 14;
  const jit = k > 0 && k < 1 ? Math.sin(t * 95) * 8 : 0;
  return <g>
    {k < 1 && <g transform={`translate(${x + jit} ${fy}) scale(${s * (1 + 0.25 * k)})`} opacity={1 - k}>
      <circle r={r} fill={color} stroke={INK} strokeWidth={7} />
      <g transform={`scale(${r / 70})`}>{ICON[kind]()}</g>
    </g>}
    <Particles x={x} y={fy} k={k} seed={x + y} />
  </g>;
};

const Scene = ({ bg, children, len, t, zoom = 0.04 }) => (
  <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + zoom * cl01(t / Math.max(len, 1))})`, transformOrigin: '50% 45%' }}>{children}</div>
  </AbsoluteFill>);

// ---------- 1. gancho: acorda assustado e o sonho some ----------
const Hook = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const jump = t > 0.9 && t < 1.5 ? Math.sin((t - 0.9) / 0.6 * Math.PI) * 90 : 0;
  const look = t > 1.6 && t < 3.6 ? Math.floor((t - 1.6) / 0.5) % 2 === 0 : false;
  const react = t < 0.9 ? 'sleepy' : t < 2.2 ? 'wow' : t > 8.2 ? 'sweat' : undefined;
  const ring = t < 1.8;
  const titleS = pop(f, 0.35);
  const shake = t > 0.5 && t < 1.1 ? Math.sin(t * 60) * 10 : 0;
  const into = lerp(t, len - 0.8, len, 1, 4.5, Easing.in(Easing.cubic));
  const dreams = [['castle', 190, 590, '#efe3ff', 2.4, 4.9], ['fish', 420, 540, '#ffe8d1', 2.7, 5.6], ['star', 660, 560, '#fff6c7', 3.0, 6.3],
    ['balloon', 890, 610, '#ffe0e6', 3.3, 7.0], ['rainbow', 300, 840, '#dcf6ff', 3.6, 7.5], ['moon', 780, 850, '#fffbe3', 3.9, 8.0]];
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#140f3d, #3d1a7a 60%, #6a2a9c)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${into})`, transformOrigin: '600px 1420px' }}>
        <Rays t={t} c1="#7c4dff" c2="#ff5c8a" op={0.12} />
        <Stars t={t} />
        <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          <g transform={`translate(${230 - lerp(t, 1.9, 2.4, 0, 560)} 700) rotate(${ring ? Math.sin(t * 70) * 10 : 0})`}>
            <circle cx={-62} cy={-80} r={34} fill="#ffd23f" stroke={INK} strokeWidth={7} />
            <circle cx={62} cy={-80} r={34} fill="#ffd23f" stroke={INK} strokeWidth={7} />
            <path d="M-60 80 L-82 116 M60 80 L82 116" stroke={INK} strokeWidth={12} strokeLinecap="round" />
            <circle r={100} fill="#ff4d6d" stroke={INK} strokeWidth={8} />
            <circle r={78} fill="#fff" stroke={INK} strokeWidth={5} />
            <line x1={0} y1={0} x2={0} y2={-55} stroke={INK} strokeWidth={9} strokeLinecap="round" />
            <line x1={0} y1={0} x2={40} y2={10} stroke={INK} strokeWidth={9} strokeLinecap="round" />
            {ring && [0, 1, 2].map(i => <path key={i} d={`M${-150 - i * 26} ${-44 - i * 10} q -22 44 0 88 M${150 + i * 26} ${-44 - i * 10} q 22 44 0 88`} stroke="#ffd23f" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(t * 40 + i)} />)}
          </g>
          {dreams.map(([k, x, y, c, a, g]) => <Dream key={k} kind={k} x={x} y={y} t={t} f={f} appear={a} gone={g} color={c} />)}
        </svg>
        {ring && <Pop at={0.1} style={{ left: 360, top: 600 }}><Pill text="Triiim!" bg="#ffd23f" color={INK} size={50} /></Pop>}
        <Pop at={0.15} style={{ left: 115, top: 150 }}><Pill text="por que você esquece seus" bg="#fff" color={INK} size={46} /></Pop>
        <div style={{ position: 'absolute', left: 0, width: 1080, top: 250, textAlign: 'center', transform: `translateX(${shake}px) scale(${0.2 + 0.8 * Math.min(1.08, titleS)})`, fontFamily: FONT, fontWeight: 900, fontSize: 176, lineHeight: 1, color: '#ffd23f', WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 16px 0 ${INK}`, opacity: titleS > 0.01 ? 1 : 0 }}>SONHOS?</div>
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-jump}px)` }}>
          <Sabetudo x={540} y={1760} s={0.9} pose={t > 4.5 ? 'point' : 'idle'} flip={look} react={react} t0={-1} />
        </div>
        <Pop at={8.3} style={{ left: 120, top: 1290 }}><Pill text="???" bg="#fff" color={INK} size={64} /></Pop>
      </div>
      <AbsoluteFill style={{ background: '#ffd6f0', opacity: lerp(t, len - 0.35, len, 0, 1) }} />
    </AbsoluteFill>);
};

// ---------- 2. o cérebro durante o sono ----------
const BRAIN = [[400, 650, 150], [560, 600, 170], [710, 650, 150], [470, 770, 140], [650, 775, 140], [780, 745, 105], [320, 745, 105]];
const FOLDS = ['M330 690 Q380 640 430 690 Q480 740 530 690', 'M450 560 Q520 520 590 570 Q650 610 700 560', 'M600 680 Q650 640 720 680 Q770 710 820 680',
  'M380 800 Q440 760 500 800 Q560 840 620 800', 'M650 840 Q710 805 770 830', 'M540 470 Q565 600 545 740', 'M300 760 Q330 720 370 760'];
const Cerebro = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const rem = t > 5.35;
  const gE = rem ? 0.55 + 0.45 * Math.abs(Math.sin(t * 5)) : 0.18 + 0.1 * Math.sin(t * 3);
  const gI = rem ? 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + 1.3)) : 0.18 + 0.1 * Math.sin(t * 3 + 1);
  const zoomIn = lerp(t, 0, 0.9, 1.7, 1, Easing.out(Easing.cubic));
  const orbit = ['castle', 'fish', 'star', 'moon'].map((k, i) => { const a = t * 0.7 + i * Math.PI / 2; return { k, x: 540 + Math.cos(a) * 450, y: 690 + Math.sin(a) * 250, front: Math.sin(a) > 0, appear: 5.6 + i * 0.35 }; });
  const wave = [...Array(61)].map((_, i) => { const x = 70 + i * 11; const y = 1350 + Math.sin(x * 0.05 + t * 8) * (rem ? 34 : 14) + (rem ? Math.sin(x * 0.17 + t * 15) * 18 : 0); return `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`; }).join(' ');
  return (
    <Scene bg="radial-gradient(circle at 50% 38%, #3b1f8f, #120a33 78%)" len={len} t={t}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${zoomIn})`, transformOrigin: '540px 700px' }}>
        <Rays t={t} c1="#ff5c8a" c2="#00e5ff" op={0.1} cy={700} />
        <Stars t={t} n={30} />
        <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs>
            <radialGradient id="gE"><stop offset="0" stopColor="#ff2d55" stopOpacity="0.95" /><stop offset="1" stopColor="#ff2d55" stopOpacity="0" /></radialGradient>
            <radialGradient id="gI"><stop offset="0" stopColor="#00e5ff" stopOpacity="0.95" /><stop offset="1" stopColor="#00e5ff" stopOpacity="0" /></radialGradient>
          </defs>
          {orbit.filter(o => !o.front).map(o => <Dream key={o.k} kind={o.k} x={o.x} y={o.y} r={50} t={t} f={f} appear={o.appear} />)}
          <path d="M600 840 Q610 900 640 960" stroke={INK} strokeWidth={72} strokeLinecap="round" fill="none" />
          <path d="M600 840 Q610 900 640 960" stroke="#ff9ec2" strokeWidth={46} strokeLinecap="round" fill="none" />
          {BRAIN.map(([x, y, r], i) => <circle key={'o' + i} cx={x} cy={y} r={r} fill={INK} stroke={INK} strokeWidth={26} />)}
          {BRAIN.map(([x, y, r], i) => <circle key={'f' + i} cx={x} cy={y} r={r} fill="#ff9ec2" />)}
          {FOLDS.map((d, i) => <path key={i} d={d} stroke="#e0679a" strokeWidth={10} fill="none" strokeLinecap="round" />)}
          <circle cx={590} cy={790} r={160} fill="url(#gE)" opacity={gE} />
          <circle cx={760} cy={680} r={175} fill="url(#gI)" opacity={gI} />
          {rem && [...Array(10)].map((_, i) => { const a = hash(i, 3) * 6.28; const d = 120 + ((t * 120 + i * 37) % 120);
            return <circle key={i} cx={(i % 2 ? 760 : 590) + Math.cos(a) * d} cy={(i % 2 ? 680 : 790) + Math.sin(a) * d} r={6} fill={i % 2 ? '#7ff6ff' : '#ff8fab'} opacity={1 - ((t * 120 + i * 37) % 120) / 120} />; })}
          {orbit.filter(o => o.front).map(o => <Dream key={o.k} kind={o.k} x={o.x} y={o.y} r={50} t={t} f={f} appear={o.appear} />)}
          <path d={wave} stroke="#7ff6ff" strokeWidth={8} fill="none" strokeLinejoin="round" />
        </svg>
        <Show from={0.4} to={5.25} style={{ left: 150, top: 150 }}><Card title="Enquanto você sonha" value="cérebro ativo" color="#7c4dff" sub="trabalhando de outro jeito" w={780} /></Show>
        <Show from={5.35} style={{ left: 130, top: 150 }}><Card title="Durante o" value="sono REM" color="#ff2d55" sub="emoções e imagens a mil" w={820} /></Show>
        <Pop at={6.8} style={{ left: 70, top: 870 }}><Pill text="emoções" bg="#ff2d55" color="#fff" size={44} /></Pop>
        <Pop at={7.6} style={{ left: 700, top: 870 }}><Pill text="imagens" bg="#00c2d6" color="#fff" size={44} /></Pop>
        <Pop at={0.9} style={{ left: 70, top: 1430 }}><Pill text={rem ? 'REM' : 'sono'} bg="#7ff6ff" color={INK} size={38} /></Pop>
      </div>
      <div style={{ position: 'absolute', left: 700, top: 1290, width: 330, height: 330, borderRadius: '50%', overflow: 'hidden', border: `8px solid ${INK}`, background: 'radial-gradient(#3d1a7a, #140f3d)' }}>
        <Sabetudo x={130} y={410} s={0.58} react="sleepy" t0={-1} />
      </div>
    </Scene>);
};

// ---------- 3. por que você esquece ----------
const Frame = ({ kind, x, y, t, f, appear, gone, color }) => {
  const s = pop(f, appear); const k = cl01((t - gone) / 1.0);
  if (t < appear) return null;
  const jit = k > 0 && k < 1 ? Math.sin(t * 90) * 7 : 0;
  return <g>
    {k < 1 && <g transform={`translate(${x + jit} ${y}) scale(${s * (1 + 0.15 * k)})`} opacity={1 - k}>
      <rect x={-100} y={-85} width={200} height={170} rx={16} fill={color} stroke={INK} strokeWidth={7} />
      <g transform="scale(1.15)">{ICON[kind]()}</g>
    </g>}
    <Particles x={x} y={y} k={k} seed={x} n={22} spread={170} />
  </g>;
};
const Memoria = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const fail = t > 7.45;
  const drift = -t * 10;
  const frames = [['castle', 170, '#efe3ff', 0.3, 7.8], ['fish', 400, '#ffe8d1', 0.5, 8.6], ['rainbow', 630, '#dcf6ff', 0.7, 9.4], ['star', 860, '#fff6c7', 0.9, 11.5]];
  const prog = fail ? lerp(t, 7.45, 8.2, 0.45, 0.06) : lerp(t, 1.4, 7.3, 0, 0.45);
  const sleepy = t < 11.2;
  return (
    <Scene bg="linear-gradient(#0b3a5c, #2a1b6b 55%, #3d1a7a)" len={len} t={t}>
      <Rays t={t} c1="#00e5ff" c2="#7c4dff" op={0.1} cy={600} />
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={-20} y={438} width={1120} height={254} fill="#151528" />
        {[...Array(18)].map((_, i) => <g key={i}><rect x={((i * 64 + drift * 3) % 1152 + 1152) % 1152 - 40} y={448} width={30} height={16} rx={5} fill="#fff" opacity={0.75} />
          <rect x={((i * 64 + drift * 3) % 1152 + 1152) % 1152 - 40} y={666} width={30} height={16} rx={5} fill="#fff" opacity={0.75} /></g>)}
        {frames.map(([k, x, c, a, g]) => <g key={k}>
          <line x1={x + drift} y1={692} x2={540 + (x - 540) * 0.35} y2={812} stroke={fail ? '#ff2d55' : '#2ec4b6'} strokeWidth={8} strokeDasharray="14 12" strokeDashoffset={-t * 40} opacity={t > a + 0.6 ? 1 : 0} />
          {fail && t > a + 0.6 && <g transform={`translate(${(x + drift + 540 + (x - 540) * 0.35) / 2} 752)`}><path d="M-16 -16 L16 16 M16 -16 L-16 16" stroke="#ff2d55" strokeWidth={9} strokeLinecap="round" /></g>}
          {!fail && t > a + 0.6 && <circle cx={x + drift + ((540 + (x - 540) * 0.35) - (x + drift)) * (((t * 0.9 + a) % 1))} cy={692 + 120 * ((t * 0.9 + a) % 1)} r={9} fill="#7ff6ff" />}
        </g>)}
        {frames.map(([k, x, c, a, g]) => <Frame key={k} kind={k} x={x + drift} y={565} t={t} f={f} appear={a} gone={g} color={c} />)}
        <g transform={`translate(0 ${fail && t < 8.0 ? Math.sin(t * 70) * 6 : 0})`}>
          <rect x={290} y={812} width={500} height={150} rx={26} fill="#fff" stroke={fail ? '#ff2d55' : INK} strokeWidth={8} />
          <text x={540} y={862} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill={INK}>MEMÓRIA</text>
          <rect x={330} y={890} width={420} height={44} rx={22} fill="#e6e6f0" stroke={INK} strokeWidth={4} />
          <rect x={332} y={892} width={Math.max(0, 416 * prog)} height={40} rx={20} fill={fail ? '#ff2d55' : '#2ec4b6'} />
          <text x={540} y={922} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={INK}>{fail ? 'não salvo ✕' : 'salvando...'}</text>
        </g>
        <g transform="translate(190 1430)">
          <circle r={95} fill="#fff" stroke={INK} strokeWidth={9} />
          <line x1={0} y1={0} x2={0} y2={-70} stroke={INK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${Math.floor(t) * 30})`} />
          <line x1={0} y1={0} x2={38} y2={0} stroke={INK} strokeWidth={10} strokeLinecap="round" />
          <circle r={9} fill={INK} />
        </g>
      </svg>
      <Show from={0.3} to={7.35} style={{ left: 150, top: 150 }}><Card title="Durante o sono" value="memória" color="#7c4dff" sub="se forma de outro jeito" w={780} /></Show>
      <Show from={7.45} style={{ left: 130, top: 150 }}><Card title="Muitos sonhos" value="não são salvos" color="#ff2d55" sub="não viram lembranças duradouras" w={820} /></Show>
      <Show from={11.4} style={{ left: 330, top: 1380 }}><Pill text="detalhes somem!" bg="#ffd23f" color={INK} size={40} /></Show>
      <Sabetudo x={880} y={1800} s={0.58} flip react={sleepy ? 'sleepy' : 'sweat'} pose="idle" t0={-1} />
    </Scene>);
};

// ---------- 4. como lembrar mais dos sonhos ----------
const scribble = (x0, x1, y, seed) => { let d = `M${x0} ${y}`; const n = 16; for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; const yy = y + Math.sin(i * 1.9 + seed) * 8 + (i % 2 ? -5 : 5); d += ` L${x.toFixed(1)} ${yy.toFixed(1)}`; } return d; };
const LINES = [[235, 505, 560], [235, 490, 625], [235, 505, 690], [235, 470, 755], [575, 845, 560], [575, 830, 625], [575, 845, 690], [575, 800, 755]];
const Caderno = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const W0 = 2.6, STEP = 0.85;
  const cur = Math.floor((t - W0) / STEP);
  const p = i => cl01((t - W0 - i * STEP) / STEP);
  const writing = t > W0 && cur < LINES.length;
  const pen = writing ? LINES[cur] : null;
  const back = [['castle', 150, 480, '#efe3ff', 3.4], ['fish', 930, 480, '#ffe8d1', 5.0], ['star', 150, 920, '#fff6c7', 7.9], ['moon', 930, 920, '#fffbe3', 8.8]];
  return (
    <Scene bg="linear-gradient(160deg, #ffb703, #ff7a59 70%, #ff4d8d)" len={len} t={t}>
      <Rays t={t} c1="#fff3b0" c2="#ffd23f" op={0.18} cy={700} />
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g transform={`rotate(${Math.sin(t * 1.2) * 1.2} 540 700)`}>
          <rect x={190} y={470} width={700} height={460} rx={26} fill="#3d5a80" stroke={INK} strokeWidth={8} />
          <rect x={205} y={482} width={330} height={436} rx={14} fill="#fffdf5" stroke={INK} strokeWidth={5} />
          <rect x={545} y={482} width={330} height={436} rx={14} fill="#fffdf5" stroke={INK} strokeWidth={5} />
          {LINES.map(([a, b, y], i) => <line key={'g' + i} x1={a} y1={y + 18} x2={a + 270} y2={y + 18} stroke="#c9d6ea" strokeWidth={3} />)}
          {LINES.map(([a, b, y], i) => p(i) > 0 && <path key={i} d={scribble(a, b, y, i)} pathLength={1} stroke="#3a3a8c" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - p(i)} />)}
          {pen && <g transform={`translate(${pen[0] + (pen[1] - pen[0]) * p(cur)} ${pen[2] + Math.sin(t * 30) * 4}) rotate(-35)`}>
            <rect x={-9} y={-104} width={18} height={90} fill="#ffd23f" stroke={INK} strokeWidth={4} />
            <rect x={-9} y={-118} width={18} height={16} fill="#ff8fab" stroke={INK} strokeWidth={4} />
            <path d="M-9 -14 L9 -14 L0 6 Z" fill="#f4c27a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          </g>}
        </g>
        {back.map(([k, x, y, c, a]) => <g key={k}>
          <Dream kind={k} x={x} y={y} r={62} t={t} f={f} appear={a} color={c} />
          {[...Array(8)].map((_, i) => { const kk = cl01((t - a) / 0.6); const ang = i / 8 * 6.28; return kk > 0 && kk < 1 && <line key={i} x1={x + Math.cos(ang) * (70 + kk * 30)} y1={y + Math.sin(ang) * (70 + kk * 30)} x2={x + Math.cos(ang) * (90 + kk * 70)} y2={y + Math.sin(ang) * (90 + kk * 70)} stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={1 - kk} />; })}
        </g>)}
      </svg>
      <Show from={0.3} to={2.2} style={{ left: 130, top: 150 }}><Card title="Quer" value="lembrar melhor?" color="#7c4dff" w={820} /></Show>
      <Show from={2.3} style={{ left: 150, top: 150 }}><Card title="Ao acordar" value="anote tudo!" color="#00a896" sub="na hora, antes de levantar" w={780} /></Show>
      <Show from={2.6} style={{ left: 50, top: 1260 }}><Pill text="1 · fique quieto" bg="#fff" color={INK} size={38} /></Show>
      <Show from={4.4} style={{ left: 50, top: 1360 }}><Pill text="2 · anote tudo" bg="#fff" color={INK} size={38} /></Show>
      <Show from={7.8} style={{ left: 50, top: 1460 }}><Pill text="3 · detalhes ajudam" bg="#ffd23f" color={INK} size={38} /></Show>
      <Sabetudo x={870} y={1800} s={0.62} flip pose={t > 2.3 && t < 9.6 ? 'down' : 'point'} t0={-1} />
    </Scene>);
};

// ---------- 5. conclusão e interação ----------
const Cloud = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[[-60, 10, 50], [0, -15, 65], [60, 10, 50], [0, 25, 50]].map(([a, b, r], i) => <circle key={'o' + i} cx={a} cy={b} r={r} fill={INK} stroke={INK} strokeWidth={14} />)}
    {[[-60, 10, 50], [0, -15, 65], [60, 10, 50], [0, 25, 50]].map(([a, b, r], i) => <circle key={'f' + i} cx={a} cy={b} r={r} fill="#fff" />)}
  </g>);
const Final = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const dim = lerp(t, 5.9, 6.4, 1, 0.3);
  const vote = t < 7.5 ? -1 : t < 8.7 ? 0 : t < 9.9 ? 1 : Math.floor((t - 9.9) / 0.9) % 2;
  const sea = [...Array(28)].map((_, i) => `L${i * 40} ${(185 + Math.sin(i * 0.8 + t * 2.2) * 16).toFixed(1)}`).join(' ');
  const bounce = Math.abs(Math.sin(t * 5)) * 34;
  return (
    <Scene bg="linear-gradient(#ff9ad5, #a77bff 45%, #3a7bff)" len={len} t={t} zoom={0.03}>
      <Rays t={t} c1="#fff" c2="#ffd23f" op={0.12} cy={650} />
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g opacity={dim}>
          <path d={`M0 0 L1080 0 L1080 190 ${sea} L0 190 Z`} fill="#29b6f6" stroke={INK} strokeWidth={7} />
          {[0, 1, 2].map(i => <g key={i} transform={`translate(${((t * 90 + i * 420) % 1300) - 110} 95) scale(0.8 -0.8)`}>{ICON.fish()}</g>)}
          <g transform={`translate(260 ${640 + Math.sin(t * 1.5) * 18}) scale(${pop(f, 0.4)})`}>
            <path d="M-175 40 L175 40 L70 175 L-45 155 Z" fill="#8d6e63" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            <rect x={-180} y={22} width={360} height={26} rx={12} fill="#66bb6a" stroke={INK} strokeWidth={6} />
            {[[-150, 120, '#ffd166'], [-78, 190, '#06d6a0'], [8, 150, '#118ab2'], [88, 95, '#ef476f']].map(([x, h, c], i) => <g key={i}>
              <rect x={x} y={22 - h} width={66} height={h} fill={c} stroke={INK} strokeWidth={6} />
              {[...Array(Math.floor(h / 40))].map((_, j) => <rect key={j} x={x + 14} y={22 - h + 14 + j * 40} width={14} height={16} fill="#fff" opacity={0.85} />)}
            </g>)}
          </g>
          {[...Array(7)].map((_, i) => { const s = pop(f, 0.8 + i * 0.12); return <rect key={i} x={600 + i * 52} y={950 - i * 72} width={120} height={28} rx={8} fill="#fff" stroke={INK} strokeWidth={6} transform={`scale(${s})`} style={{ transformOrigin: `${660 + i * 52}px ${964 - i * 72}px` }} />; })}
          <Cloud x={960 + Math.sin(t) * 10} y={420} s={pop(f, 1.7)} />
          <Cloud x={150 + Math.sin(t * 0.8) * 14} y={330} s={0.7 * pop(f, 1.2)} />
          {[...Array(18)].map((_, i) => <polygon key={i} points={starPts(14, 6)} fill="#fff" transform={`translate(${hash(i, 9) * 1080} ${220 + hash(i, 5) * 760}) scale(${0.5 + Math.abs(Math.sin(t * 3 + i))})`} />)}
        </g>
      </svg>
      <Show from={6.2} style={{ left: 120, top: 430 }}>
        <div style={{ width: 840, background: '#fff', border: `7px solid ${INK}`, borderRadius: 36, padding: '28px 36px', boxShadow: `0 16px 0 ${INK}33`, fontFamily: FONT }}>
          <div style={{ textAlign: 'center', marginBottom: 18 }}><Pill text="E você?" bg="#ffd23f" color={INK} size={60} /></div>
          {['lembro dos meus sonhos', 'esqueço tudo ao acordar'].map((o, i) => <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 22, margin: '14px 0', fontWeight: 900, fontSize: 42, color: INK, textTransform: 'uppercase' }}>
            <div style={{ width: 58, height: 58, borderRadius: 14, border: `6px solid ${INK}`, background: vote === i ? '#2ec4b6' : '#fff', color: '#fff', fontSize: 44, lineHeight: '50px', textAlign: 'center', transform: `scale(${vote === i ? 1.12 : 1})` }}>{vote === i ? '✓' : ''}</div>{o}</div>)}
        </div>
      </Show>
      <Show from={10.95} style={{ left: 150, top: 820 }}><Pill text="comente o próximo tema!" bg="#ff2d55" color="#fff" size={44} /></Show>
      {t > 10.95 && <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g transform={`translate(985 ${1230 + bounce})`}><path d="M-26 -70 L26 -70 L26 0 L52 0 L0 60 L-52 0 L-26 0 Z" fill="#ffd23f" stroke={INK} strokeWidth={7} strokeLinejoin="round" /></g>
      </svg>}
      <Sabetudo x={540} y={1790} s={0.95} pose="point" react={t > 6.2 && t < 7.0 ? 'wow' : undefined} t0={-1} />
    </Scene>);
};

// ---------- tela final ----------
const End = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const ring = (t * 0.9) % 1;
  const s = pop(f, 0.1);
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #2b4fd1, #0b1a52 80%)" len={len} t={t}>
      <Rays t={t} c1="#ffd23f" c2="#2ec4b6" op={0.16} cy={1000} />
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        <circle cx={540} cy={1200} r={260 + ring * 320} fill="none" stroke="#ffd23f" strokeWidth={10} opacity={1 - ring} />
      </svg>
      <div style={{ position: 'absolute', left: 0, width: 1080, top: 210, textAlign: 'center', transform: `scale(${0.3 + 0.7 * Math.min(1.06, s)})`, fontFamily: FONT, fontWeight: 900, fontSize: 140, lineHeight: 1.02, color: '#ffd23f', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 14px 0 ${INK}` }}>SENHOR<br />SABE TUDO</div>
      <Pop at={0.5} style={{ left: 55, top: 560 }}><Pill text="Qual será a próxima curiosidade?" bg="#fff" color={INK} size={42} /></Pop>
      <Sabetudo x={540} y={1790} s={1.0} pose="point" t0={-1} />
    </Scene>);
};

const SCENES = { hook: Hook, cerebro: Cerebro, memoria: Memoria, caderno: Caderno, final: Final, end: End };
const TR = { cerebro: ['flash', '#ffd6f0'], memoria: ['wipe', '#2ec4b6'], caderno: ['wipe', '#ffd23f'], final: ['wipe', '#ff9ad5'], end: ['wipe', '#ffd23f'] };
const Transition = ({ kind = 'wipe', color = '#ffd23f' }) => {
  const t = useCurrentFrame() / FPS;
  if (t > 0.5) return null;
  if (kind === 'flash') return <AbsoluteFill style={{ background: color, opacity: 1 - cl01(t / 0.45) }} />;
  return <AbsoluteFill style={{ background: color, transform: `translateX(${-cl01(t / 0.38) * 1080}px)` }} />;
};

export const Video = () => {
  const sc = TL.scenes;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {sc.map(([t0, name], i) => {
        const t1 = i < sc.length - 1 ? sc[i + 1][0] : DUR;
        const C = SCENES[name]; const tr = TR[name];
        const from = Math.round(t0 * FPS);
        return <Sequence key={name} from={from} durationInFrames={Math.round(t1 * FPS) - from}>
          <SceneCtx.Provider value={from / FPS}><AbsoluteFill><C len={t1 - t0} />{tr && <Transition kind={tr[0]} color={tr[1]} />}</AbsoluteFill></SceneCtx.Provider>
        </Sequence>;
      })}
      <Captions />
    </AbsoluteFill>);
};
