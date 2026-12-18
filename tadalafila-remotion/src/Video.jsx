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
  const f = useCurrentFrame(); const T = f / FPS; const t = T - t0;
  const enter = spring({ frame: f - t0 * FPS, fps: FPS, config: { damping: 10, stiffness: 120 } });
  const leave = hold ? spring({ frame: f - (t0 + hold) * FPS, fps: FPS, config: { damping: 14 } }) : 0;
  const bob = Math.sin(t * 3.4) * 10;
  const shake = react === 'serious' ? Math.sin(t * 14) * 3 * Math.max(0, Math.sin(t * 1.2)) : react === 'gag' ? Math.sin(t * 22) * 1.5 : 0;
  const sway = Math.sin(t * 1.7) * (pose === 'wave' ? 5 : 2) + shake;
  const W = 729 * s, H = 607 * s;
  const open = react === 'gag' ? 0 : react === 'sleepy' ? 0.15 + 0.85 * Math.max(0, Math.sin(t * 1.4)) ** 3 : talk ? talkAt(T) : 0;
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

// ---------- cenas (tadalafila, versão dinâmica) ----------
const useTT = () => useCurrentFrame() / FPS;
const Rays = ({ t, c1 = '#ffd23f', c2 = '#ff7a3d', n = 16 }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute', transform: `rotate(${t * 18}deg) scale(1.6)`, transformOrigin: '540px 760px' }}>
    {[...Array(n)].map((_, i) => <path key={i} d="M540 760 L1400 0 L1400 200 Z" fill={i % 2 ? c1 : c2} opacity={0.18} transform={`rotate(${i * (360 / n)} 540 760)`} />)}
  </svg>);
const Burst = ({ t0 = 0, t, color = '#fff' }) => {
  const k = Math.max(0, Math.min(1, (t - t0) / 0.6));
  return <svg width={1080} height={1920} style={{ position: 'absolute', opacity: 1 - k }}>
    {[...Array(14)].map((_, i) => { const a = i / 14 * Math.PI * 2; const r = 200 + k * 900;
      return <line key={i} x1={540 + Math.cos(a) * 180} y1={760 + Math.sin(a) * 180} x2={540 + Math.cos(a) * r} y2={760 + Math.sin(a) * r} stroke={color} strokeWidth={14} strokeLinecap="round" />; })}
  </svg>;
};
const Scene = ({ bg, children, len, t }) => {
  const z = 1 + 0.04 * Math.min(1, t / Math.max(len, 1));
  return <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '50% 50%' }}>{children}</div>
  </AbsoluteFill>;
};

