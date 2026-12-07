import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig, staticFile, Easing } from 'remotion';
import TL from './timeline.json';

export const FPS = 60;
export const DUR = TL.dur;
const INK = '#2a2633';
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
        <image href={staticFile('sabetudo.png')} width={729} height={607} mask={`url(#${id}m)`} />
        <ellipse cx={440} cy={290} rx={150} ry={110} fill={`url(#${id}g)`} opacity={green} style={{ mixBlendMode: 'multiply' }} />
        <ellipse cx={330} cy={300} rx={34} ry={18} fill="#ff4d4d" opacity={flush * 0.6} /><ellipse cx={520} cy={300} rx={30} ry={16} fill="#ff4d4d" opacity={flush * 0.6} />
        <ellipse cx={433} cy={370} rx={72} ry={36} fill="#eef0f3" />
        <path d="M368 352 Q433 330 498 352" stroke="#c9ccd3" strokeWidth={10} fill="none" strokeLinecap="round" />
        {react === 'gag' ? <path d="M395 372 Q410 362 425 372 Q440 382 455 372 Q470 362 478 370" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
          : open < 0.08 ? <path d="M385 362 Q433 392 482 362" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
          : <g><ellipse cx={433} cy={368} rx={36 + 14 * open} ry={6 + 26 * open} fill="#5a1f22" stroke={INK} strokeWidth={6} />
              <rect x={410 - 6 * open} y={366 - 26 * open} width={46 + 12 * open} height={9} rx={3} fill="#fff" />
              <ellipse cx={433} cy={368 + 18 * open} rx={20 + 6 * open} ry={6 * open} fill="#e0707a" /></g>}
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
    <div style={{ position: 'absolute', top: 1650, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 92, lineHeight: 1.1, padding: '0 50px', boxSizing: 'border-box' }}>
      {grp.map((o, i) => {
        const on = g + i <= k;
        const s = on ? spring({ frame: (t - o.t) * FPS, fps: FPS, config: { damping: 12, stiffness: 220 } }) : 0;
        return <span key={g + i} style={{ display: 'inline-block', margin: '0 12px', color: o.hot ? '#ffd23f' : '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', opacity: on ? 1 : 0, transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 20}px)`, textShadow: `0 8px 0 ${INK}` }}>{o.w}</span>;
      })}
    </div>);
};

// ---------- scenes ----------
const Hook = () => {
  const t = useT(); const f = useCurrentFrame();
  const spin = t * 8;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 35%, #2b4fa8, #0f1f55 70%)' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        {[...Array(40)].map((_, i) => <circle key={i} cx={(i * 263) % 1080} cy={(i * 487) % 1300} r={2 + (i % 3)} fill="#fff" opacity={0.3 + 0.4 * Math.abs(Math.sin(t * 2 + i))} />)}
        <ellipse cx={540} cy={1640} rx={330} ry={70} fill="#f2b632" stroke={INK} strokeWidth={8} />
        <ellipse cx={540} cy={1620} rx={330} ry={70} fill="#ffd23f" stroke={INK} strokeWidth={8} />
      </svg>
      <Pop at={0.3} style={{ left: 190, top: 230 }}><Card title="O que acontece no seu corpo quando você toma" w={700} /></Pop>
      <Pop at={1.3} style={{ left: 250, top: 470 }}><Pill text="Energético?" bg="#ffd23f" color={INK} size={84} /></Pop>
      <Sabetudo x={500} y={1640} s={1.25} pose={t > 4.2 ? 'point' : 'wave'} t0={2.0} />
      <Pop at={4.0} style={{ left: 0, top: 0 }}>
        <div style={{ transform: `translate(${lerp(t, 6.5, 8.5, 0, -40)}px, 0) rotate(${Math.sin(t * 2) * 4}deg)` }}><Can x={820} y={760 + Math.sin(t * 2.4) * 14} s={1.05} /></div>
      </Pop>
      <Pop at={7.2} style={{ left: 120, top: 640 }}><Pill text="dentro de você" bg="#1f4fd1" size={36} /></Pop>
    </AbsoluteFill>);
};

const Body = ({ cx = 540, cy = 1000, s = 1, brainGlow = 0 }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute' }}>
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <path d="M-230 600 Q-250 260 -120 210 L120 210 Q250 260 230 600 Z" fill="#e7c9b0" stroke={INK} strokeWidth={8} />
      <rect x={-50} y={150} width={100} height={80} fill="#e7c9b0" stroke={INK} strokeWidth={8} />
      <ellipse cx={0} cy={20} rx={170} ry={190} fill="#e7c9b0" stroke={INK} strokeWidth={8} />
      <circle cx={0} cy={-30} r={115 + brainGlow * 30} fill="#ffd23f" opacity={0.35 * brainGlow} />
      <path d="M-100 -30 Q-110 -120 -20 -125 Q30 -150 80 -110 Q130 -80 105 -20 Q120 30 60 40 Q0 60 -50 35 Q-120 30 -100 -30 Z" fill="#f7a6b8" stroke={INK} strokeWidth={7} />
      <path d="M-60 -80 Q-30 -60 -50 -20 M10 -110 Q-10 -60 30 -30 M60 -80 Q90 -50 70 0" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  </svg>);

const Brain = () => {
  const t = useT();
  const z = lerp(t, 2.5, 6.2, 1, 1.9);
  const dots = [...Array(9)].map((_, i) => { const p = ((t * 0.5 + i / 9) % 1); return [540 + Math.sin(i * 2.1) * 60 * (1 - p), 1580 - p * 680, p]; });
  return (
    <Room>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '540px 900px' }}>
        <Body cx={540} cy={980} s={1} brainGlow={lerp(t, 1, 3, 0, 1)} />
        <svg width={1080} height={1920} style={{ position: 'absolute' }}>
          {dots.map(([x, y, p], i) => <circle key={i} cx={x} cy={y} r={14} fill="#ffd23f" stroke={INK} strokeWidth={5} opacity={p < 0.95 ? 1 : 0} />)}
        </svg>
      </div>
      <Pop at={0.4} style={{ left: 180, top: 170 }}><Card title="Cafeína" value="→ cérebro" color="#1f4fd1" w={720} /></Pop>
      <Sabetudo x={870} y={1610} s={0.52} pose="point" flip hold={3.4} t0={3.0} bubble="Olha só!" />
    </Room>);
};

const Receptor = () => {
  const t = useT();
  const R = [190, 410, 630, 850];
  return (
    <Graph>
      <Pop at={0.2} style={{ left: 140, top: 150 }}><Card title="Adenosina" value="sinal de cansaço" color="#1f4fd1" sub="ela se encaixa nos receptores" w={800} /></Pop>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <rect x={40} y={1010} width={1000} height={240} rx={30} fill="#f7b6c2" stroke={INK} strokeWidth={8} />
        <text x={80} y={1215} fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK}>receptores do cérebro</text>
        {R.map((x, i) => <path key={i} d={`M${x - 60} 1010 V930 Q${x - 60} 900 ${x - 30} 900 V960 H${x + 30} V900 Q${x + 60} 900 ${x + 60} 930 V1010`} fill="#9b7fe0" stroke={INK} strokeWidth={7} />)}
        {R.map((x, i) => {
          const tc = 1.6 + i * 0.55; // caffeine docks
          const yC = lerp(t, tc, tc + 0.5, 520, 930, Easing.out(Easing.back(1.6)));
          const ta = 3.8 + i * 0.3;
          const yA = t < ta ? lerp(t, 0.5, 2.4, 560, 820) : lerp(t, ta, ta + 0.6, 820, 700, Easing.out(Easing.quad));
          const xA = x + 150 * (i % 2 ? 1 : -1) * 0.45 + (t > ta ? Math.sin(t * 6 + i) * 10 : 0);
          return <g key={i}>
            <polygon points={[0, 1, 2, 3, 4, 5].map(k => `${x + 34 * Math.cos(k * Math.PI / 3)},${yC + 34 * Math.sin(k * Math.PI / 3)}`).join(' ')} fill="#ffd23f" stroke={INK} strokeWidth={6} />
            <circle cx={xA} cy={yA} r={30} fill="#5fa8ff" stroke={INK} strokeWidth={6} />
            {t > ta && t < ta + 1.2 && <text x={xA} y={yA - 48} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={48} fill="#e53935">✕</text>}
          </g>;
        })}
        <g transform="translate(120 1340)"><circle r={26} fill="#5fa8ff" stroke={INK} strokeWidth={6} /><text x={46} y={14} fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK}>adenosina</text></g>
        <g transform="translate(560 1340)"><polygon points={[0, 1, 2, 3, 4, 5].map(k => `${30 * Math.cos(k * Math.PI / 3)},${30 * Math.sin(k * Math.PI / 3)}`).join(' ')} fill="#ffd23f" stroke={INK} strokeWidth={6} /><text x={46} y={14} fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK}>cafeína</text></g>
      </svg>
      <Pop at={4.2} style={{ left: 300, top: 560 }}><Pill text="Bloqueado!" bg="#e53935" size={52} /></Pop>
      <Sabetudo x={870} y={1610} s={0.52} pose="point" flip hold={3.4} t0={2.4} bubble="Vaga ocupada!" />
    </Graph>);
};

const Alert = () => {
  const t = useT();
  return (
    <Room wall="#fff4d6" wall2="#ffe3a1" floor="#e2c99a">
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        {[...Array(12)].map((_, i) => { const a = i / 12 * Math.PI * 2 + t * 0.6; return <path key={i} d={`M${540 + Math.cos(a) * 330} ${900 + Math.sin(a) * 330} L${540 + Math.cos(a) * 420} ${900 + Math.sin(a) * 420}`} stroke="#f2b632" strokeWidth={16} strokeLinecap="round" opacity={0.7} />; })}
      </svg>
      <Sabetudo x={560} y={1480} s={1.15} pose="point" bubble="Uau!" react="wow" />
      <Pop at={0.3} style={{ left: 190, top: 170 }}><Card title="Resultado" value="+ alerta" color="#f29f05" sub="mas o cansaço continua lá" w={700} /></Pop>
      <Pop at={2.6} style={{ left: 120, top: 560 }}><div style={{ background: '#fff', border: `6px solid ${INK}`, borderRadius: 24, padding: '18px 26px', fontFamily: FONT, fontWeight: 900, fontSize: 36, color: INK, width: 360 }}>
        CANSAÇO REAL
        <div style={{ height: 30, marginTop: 12, borderRadius: 15, border: `5px solid ${INK}`, background: `linear-gradient(90deg, #8c7ae6 ${lerp(t, 2.8, 5, 20, 85)}%, #eee 0)` }} />
      </div></Pop>
    </Room>);
};

const BEATS = [3, 3.75, 4.45, 5.1, 5.7, 6.25, 6.8, 7.3, 7.8, 8.3, 8.75, 9.2, 9.65, 10.1, 10.55, 11, 11.4, 11.8, 12.25, 12.6, 13, 13.4, 13.8, 14.2, 14.6, 15];
export const HEART_T0 = 30.6;
const Heart = () => {
  const t = useT();
  const last = BEATS.filter(b => b <= t).pop();
  const k = last !== undefined ? Math.exp(-(t - last) * 9) : 0;
  const bpm = Math.round(lerp(t, 4, 12, 72, 96));
  const needle = lerp(t, 4, 12, -70, 40);
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#ffe9ea, #ffc9cf)' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <circle cx={540} cy={920} r={300 + k * 60} fill="#ff6b7a" opacity={0.18 * k} />
        <g transform={`translate(540 920) scale(${1 + k * 0.12})`}>
          <path d="M0 210 C-260 60 -300 -120 -170 -190 C-90 -230 -20 -180 0 -120 C20 -180 90 -230 170 -190 C300 -120 260 60 0 210 Z" fill="#e53935" stroke={INK} strokeWidth={10} />
          <path d="M-150 -130 Q-190 -80 -170 -30" stroke="#fff" strokeWidth={22} strokeLinecap="round" fill="none" opacity={0.6} />
        </g>
        {/* ECG strip */}
        <rect x={60} y={1260} width={960} height={150} rx={24} fill="#fff" stroke={INK} strokeWidth={7} />
        <polyline fill="none" stroke="#e53935" strokeWidth={7} strokeLinejoin="round" points={[...Array(120)].map((_, i) => {
          const x = 80 + i * 7.7; const tt = t - (120 - i) * 0.02; const b = BEATS.filter(q => q <= tt).pop(); const d = b === undefined ? 9 : tt - b;
          const y = d < 0.04 ? -60 * (d / 0.04) : d < 0.08 ? -60 + 100 * ((d - 0.04) / 0.04) : d < 0.12 ? 40 - 40 * ((d - 0.08) / 0.04) : 0; return `${x},${1335 + y}`;
        }).join(' ')} />
      </svg>
      <Pop at={0.3} style={{ left: 160, top: 150 }}><Card title="Não é só o cérebro" sub="o corpo todo sente" color={INK} w={760} /></Pop>
      <Pop at={4.8} style={{ left: 90, top: 1460 }}><Card title="Batimentos" value={`${bpm} bpm`} w={430} /></Pop>
      <Pop at={6.0} style={{ left: 560, top: 1460 }}>
        <div style={{ width: 430, background: '#fff', borderRadius: 34, border: `6px solid ${INK}`, padding: '20px 0', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 38, color: INK }}>PRESSÃO
          <svg width={300} height={120} viewBox="-150 -120 300 130"><path d="M-120 0 A120 120 0 0 1 120 0" stroke="#7bd389" strokeWidth={26} fill="none" /><path d="M40 -113 A120 120 0 0 1 120 0" stroke="#e53935" strokeWidth={26} fill="none" />
            <line x1={0} y1={0} x2={Math.sin(needle * Math.PI / 180) * 100} y2={-Math.cos(needle * Math.PI / 180) * 100} stroke={INK} strokeWidth={9} strokeLinecap="round" /><circle r={12} fill={INK} /></svg></div></Pop>
      <Pop at={4.8} style={{ left: 170, top: 420 }}><Pill text="depende da dose" bg="#1f4fd1" size={38} /></Pop>
      <Pop at={11.8} style={{ left: 200, top: 520 }}><Pill text="⚠ palpitações" bg="#e53935" size={52} /></Pop>
      <Sabetudo x={800} y={1660} s={0.72} pose="point" flip hold={4} t0={11.4} react="sweat" bubble="Acelerou!" />
    </AbsoluteFill>);
};

const Bed = () => {
  const t = useT();
  const h = lerp(t, 0.5, 6, 22, 26) % 24; // 22:00 → 02:00
  const ha = (h % 12) / 12 * 360, ma = (h % 1) * 360;
  return (
    <Room wall="#3d4a7a" wall2="#2a3360" floor="#3b3550" night>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <rect x={640} y={300} width={300} height={360} rx={12} fill="#11183d" stroke={INK} strokeWidth={10} />
        <circle cx={850} cy={390} r={46} fill="#fff6c9" />
        <path d="M790 300 V660 M640 480 H940" stroke={INK} strokeWidth={10} />
        <g transform="translate(250 470)"><circle r={130} fill="#fff" stroke={INK} strokeWidth={10} />
          <line x2={Math.sin(ha * Math.PI / 180) * 70} y2={-Math.cos(ha * Math.PI / 180) * 70} stroke={INK} strokeWidth={12} strokeLinecap="round" />
          <line x2={Math.sin(ma * Math.PI / 180) * 105} y2={-Math.cos(ma * Math.PI / 180) * 105} stroke="#e53935" strokeWidth={7} strokeLinecap="round" /><circle r={12} fill={INK} /></g>
        <rect x={110} y={1180} width={860} height={150} rx={30} fill="#7d9ad6" stroke={INK} strokeWidth={9} />
        <rect x={90} y={1080} width={50} height={360} rx={14} fill="#a77b52" stroke={INK} strokeWidth={8} />
      </svg>
      
      <svg width={1080} height={1920} style={{ position: 'absolute' }}><path d="M110 1230 Q540 1180 970 1230 V1330 H110 Z" fill="#9db6e8" stroke={INK} strokeWidth={9} /></svg>
      <Pop at={1.0} style={{ left: 600, top: 760 }}><Card title="Efeito" value="horas" color="#1f4fd1" sub="a cafeína ainda age" w={420} /></Pop>
      <Pop at={6.0} style={{ left: 130, top: 170 }}><Pill text="02:00 e nada de sono" bg="#ffd23f" color={INK} size={44} /></Pop>
      <Sabetudo x={870} y={1610} s={0.52} pose="point" flip hold={3.4} t0={4.5} react="sleepy" bubble="Ainda acordado?" />
    </Room>);
};

const Cycle = () => {
  const t = useT();
  const nodes = [['sono ruim', 540, 520, '#8c7ae6'], ['cansaço', 830, 1000, '#f29f05'], ['+ 1 lata', 250, 1000, '#3aa0ff']];
  const p = (t * 0.4) % 1;
  return (
    <Graph>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <circle cx={540} cy={830} r={330} fill="none" stroke={INK} strokeWidth={8} strokeDasharray="30 22" strokeDashoffset={-t * 60} opacity={lerp(t, 0.2, 1, 0, 1)} />
        <circle cx={540 + Math.cos(p * Math.PI * 2 - Math.PI / 2) * 330} cy={830 + Math.sin(p * Math.PI * 2 - Math.PI / 2) * 330} r={22} fill="#e53935" stroke={INK} strokeWidth={6} />
      </svg>
      {nodes.map(([n, x, y, c], i) => <Pop key={i} at={0.5 + i * 0.9} style={{ left: x - 170, top: y - 60 }}><div style={{ width: 340, textAlign: 'center' }}><Pill text={n} bg={c} size={46} /></div></Pop>)}
      <Pop at={3.2} style={{ left: 0, top: 0 }}><Can x={540} y={850} s={0.75} rot={Math.sin(t * 3) * 6} /></Pop>
      <Sabetudo x={870} y={1610} s={0.52} pose="point" flip hold={3.4} t0={3.6} react="sleepy" bubble="Ciclo vicioso!" />
    </Graph>);
};

const Sugar = () => {
  const t = useT();
  const cubes = [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]];
  return (
    <Room wall="#e9f6ee" wall2="#cfe9d9" floor="#c9b79c">
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <rect x={60} y={1300} width={960} height={60} rx={14} fill="#a77b52" stroke={INK} strokeWidth={8} />
        {cubes.map(([cx, cy], i) => {
          const ti = 2.2 + i * 0.32; const y = lerp(t, ti, ti + 0.35, -200, 1300 - 100 - cy * 100, Easing.in(Easing.quad));
          return <g key={i} transform={`translate(${520 + cx * 105} ${y})`}><rect x={0} y={0} width={96} height={96} rx={14} fill="#fff" stroke={INK} strokeWidth={7} /><circle cx={30} cy={30} r={5} fill="#ddd" /><circle cx={64} cy={58} r={5} fill="#ddd" /></g>;
        })}
      </svg>
      <Can x={300} y={1110} s={0.95} open={t > 1} />
      <Pop at={0.3} style={{ left: 240, top: 160 }}><Card title="Outro detalhe" value="açúcar" color="#e53935" sub="algumas versões têm muito" w={600} /></Pop>
      {['peso', 'cáries', 'metabolismo'].map((w, i) => <Pop key={w} at={5.6 + i * 0.7} style={{ left: 90 + i * 310, top: 1480 }}><Pill text={w} bg="#fff" color={INK} size={40} /></Pop>)}
      <Sabetudo x={760} y={1660} s={0.8} pose="point" flip hold={4.2} t0={5.0} react="gag" bubble="Doce demais!" />
    </Room>);
};