const Hook = ({ len }) => {
  const t = useTT(); const f = useCurrentFrame();
  const shake = t > 0.9 && t < 1.6 ? Math.sin(t * 60) * 10 : 0;
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #ff5a36, #7a0f3a 80%)" len={len} t={t}>
      <Rays t={t} />
      <Burst t={t} t0={0.3} color="#ffd23f" />
      <div style={{ position: 'absolute', left: 0, width: 1080, top: 330, transform: `translateX(${shake}px) scale(${0.2 + 0.8 * Math.min(1, pop(f, 0.15))})`, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#ffd23f', WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 16px 0 ${INK}`, lineHeight: 1 }}>TADALAFILA</div>
      <Pop at={1.0} style={{ left: 170, top: 680 }}><Pill text="você já ouviu falar?" bg="#fff" color={INK} size={54} /></Pop>
      <Sabetudo x={540} y={1760} s={0.95} pose="point" t0={0.5} />
    </Scene>);
};

const OQue = ({ len }) => {
  const t = useTT();
  const speed = 80 + 220 * Math.min(1, t / 6);
  const d = 'M190 820 L890 820 L890 1200 L190 1200 Z';
  const beat = 1 + 0.07 * Math.abs(Math.sin(t * Math.PI * 2.4));
  return (
    <Scene bg="linear-gradient(160deg, #00b4a6, #0a4f7a)" len={len} t={t}>
      <Rays t={t} c1="#2ec4b6" c2="#00a6d6" n={12} />
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <path d={d} fill="none" stroke={INK} strokeWidth={60} strokeLinejoin="round" />
        <path d={d} fill="none" stroke="#e63946" strokeWidth={44} strokeLinejoin="round" />
        <path d={d} fill="none" stroke="#fff" strokeWidth={14} strokeDasharray="22 70" strokeDashoffset={-t * speed} strokeLinejoin="round" />
        <g transform={`translate(540 1010) scale(${beat})`}>
          <circle r={70} fill="#ff4d6d" stroke={INK} strokeWidth={8} />
        </g>
        <g transform="translate(540 1420)">
          <circle r={120} fill="#fff" stroke={INK} strokeWidth={10} />
          <line x1={0} y1={0} x2={0} y2={-96} stroke={INK} strokeWidth={14} strokeLinecap="round" transform={`rotate(${t * 240})`} />
          <circle r={10} fill={INK} />
        </g>
      </svg>
      <Pop at={0.3} style={{ left: 170, top: 220 }}><Card title="Efeito" value="fluxo ↑" color="#e63946" sub="mais sangue no local" w={740} /></Pop>
      <Pop at={4.0} style={{ left: 380, top: 1560 }}><Pill text="36 horas!" bg="#ffd23f" color={INK} size={64} /></Pop>
      <Sabetudo x={860} y={1760} s={0.7} pose="point" flip hold={6} t0={2.5} bubble="Atenção!" />
    </Scene>);
};

const Beneficio = ({ len }) => {
  const t = useTT();
  const br = 1 + 0.06 * Math.sin(t * 3.4);
  return (
    <Scene bg="linear-gradient(160deg, #ffd23f, #ff8a3d)" len={len} t={t}>
      <Rays t={t} c1="#fff3b0" c2="#ffb703" n={14} />
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <ellipse cx={360} cy={1180} rx={200} ry={230} fill="#7fd6e8" stroke={INK} strokeWidth={10} transform={`scale(${br})`} style={{ transformOrigin: '360px 1180px' }} />
        <g transform={`translate(640 1220) scale(${1 + 0.1 * Math.sin(t * 4)})`}>
          <circle r={120} fill="#ff4d6d" stroke={INK} strokeWidth={10} />
          <circle r={44} fill="#ffd23f" stroke={INK} strokeWidth={8} />
        </g>
        {[...Array(8)].map((_, i) => <circle key={i} cx={150 + ((i * 130 + t * 60) % 800)} cy={520 + (i * 170) % 500} r={10} fill="#fff" opacity={0.8} />)}
      </svg>
      <Pop at={0.2} style={{ left: 130, top: 240 }}><Card title="Também alivia" value="sintomas urinários" color="#e63946" sub="do aumento benigno da próstata" w={820} /></Pop>
      <Pop at={1.5} style={{ left: 230, top: 1500 }}><Pill text="bexiga" bg="#fff" color={INK} size={46} /></Pop>
      <Pop at={2.3} style={{ left: 540, top: 1500 }}><Pill text="próstata" bg="#fff" color={INK} size={46} /></Pop>
      <Sabetudo x={880} y={1800} s={0.55} pose="point" flip />
    </Scene>);
};

const Efeitos = ({ len }) => {
  const t = useTT();
  const items = ['Dor de cabeça', 'Rubor', 'Nariz entupido', 'Indigestão', 'Dores musculares'];
  const flick = 0.85 + 0.15 * Math.sin(t * 30);
  const drawn = Math.min(1, Math.max(0, (t - 4.5) / 2.5));
  return (
    <Scene bg="radial-gradient(circle at 50% 30%, #ff3d3d, #3b0a14 80%)" len={len} t={t}>
      <Rays t={t} c1="#ff7a3d" c2="#7a0f3a" n={12} />
      {items.map((s, i) => <Pop key={s} at={0.3 + i * 0.6} style={{ left: 80 + (i % 2) * 460, top: 300 + Math.floor(i / 2) * 140 + (i === 4 ? 0 : 0), transform: `rotate(${(i % 2 ? 4 : -4)}deg)` }}><Pill text={s} bg="#ffd23f" color={INK} size={44} /></Pop>)}
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <rect x={110} y={1200} width={860} height={320} rx={36} fill="#fff" stroke={INK} strokeWidth={10} />
        <polyline points="150,1260 420,1260 540,1270 900,1480" fill="none" stroke="#e63946" strokeWidth={16} strokeLinejoin="round" strokeLinecap="round"
          strokeDasharray={1000} strokeDashoffset={1000 * (1 - drawn)} />
      </svg>
      <Pop at={6.0} style={{ left: 260, top: 1120, transform: `scale(${flick})` }}><Pill text="Nitratos ⚠" bg="#e63946" color="#fff" size={62} /></Pop>
      <Sabetudo x={860} y={1800} s={0.5} pose="point" react="serious" flip />
    </Scene>);
};

const Alerta = ({ len }) => {
  const t = useTT();
  const flash = Math.floor(t * 4) % 2 === 0;
  const shake = Math.sin(t * 40) * 8 * Math.max(0, 1 - t / 3);
  return (
    <Scene bg={flash ? 'linear-gradient(#ffb703, #ff5a36)' : 'linear-gradient(#e63946, #3b0a14)'} len={len} t={t}>
      <Rays t={t} c1="#fff" c2="#ffd23f" n={10} />
      <div style={{ position: 'absolute', left: 0, width: 1080, top: 220, transform: `translateX(${shake}px)` }}>
        <Pop at={0.1} style={{ left: 120, top: 0 }}><Card title="Ereção acima de" value="4 horas" color="#e63946" sub="é emergência médica: procure atendimento" w={840} /></Pop>
      </div>
      <Sabetudo x={540} y={1760} s={0.9} pose="idle" react="serious" t0={0} />
    </Scene>);
};

const Cta = ({ len }) => {
  const t = useTT();
  const ring = (t * 0.9) % 1;
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #2b4fd1, #0b1a52 80%)" len={len} t={t}>
      <Rays t={t} c1="#ffd23f" c2="#2ec4b6" n={14} />
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <circle cx={540} cy={1000} r={260 + ring * 300} fill="none" stroke="#ffd23f" strokeWidth={10} opacity={1 - ring} />
      </svg>
      <Sabetudo x={540} y={1800} s={1.1} pose="point" t0={0} />
      <Pop at={0.4} style={{ left: 60, top: 1100, width: 960, textAlign: 'center' }}><Pill text="Siga o Sr. SabeTudo" bg="#ffd23f" color={INK} size={70} /></Pop>
    </Scene>);
};

const SCENES = { hook: Hook, oque: OQue, beneficio: Beneficio, efeitos: Efeitos, alerta: Alerta, cta: Cta };
const Transition = ({ t0 }) => {
  const f = useCurrentFrame() / FPS;
  const k = Math.max(0, Math.min(1, (f - 0) / 0.35));
  return <AbsoluteFill style={{ background: '#ffd23f', transform: `translateX(${(1 - k) * 1080 - 1080}px)`, opacity: f < 0.4 ? 1 : 0 }} />;
};

export const Video = () => {
  const sc = TL.scenes;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {sc.map(([t0, name], i) => {
        const t1 = i < sc.length - 1 ? sc[i + 1][0] : DUR;
        const C = SCENES[name];
        return <Sequence key={name} from={Math.round(t0 * FPS)} durationInFrames={Math.round((t1 - t0) * FPS)}>
          <AbsoluteFill><C len={t1 - t0} /><Transition /></AbsoluteFill></Sequence>;
      })}
      <Captions />
    </AbsoluteFill>);
};