const Kids = () => (
  <Room wall="#fff0f0" wall2="#ffd6d6" floor="#e3c0c0">
    <Sabetudo x={540} y={1480} s={1.15} pose="point" react="serious" />
    <Pop at={0.2} style={{ left: 290, top: 140 }}><Pill text="⚠ atenção" bg="#e53935" size={56} /></Pop>
    <Pop at={0.7} style={{ left: 140, top: 300 }}><Card title="Crianças e adolescentes" value="devem evitar" sub="bebidas energéticas" w={800} /></Pop>
  </Room>);

const Meter = () => {
  const t = useT();
  const fill = lerp(t, 1, 2, 0, 0.3) + lerp(t, 2.6, 3.6, 0, 0.3) + lerp(t, 4.2, 5.2, 0, 0.32);
  const col = fill > 0.75 ? '#ff7a59' : '#ffd23f';
  return (
    <Graph>
      <Pop at={0.2} style={{ left: 190, top: 140 }}><Card title="Adultos: somem tudo" value="cafeína do dia" color="#f29f05" w={700} /></Pop>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <g opacity={t > 0.8 ? 1 : 0}><rect x={90} y={620} width={170} height={150} rx={20} fill="#fff" stroke={INK} strokeWidth={8} /><rect x={100} y={640} width={150} height={40} fill="#7b4a2e" /><path d="M260 650 Q320 660 300 720 Q290 750 260 740" stroke={INK} strokeWidth={8} fill="none" /><text x={175} y={830} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={38} fill={INK}>café</text></g>
        <text x={330} y={720} fontFamily={FONT} fontWeight={900} fontSize={70} fill={INK} opacity={t > 2.4 ? 1 : 0}>+</text>
        <text x={640} y={720} fontFamily={FONT} fontWeight={900} fontSize={70} fill={INK} opacity={t > 4 ? 1 : 0}>+</text>
        <g opacity={t > 4 ? 1 : 0}><rect x={730} y={590} width={190} height={200} rx={30} fill="#9be0a8" stroke={INK} strokeWidth={8} /><rect x={760} y={560} width={130} height={40} rx={10} fill="#3d4a7a" stroke={INK} strokeWidth={7} /><text x={825} y={850} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={38} fill={INK}>pré-treino</text></g>
        <rect x={380} y={1000} width={320} height={560} rx={40} fill="#fff" stroke={INK} strokeWidth={9} />
        <rect x={398} y={1542 - 524 * fill} width={284} height={524 * fill} rx={26} fill={col} />
        {[0.25, 0.5, 0.75].map(q => <line key={q} x1={380} x2={430} y1={1560 - 560 * q} y2={1560 - 560 * q} stroke={INK} strokeWidth={6} />)}
        <line x1={360} x2={720} y1={1110} y2={1110} stroke="#e53935" strokeWidth={7} strokeDasharray="20 14" />
        <text x={740} y={1124} fontFamily={FONT} fontWeight={900} fontSize={40} fill="#e53935">limite</text>
      </svg>
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: t > 2.4 ? 1 : 0 }}><Can x={540} y={700} s={0.5} /></div>
      <Sabetudo x={870} y={1610} s={0.52} pose="point" flip hold={3.4} t0={5.4} react="sweat" bubble="Passou do limite!" />
    </Graph>);
};

const Poll = () => {
  const t = useT();
  const opts = ['Todos os dias', 'Às vezes', 'Nunca'];
  return (
    <Room wall="#e6f0ff" wall2="#c8dcff" floor="#b9c6dd">
      <Pop at={0.2} style={{ left: 260, top: 130 }}><Pill text="E você?" bg="#ffd23f" color={INK} size={70} /></Pop>
      <Pop at={0.6} style={{ left: 90, top: 300 }}>
        <div style={{ width: 600, background: '#fff', border: `6px solid ${INK}`, borderRadius: 34, padding: '24px 34px', fontFamily: FONT }}>
          {opts.map((o, i) => { const ck = t > 2 + i * 1.6 && t < 2 + i * 1.6 + 1.5; return (
            <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 22, margin: '14px 0', fontWeight: 900, fontSize: 48, color: INK }}>
              <div style={{ width: 54, height: 54, borderRadius: 12, border: `6px solid ${INK}`, background: ck ? '#ffd23f' : '#fff', textAlign: 'center', lineHeight: '50px', fontSize: 44 }}>{ck ? '✓' : ''}</div>{o.toUpperCase()}</div>); })}
        </div></Pop>
      <Sabetudo x={760} y={1500} s={0.95} pose="point" flip bubble={t > 5.8 ? 'Comenta!' : undefined} />
    </Room>);
};

// Apresentação: logo em seguida ao gancho, o Sr. SabeTudo se apresenta e diz o tema (timeline.json → intro).
const Intro = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 38%, #3b6fe0, #1739a6 60%, #0f1f55)' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        {[...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2 + t * 0.4; return <path key={i} d={`M540 820 L${540 + Math.cos(a) * 1400} ${820 + Math.sin(a) * 1400} L${540 + Math.cos(a + 0.12) * 1400} ${820 + Math.sin(a + 0.12) * 1400} Z`} fill="#fff" opacity={0.06} />; })}
        <circle cx={540} cy={1020} r={lerp(t, 0, 0.6, 0, 470, Easing.out(Easing.back(1.4)))} fill="#1f4fd1" stroke="#e53935" strokeWidth={22} />
      </svg>
      <Sabetudo x={540} y={1500} s={1.25} pose="wave" t0={0.1} />
      <Pop at={0.9} style={{ left: 0, width: 1080, top: 1380, textAlign: 'center' }}><Pill text="Sr. SabeTudo" bg="#ffd23f" color={INK} size={96} /></Pop>
      <Pop at={1.8} style={{ left: 140, top: 180 }}><Card title={TL.intro.kicker} value={TL.intro.tema} color="#1f4fd1" w={800} /></Pop>
    </AbsoluteFill>);
};

const End = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #2b4fa8, #0f1f55 70%)' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <ellipse cx={540} cy={1640} rx={330} ry={70} fill="#f2b632" stroke={INK} strokeWidth={8} />
        <ellipse cx={540} cy={1620} rx={330} ry={70} fill="#ffd23f" stroke={INK} strokeWidth={8} />
      </svg>
      <Sabetudo x={540} y={1640} s={1.3} pose="wave" />
      <Pop at={0.3} style={{ left: 150, top: 220 }}><Pill text="Siga o Sr. Sabetudo" bg="#ffd23f" color={INK} size={62} /></Pop>
      <Pop at={1.4} style={{ left: 190, top: 400 }}><Card title="Qual o próximo item?" sub="comenta aqui embaixo" color={INK} w={700} /></Pop>
      <AbsoluteFill style={{ background: '#000', opacity: lerp(t, 8.6, 10, 0, 1) }} />
    </AbsoluteFill>);
};

const SCENES = { hook: Hook, intro: Intro, brain: Brain, receptor: Receptor, alert: Alert, heart: Heart, bed: Bed, cycle: Cycle, sugar: Sugar, kids: Kids, meter: Meter, poll: Poll, end: End };

// whip transition: each scene slides in with a short zoom
const Shot = ({ C, len }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 16, stiffness: 140 } });
  return <AbsoluteFill style={{ transform: `scale(${1.12 - 0.12 * s})`, opacity: Math.min(1, f / 4) }}><C /></AbsoluteFill>;
};

export const Video = () => {
  const sc = TL.scenes;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {sc.map(([t0, name], i) => {
        const t1 = i < sc.length - 1 ? sc[i + 1][0] : DUR;
        return <Sequence key={name} from={Math.round(t0 * FPS)} durationInFrames={Math.round((t1 - t0) * FPS)}><Shot C={SCENES[name]} len={t1 - t0} /></Sequence>;
      })}
      <Captions />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>);
};
