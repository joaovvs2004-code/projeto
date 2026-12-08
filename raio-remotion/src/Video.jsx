import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, staticFile, Easing } from 'remotion';
import TL from './timeline.json';

// O que acontece se um raio atingir você? (Sr. SabeTudo)
// Todo o tempo do vídeo é marcado pelas falas (src/timeline.json): o começo de cada cena e cada animação é uma fala
// ou uma palavra dela. Quando os tempos da narração real entram no timeline, o vídeo inteiro se reajusta, sem silêncios.

export const FPS = 30;
const INK = '#1f2a33';
const FONT = 'Inter, sans-serif';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const lerp = (t, a, b, c, d, ease) => interpolate(t, [a, b], [c, d], { ...clamp, easing: ease || Easing.inOut(Easing.cubic) });
const cl01 = v => Math.max(0, Math.min(1, v));
const hash = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const pop = (frame, at) => spring({ frame: frame - at * FPS, fps: FPS, config: { damping: 11, stiffness: 160, mass: 0.7 } });

// ---------- falas, palavras e cenas ----------
const CUES = TL.cues.map(([t0, t1, text, times]) => {
  const ws = text.split(' ').map(w => ({ w: w.replace(/\*/g, ''), hot: w.includes('*') }));
  if (times) ws.forEach((o, j) => { o.t = times[j][0]; o.e = times[j][1]; });
  else {
    const tot = ws.reduce((a, b) => a + b.w.length + 1, 0); let acc = t0;
    ws.forEach(o => { o.t = acc; acc += (o.w.length + 1) / tot * (t1 - t0); o.e = acc; });
  }
  return { t0, t1, ws };
});
const LAST = CUES[CUES.length - 1];
export const DUR = LAST.t1 + TL.end;
const SCENE_LEAD = 0.05;   // a cena nova entra só um instante antes da fala dela: a anterior mostra o seu clímax até o fim
const SC = TL.scenes.map(([k, name], i) => ({ k, name, t0: i === 0 ? 0 : CUES[k].t0 - SCENE_LEAD }));
SC.push({ k: -1, name: 'end', t0: LAST.t1 + 0.15 });
SC.forEach((s, i) => { s.t1 = i < SC.length - 1 ? SC[i + 1].t0 : DUR; });

const SceneCtx = React.createContext(0);
// A(i, u): instante (na cena) da fala i, u = fração dela; W(i, 'palavra', n): quando a n-ésima ocorrência da palavra é falada
const useAt = () => {
  const off = React.useContext(SceneCtx);
  const A = (i, u = 0) => CUES[i].t0 + u * (CUES[i].t1 - CUES[i].t0) - off;
  const W = (i, word, n = 0) => {
    const c = CUES[i]; let seen = 0;
    for (const o of c.ws) if (o.w.toLowerCase().startsWith(word.toLowerCase()) && seen++ === n) return o.t - off;
    throw new Error(`palavra "${word}" não está na fala ${i}`);
  };
  return { A, W };
};

// ---------- peças de interface (mesmo estilo dos vídeos de referência) ----------
const Pop = ({ at = 0, children, style }) => {
  const f = useCurrentFrame(); const s = pop(f, at);
  if (f / FPS < at) return null;
  return <div style={{ position: 'absolute', transform: `scale(${s})`, opacity: Math.min(1, s * 3), ...style }}>{children}</div>;
};
const Show = ({ from, to = 1e9, children, style }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  if (t < from || t >= to) return null;
  const s = pop(f, from); const out = cl01((to - t) / 0.22);
  return <div style={{ position: 'absolute', transform: `scale(${s * (0.6 + 0.4 * out)})`, opacity: Math.min(1, s * 3) * out, ...style }}>{children}</div>;
};
const Card = ({ title, value, sub, color = '#e53935', w = 620 }) => (
  <div style={{ width: w, background: '#fff', borderRadius: 34, border: `6px solid ${INK}`, boxShadow: `0 14px 0 ${INK}33`, padding: '22px 30px', textAlign: 'center', fontFamily: FONT }}>
    {title && <div style={{ fontWeight: 900, fontSize: 36, color: INK, letterSpacing: 1, textTransform: 'uppercase' }}>{title}</div>}
    {value && <div style={{ fontWeight: 900, fontSize: 76, color, lineHeight: 1.08, marginTop: 4 }}>{value}</div>}
    {sub && <div style={{ fontWeight: 600, fontSize: 30, color: '#6b6577', marginTop: 6 }}>{sub}</div>}
  </div>);
const Pill = ({ text, bg = '#1f4fd1', color = '#fff', size = 40 }) => (
  <div style={{ display: 'inline-block', background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: size, padding: '12px 30px', borderRadius: 999, border: `5px solid ${INK}`, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{text}</div>);
// card centralizado no alto da tela
const TopCard = ({ from, to, ...p }) => <Show from={from} to={to} style={{ left: 0, width: 1080, top: 110, display: 'flex', justifyContent: 'center' }}><Card w={800} {...p} /></Show>;

// ---------- Sr. SabeTudo: a arte original do criador, em camadas ----------
// A boca é a própria arte em 11 estados (public/mouth/m00..m10, recortados do próprio desenho, sem boca por cima);
// a mão que aponta gira no pulso; pálpebras piscam; reações discretas (suor, susto, sério). Nunca é espelhado.
const HAND = '150,470 185,412 240,393 292,418 332,468 372,520 368,572 332,607 150,607 118,560';
const vowels = w => Math.max(1, (w.match(/[aeiouáéíóúâêôãõà]+/gi) || []).length);
const talkAt = t => {
  const cue = CUES.find(c => t >= c.t0 && t < c.t1 + 0.05); if (!cue) return 0;
  for (let i = 0; i < cue.ws.length; i++) {
    const o = cue.ws[i]; const end = Math.min(o.e, i < cue.ws.length - 1 ? cue.ws[i + 1].t : o.e);
    if (t >= o.t && t < end) { const u = (t - o.t) / (end - o.t); return Math.abs(Math.sin(Math.PI * vowels(o.w) * Math.min(1, u * 1.15))); }
  }
  return 0;
};
const Sabetudo = ({ x, y, s = 1, t0 = -1, react, bubbles = [], talk = true }) => {
  const f = useCurrentFrame(); const off = React.useContext(SceneCtx); const T = f / FPS; const t = T - t0;
  const enter = spring({ frame: f - t0 * FPS, fps: FPS, config: { damping: 10, stiffness: 120 } });
  const bob = Math.sin(t * 3.4) * 10;
  const shake = react === 'serious' ? Math.sin(t * 14) * 2.5 * Math.max(0, Math.sin(t * 1.2)) : react === 'wow' ? Math.sin(t * 30) * 1.2 : 0;
  const sway = Math.sin(t * 1.7) * 2 + shake;
  const W = 729 * s, H = 607 * s;
  const open = !talk ? 0 : TL.mouth ? (TL.mouth[Math.round((T + off) * FPS)] || 0) : talkAt(T + off);
  const hr = Math.sin(t * 4.2) * 3 + open * 7;
  const blink = (t % 3.3) < 0.13 ? 1 : 0;
  const lid = react === 'serious' ? 0.3 : blink;
  const flush = react === 'sweat' ? 0.5 + 0.3 * Math.sin(t * 8) : 0;
  const id = `s${Math.round(x)}_${Math.round(y)}`;
  const mouthLvl = Math.round(cl01(open) * 10);
  const b = bubbles.find(([, a, z]) => t >= a && t < z);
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
      {b && <div style={{ position: 'absolute', right: W * 0.66, top: H * 0.02, transformOrigin: '100% 100%', transform: `scale(${spring({ frame: f - (t0 + b[1]) * FPS, fps: FPS, config: { damping: 9 } })})`,
        background: '#fff', border: `6px solid ${INK}`, borderRadius: 30, padding: '12px 26px', fontFamily: FONT, fontWeight: 900, fontSize: 44, color: INK, whiteSpace: 'nowrap' }}>{b[0]}</div>}
    </div>);
};
// no canto, como nos vídeos de referência
const Corner = p => <Sabetudo x={850} y={1975} s={0.64} {...p} />;

// ---------- legendas palavra a palavra (grupos de 3) ----------
const Captions = () => {
  const t = useCurrentFrame() / FPS;
  const i = CUES.findIndex((c, j) => t >= c.t0 && t < Math.min(c.t1 + 0.3, j < CUES.length - 1 ? CUES[j + 1].t0 : 1e9));
  if (i < 0) return null;
  const cue = CUES[i];
  let k = cue.ws.findIndex(o => o.t > t) - 1; if (k < -1) k = cue.ws.length - 1; if (k === -2) k = cue.ws.length - 1;
  if (k < 0) return null;
  const g = Math.floor(k / 3) * 3; const grp = cue.ws.slice(g, g + 3);
  return (
    <div style={{ position: 'absolute', top: 1035, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 88, lineHeight: 1.1, padding: '0 40px', boxSizing: 'border-box' }}>
      {grp.map((o, j) => {
        const on = g + j <= k; const s = on ? spring({ frame: (t - o.t) * FPS, fps: FPS, config: { damping: 12, stiffness: 220 } }) : 0;
        return <span key={g + j} style={{ display: 'inline-block', margin: '0 11px', color: o.hot ? '#ffd23f' : '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', opacity: on ? 1 : 0, transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 20}px)`, textShadow: `0 8px 0 ${INK}` }}>{o.w}</span>;
      })}
    </div>);
};

// ---------- tempestade: céu, nuvens, chuva, raios, clarão ----------
const Defs = () => (
  <svg width={0} height={0} style={{ position: 'absolute' }}><defs>
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12" /></filter>
    <filter id="glow2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" /></filter>
    <radialGradient id="cloudG" cx="0.45" cy="0.38"><stop offset="0" stopColor="#53679e" /><stop offset="0.65" stopColor="#273263" /><stop offset="1" stopColor="#161e40" stopOpacity="0" /></radialGradient>
    <radialGradient id="cloudLit" cx="0.5" cy="0.6"><stop offset="0" stopColor="#d6ecff" stopOpacity="0.9" /><stop offset="1" stopColor="#7fb2ff" stopOpacity="0" /></radialGradient>
    <radialGradient id="vig"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></radialGradient>
    <radialGradient id="heartG" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#ff8a8a" /><stop offset="0.45" stopColor="#e2283b" /><stop offset="1" stopColor="#7a0f1e" /></radialGradient>
    <radialGradient id="heartGray" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#c9c9d1" /><stop offset="0.45" stopColor="#8a8a96" /><stop offset="1" stopColor="#45454f" /></radialGradient>
    <linearGradient id="skinTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6c3a0" /><stop offset="1" stopColor="#e2a07c" /></linearGradient>
  </defs></svg>);

const boltPts = (x0, y0, x1, y1, seed, n = 14, j = 60) => {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; const pts = [[x0, y0]];
  for (let i = 1; i < n; i++) { const u = i / n; const o = (hash(i, seed) - 0.5) * 2 * j * Math.sqrt(Math.sin(Math.PI * u)); pts.push([x0 + dx * u + nx * o, y0 + dy * u + ny * o]); }
  pts.push([x1, y1]); return pts;
};
const dOf = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
const boltTree = (x0, y0, x1, y1, seed, n = 14, j = 60, nb = 4) => {
  const main = boltPts(x0, y0, x1, y1, seed, n, j); const br = [];
  for (let b = 0; b < nb; b++) {
    const idx = 2 + Math.floor(hash(b, seed + 5) * (n - 5)); const [px, py] = main[idx];
    const side = hash(b, seed + 9) > 0.5 ? 1 : -1; const len = (120 + hash(b, seed + 13) * 220) * Math.hypot(x1 - x0, y1 - y0) / 1200;
    br.push({ at: idx / n, pts: boltPts(px, py, px + side * len * 0.8, py + len, seed * 7 + b, 6, 26) });
  }
  return { main, br };
};
const Bolt = ({ tree, grow = 1, a = 1, w = 9, glow = '#8fd3ff' }) => {
  if (a <= 0.01 || grow <= 0) return null;
  const parts = [{ d: dOf(tree.main), g: grow, w }].concat(tree.br.map(b => ({ d: dOf(b.pts), g: cl01((grow - b.at) / 0.3), w: w * 0.45 })));
  return <g opacity={a}>{parts.map((p, i) => p.g > 0 && <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={p.d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p.g} stroke={glow} strokeWidth={p.w * 4.5} filter="url(#glow)" />
    <path d={p.d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p.g} stroke="#d9f1ff" strokeWidth={p.w} />
    <path d={p.d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p.g} stroke="#fff" strokeWidth={p.w * 0.4} />
  </g>)}</g>;
};
// um raio: cresce em 0,12 s, pisca e some
const zap = (t, at, d = 0.55) => { const u = t - at; if (u < 0 || u > d) return 0; return (u < 0.07 ? 1 : 0.5 + 0.5 * Math.sign(Math.sin(u * 95))) * (1 - u / d); };
const growAt = (t, at) => cl01((t - at + 0.12) / 0.12);
const flashOf = (t, ats, k = 1) => Math.min(1, ats.reduce((m, at) => { const u = t - at; return u < 0 || u > 0.5 ? m : Math.max(m, k * Math.exp(-u / 0.07) * (u < 0.12 ? 1 : 0.6)); }, 0));

const Sky = ({ top = '#070b1f', bot = '#1b2b5e' }) => <AbsoluteFill style={{ background: `linear-gradient(${top}, ${bot})` }} />;
const Clouds = ({ t, y = 140, lit = 0, seed = 1, n = 10, s = 1, drift = 10 }) => (
  <g>
    {[...Array(n)].map((_, i) => { const x = (hash(i, seed) * 1400 - 160 + t * drift * (0.6 + hash(i, seed + 2))); const r = (130 + hash(i, seed + 4) * 150) * s;
      return <circle key={i} cx={x} cy={y + hash(i, seed + 6) * 140 * s} r={r} fill="url(#cloudG)" />; })}
    {lit > 0.01 && [...Array(n)].map((_, i) => { const x = (hash(i, seed) * 1400 - 160 + t * drift * (0.6 + hash(i, seed + 2))); const r = (130 + hash(i, seed + 4) * 150) * s;
      return <circle key={'l' + i} cx={x} cy={y + hash(i, seed + 6) * 140 * s} r={r * 0.85} fill="url(#cloudLit)" opacity={lit * (0.5 + 0.5 * hash(i, seed + 8))} />; })}
  </g>);
const Rain = ({ t, n = 110, op = 0.4, color = '#a9c8ff' }) => (
  <g opacity={op}>{[...Array(n)].map((_, i) => {
    const sp = 1900 + hash(i, 3) * 900; const y = ((hash(i, 2) * 2200 + t * sp) % 2200) - 140; const x = hash(i, 1) * 1300 - 110 - y * 0.14; const len = 38 + hash(i, 4) * 50;
    return <line key={i} x1={x} y1={y} x2={x - len * 0.14} y2={y + len} stroke={color} strokeWidth={2 + hash(i, 5) * 2} strokeLinecap="round" />; })}</g>);
const Vignette = () => <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}><rect width={1080} height={1920} fill="url(#vig)" /></svg>;
const Flash = ({ a, color = '#e8f4ff' }) => a > 0.01 ? <AbsoluteFill style={{ background: color, opacity: a }} /> : null;
const Hills = ({ y = 1560, color = '#0a0f26', rim = 0 }) => (
  <g>
    <path d={`M-20 ${y + 40} Q200 ${y - 60} 420 ${y + 10} Q640 ${y + 70} 820 ${y - 20} Q960 ${y - 70} 1100 ${y} L1100 1940 L-20 1940 Z`} fill={color} />
    {rim > 0.01 && <path d={`M-20 ${y + 40} Q200 ${y - 60} 420 ${y + 10} Q640 ${y + 70} 820 ${y - 20} Q960 ${y - 70} 1100 ${y}`} stroke="#bfe3ff" strokeWidth={5} fill="none" opacity={rim} />}
  </g>);
// pessoa genérica em silhueta (sem rosto), de pé; glow = contorno elétrico
const Person = ({ x, y, s = 1, glow = 0, color = '#0d1330' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {glow > 0.01 && <g filter="url(#glow)" opacity={glow}>
      <circle cx={0} cy={-262} r={36} fill="#ffe66d" /><path d="M-48 -220 Q0 -236 48 -220 L58 -100 L36 -96 L30 0 L6 0 L0 -80 L-6 0 L-30 0 L-36 -96 L-58 -100 Z" fill="#ffe66d" />
    </g>}
    <circle cx={0} cy={-262} r={32} fill={color} stroke="#7d9be0" strokeWidth={4} />
    <path d="M-44 -220 Q0 -234 44 -220 L54 -104 L34 -100 L28 0 L6 0 L0 -82 L-6 0 L-28 0 L-34 -100 L-54 -104 Z" fill={color} stroke="#7d9be0" strokeWidth={4} strokeLinejoin="round" />
  </g>);

// ---------- cena genérica (zoom lento, vinheta de cinema) ----------
const Scene = ({ bg, children, len, t, zoom = 0.05, origin = '50% 45%' }) => (
  <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + zoom * cl01(t / Math.max(len, 1))})`, transformOrigin: origin }}>{children}</div>
  </AbsoluteFill>);
const Full = ({ children }) => <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>{children}</svg>;

// ================= 1. gancho =================
const Sun = ({ r = 110 }) => <g>
  {[...Array(12)].map((_, i) => <path key={i} d={`M${r + 14} -14 L${r + 56} 0 L${r + 14} 14 Z`} fill="#ffb703" stroke={INK} strokeWidth={5} strokeLinejoin="round" transform={`rotate(${i * 30})`} />)}
  <circle r={r} fill="#ffd23f" stroke={INK} strokeWidth={8} /><circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.28} fill="#fff3b0" opacity={0.8} />
</g>;
const Thermo = ({ fill, color, h = 300 }) => <g>
  <rect x={-24} y={-h} width={48} height={h} rx={24} fill="#fff" stroke={INK} strokeWidth={7} />
  <rect x={-13} y={-h * fill + 8} width={26} height={Math.max(0, h * fill - 8)} rx={13} fill={color} />
  <circle cy={14} r={38} fill={color} stroke={INK} strokeWidth={7} />
</g>;
const T_HOOK = boltTree(760, 380, 820, 1520, 3, 16, 70, 5);
const T_HOOK2 = boltTree(250, 420, 180, 1500, 8, 14, 60, 3);
const T_YOU = boltTree(560, 300, 520, 1900, 21, 18, 90, 6);
const Hook = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const s1 = 0.02, s1b = 0.3, s2 = W(0, 'Sol') - 0.05, sY = W(1, 'você');
  const cmpIn = W(0, 'raio'), cmpOut = A(1, 0.25);
  const k5 = W(0, 'cinco');
  const fl = flashOf(t, [s1, s1b, s2]) * 0.55 + flashOf(t, [sY]) * 0.95;
  const shake = t > sY && t < sY + 0.45 ? Math.sin(t * 70) * 16 * (1 - (t - sY) / 0.45) : 0;
  const lit = Math.max(zap(t, s1), zap(t, s1b), zap(t, s2), zap(t, sY), 0.12 + 0.08 * Math.sin(t * 2));
  const fillB = lerp(t, k5, k5 + 0.9, 0.15, 1, Easing.out(Easing.cubic));
  const titleS = pop(f, 0.12);
  return (
    <Scene bg="#070b1f" len={len} t={t} zoom={0.07}>
      <Sky />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
        <Full>
          <Clouds t={t} y={190} lit={lit} seed={2} n={11} />
          <Bolt tree={T_HOOK} grow={growAt(t, s1)} a={zap(t, s1)} w={11} />
          <Bolt tree={T_HOOK2} grow={growAt(t, s1b)} a={zap(t, s1b)} w={8} />
          <Bolt tree={T_HOOK} grow={growAt(t, s2)} a={zap(t, s2)} w={11} />
          <Hills y={1520} rim={lit} />
          <Rain t={t} />
          <Bolt tree={T_YOU} grow={cl01((t - (W(1, 'atingir') + 0.15)) / Math.max(0.2, sY - W(1, 'atingir') - 0.15))} a={t < sY ? 0.7 : zap(t, sY, 0.6)} w={18} glow="#b8e6ff" />
        </Full>
        <Vignette />
        <Show from={cmpIn} to={cmpOut} style={{ left: 0, top: 0, width: 1080, height: 1920 }}>
          <Full>
            <g transform="translate(250 590)"><Sun r={95} /></g>
            <g transform="translate(250 900)"><Thermo fill={0.2} color="#ffb703" h={150} /></g>
            <g transform={`translate(830 590) scale(1.1)`}><path d="M18 -130 L-44 12 L-2 12 L-28 130 L58 -26 L14 -26 L42 -130 Z" fill="#ffe66d" stroke={INK} strokeWidth={8} strokeLinejoin="round" /></g>
            <g transform="translate(830 900)"><Thermo fill={fillB} color="#ff2d55" h={150} /></g>
          </Full>
          <div style={{ position: 'absolute', left: 145, top: 715 }}><Pill text="Sol" bg="#ffd23f" color={INK} size={34} /></div>
          <div style={{ position: 'absolute', left: 735, top: 715 }}><Pill text="Raio" bg="#3aa0ff" color="#fff" size={34} /></div>
          <Pop at={k5} style={{ left: 0, width: 1080, top: 470, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 210, color: '#ffd23f', WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 14px 0 ${INK}` }}>5×</Pop>
        </Show>
        <div style={{ position: 'absolute', left: 0, width: 1080, top: 120, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, transform: `scale(${0.3 + 0.7 * Math.min(1.05, titleS)})` }}>
          <div style={{ background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, padding: '14px 34px', fontFamily: FONT, fontWeight: 900, fontSize: 44, color: INK, textAlign: 'center', lineHeight: 1.15, textTransform: 'uppercase' }}>O que acontece<br />se um raio</div>
          <div style={{ transform: `rotate(${Math.sin(t * 3) * 2}deg)` }}><Pill text="atingir você?" bg="#ffd23f" color={INK} size={68} /></div>
        </div>
        <Sabetudo x={300} y={1985} s={1.12} react={t > sY - 0.1 ? 'wow' : undefined} />
      </div>
      <Flash a={fl} />
    </Scene>);
};

// ================= 2. a descarga procura o caminho =================
const LEAD = boltTree(540, 520, 540, 1262, 12, 18, 80, 7);
const Descarga = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const pS = W(2, 'procura'), hit = W(2, 'pode');
  const steps = 9; const lp = cl01((t - pS) / Math.max(0.5, hit - pS - 0.1));
  const lead = Math.floor(lp * steps) / steps * 0.94 + (t >= hit ? 0.06 : 0);
  const hz = zap(t, hit, 1.0);
  const lit = Math.max(hz, t > pS && t < hit ? 0.25 + 0.2 * Math.sign(Math.sin(t * 40)) * hash(Math.floor(t * 12)) : 0.15);
  const eye = cl01(Math.sin(cl01((t - 0.15) / 0.5) * Math.PI));
  const glowP = t > hit ? (t < hit + 1.2 ? 0.6 + 0.4 * Math.sign(Math.sin(t * 60)) : Math.max(0, 1 - (t - hit - 1.2) / 0.8)) : 0;
  return (
    <Scene bg="#070b1f" len={len} t={t} zoom={0.06} origin="50% 60%">
      <Sky top="#060918" bot="#17244f" />
      <Full>
        <Clouds t={t} y={300} lit={lit} seed={5} n={12} />
        {t < hit && <Bolt tree={LEAD} grow={lead} a={0.45 + 0.35 * hash(Math.floor(t * 15), 2)} w={6} glow="#7fb2ff" />}
        <Bolt tree={LEAD} grow={growAt(t, hit)} a={hz} w={16} glow="#cfeaff" />
        <Hills y={1560} rim={Math.max(lit, 0.2)} />
        <Person x={540} y={1572} s={1.05} glow={glowP} />
        {t > hit && t < hit + 1.3 && [...Array(16)].map((_, i) => { const k = cl01((t - hit) / 1.2); const a = hash(i, 4) * 6.28; const d = 40 + k * (90 + hash(i, 6) * 160);
          return <circle key={i} cx={540 + Math.cos(a) * d} cy={1430 + Math.sin(a) * d * 0.8} r={6} fill="#fff6a8" opacity={1 - k} />; })}
        <Rain t={t} op={0.35} />
      </Full>
      <Vignette />
      <TopCard from={A(2) + 0.1} to={W(2, 'uma')} title="Mais rápido que" value="um piscar" color="#3a6cff" />
      <Show from={A(2) + 0.1} to={W(2, 'uma')} style={{ left: 340, top: 400 }}>
        <svg width={400} height={240} viewBox="-100 -60 200 120"><path d="M-80 0 Q0 -60 80 0 Q0 60 -80 0 Z" fill="#fff" stroke={INK} strokeWidth={7} />
          <circle r={26} fill="#3a6cff" stroke={INK} strokeWidth={5} /><circle r={11} fill={INK} />
          <path d={`M-84 0 Q0 ${-62 + eye * 124} 84 0 Q0 -62 -84 0 Z`} fill="#f0b996" stroke={INK} strokeWidth={7} /></svg>
      </Show>
      <TopCard from={W(2, 'uma')} to={hit} title="Descarga de" value="milhões de volts" color="#3a6cff" />
      <TopCard from={hit} title="O caminho até o chão" value="o seu corpo" color="#ff2d55" />
      <Corner react={t > hit ? 'wow' : undefined} bubbles={[['Zap!', hit + 0.1, hit + 1.6]]} />
      <Flash a={flashOf(t, [hit]) * 0.85} />
    </Scene>);
};

// ================= 3. o coração =================
const HEART = 'M0 70 C -40 40 -150 -10 -150 -95 C -150 -160 -95 -195 -45 -180 C -20 -172 -5 -155 0 -135 C 5 -155 20 -172 45 -180 C 95 -195 150 -160 150 -95 C 150 -10 40 40 0 70 Z';
const ecgVal = (tau, c, fl) => {
  if (tau >= fl) return 0;
  if (tau >= c) return Math.sin(tau * 37) * 0.32 + Math.sin(tau * 23 + 1) * 0.28 + Math.sin(tau * 53 + 2) * 0.2;
  const p = 0.82; const u = (((tau % p) + p) % p) / p;
  if (u > 0.1 && u < 0.2) return 0.12 * Math.sin((u - 0.1) / 0.1 * Math.PI);
  if (u > 0.3 && u < 0.32) return -0.15 * (u - 0.3) / 0.02;
  if (u >= 0.32 && u < 0.35) return -0.15 + 1.15 * (u - 0.32) / 0.03;
  if (u >= 0.35 && u < 0.38) return 1 - 1.3 * (u - 0.35) / 0.03;
  if (u >= 0.38 && u < 0.41) return -0.3 + 0.3 * (u - 0.38) / 0.03;
  if (u > 0.5 && u < 0.65) return 0.25 * Math.sin((u - 0.5) / 0.15 * Math.PI);
  return 0;
};
const Coracao = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const cur = W(3, 'corrente'), chaos = W(3, 'bagunçar'), stop = W(3, 'causar');
  const mode = t < chaos ? 0 : t < stop ? 1 : 2;
  const beatU = ((t % 0.82) / 0.82);
  const beat = mode === 0 ? 1 + 0.07 * Math.exp(-((beatU - 0.33) ** 2) / 0.004) : mode === 1 ? 1 + Math.sin(t * 47) * 0.025 + Math.sin(t * 31) * 0.02 : 1;
  const jit = mode === 1 ? Math.sin(t * 80) * 5 : 0;
  const gray = cl01((t - stop) / 0.6);
  const speed = 330; const X0 = 90, X1 = 990;
  const trace = [...Array(Math.ceil((X1 - X0) / 5) + 1)].map((_, i) => { const x = X0 + i * 5; const tau = t - (X1 - x) / speed; return `${i ? 'L' : 'M'}${x} ${(1330 - ecgVal(tau, chaos, stop) * 110).toFixed(1)}`; }).join(' ');
  const bolts = [boltTree(80, 360, 400, 600, 31, 8, 30, 1), boltTree(1000, 380, 690, 600, 37, 8, 30, 1), boltTree(120, 980, 430, 760, 41, 8, 30, 1), boltTree(980, 960, 650, 770, 43, 8, 30, 1)];
  const bpm = mode === 0 ? 72 : mode === 1 ? '???' : 0;
  return (
    <Scene bg="radial-gradient(circle at 50% 36%, #4a0f24, #12051a 75%)" len={len} t={t} zoom={0.05} origin="50% 35%">
      <Full>
        {[...Array(9)].map((_, i) => <circle key={i} cx={540} cy={650} r={260 + ((t * 120 + i * 60) % 540)} fill="none" stroke="#ff4d6d" strokeWidth={3} opacity={(mode === 0 ? 0.25 : 0.1) * (1 - ((t * 120 + i * 60) % 540) / 540)} />)}
        <g transform={`translate(${540 + jit} 690) scale(${1.55 * beat})`}>
          <ellipse cx={0} cy={95} rx={120} ry={18} fill="#000" opacity={0.35} />
          <path d="M-40 -150 Q-48 -230 -10 -250 L18 -250 Q-12 -220 -8 -150 Z" fill="#c2253a" stroke={INK} strokeWidth={6} />
          <path d="M12 -150 Q20 -235 70 -245 Q110 -250 118 -220 L96 -206 Q80 -222 64 -214 Q44 -200 46 -150 Z" fill="#e2405a" stroke={INK} strokeWidth={6} />
          <path d="M60 -150 Q72 -190 100 -195" stroke="#4a7cff" strokeWidth={22} fill="none" strokeLinecap="round" />
          <path d={HEART} fill="url(#heartG)" stroke={INK} strokeWidth={7} />
          <path d={HEART} fill="url(#heartGray)" opacity={gray} />
          <path d="M-95 -140 Q-120 -110 -110 -70" stroke="#fff" strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.55} />
          <path d="M-20 -120 Q-30 -40 10 30" stroke="#8a1424" strokeWidth={6} fill="none" opacity={0.6} />
          <path d="M40 -150 Q60 -60 20 40" stroke="#4a7cff" strokeWidth={8} fill="none" opacity={0.6 * (1 - gray)} />
        </g>
        {t > cur && t < stop + 0.4 && bolts.map((b, i) => { const at = cur + i * 0.16 + Math.floor((t - cur) / 0.5) * 0.5; return <Bolt key={i} tree={b} grow={growAt(t, at)} a={zap(t, at, 0.4)} w={7} glow="#ffe66d" />; })}
        <rect x={60} y={1200} width={960} height={260} rx={30} fill="#06140f" stroke={INK} strokeWidth={8} />
        {[...Array(9)].map((_, i) => <line key={i} x1={90 + i * 112} y1={1215} x2={90 + i * 112} y2={1445} stroke="#0f3a2a" strokeWidth={2} />)}
        <path d={trace} stroke={mode === 2 ? '#ff2d55' : '#38ff9c'} strokeWidth={7} fill="none" strokeLinejoin="round" filter="url(#glow2)" />
        <path d={trace} stroke={mode === 2 ? '#ff8fa3' : '#b9ffd9'} strokeWidth={3} fill="none" strokeLinejoin="round" />
      </Full>
      <Vignette />
      <div style={{ position: 'absolute', left: 70, top: 1495, width: 330, background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, padding: '12px 0', textAlign: 'center', fontFamily: FONT }}>
        <div style={{ fontWeight: 900, fontSize: 28, color: INK }}>BATIMENTOS</div>
        <div style={{ fontWeight: 900, fontSize: 62, color: mode === 2 ? '#ff2d55' : '#e53935' }}>{bpm}{mode !== 1 ? ' bpm' : ''}</div>
      </div>
      <TopCard from={A(3) + 0.1} to={cur} title="O maior perigo" value="o coração" color="#e53935" />
      <TopCard from={cur} to={stop} title="A corrente bagunça os" value="sinais elétricos" color="#ff9f1c" sub="que controlam os batimentos" />
      <TopCard from={stop} title="Risco de" value="parada cardíaca" color="#ff2d55" />
      {mode === 2 && <Pop at={stop + 0.15} style={{ left: 560, top: 1222 }}><Pill text="⚠ sem batimento" bg="#ff2d55" color="#fff" size={34} /></Pop>}
      <Corner react={t > stop ? 'sweat' : undefined} bubbles={[['Cuidado!', chaos, stop]]} />
    </Scene>);
};

// ================= corpo em holograma (nervos, superfície, sequelas) =================
const LIMBS = [[[300, 190], [300, 250], 64], [[185, 290], [140, 520], 66], [[415, 290], [460, 520], 66], [[140, 520], [118, 740], 56], [[460, 520], [482, 740], 56],
  [[245, 760], [235, 990], 92], [[355, 760], [365, 990], 92], [[235, 990], [228, 1170], 72], [[365, 990], [372, 1170], 72]];
const TORSO = 'M170 260 Q300 228 430 260 Q452 420 420 560 Q410 640 405 700 L195 700 Q190 640 180 560 Q148 420 170 260 Z';
const HIPS = 'M195 660 L405 660 Q428 760 402 805 L198 805 Q172 760 195 660 Z';
const BodyShape = ({ edge, fill, e = 0 }) => <g>
  <ellipse cx={300} cy={110} rx={72 + e} ry={90 + e} fill={fill} />
  {LIMBS.map(([a, b, w], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={fill} strokeWidth={w + 2 * e} strokeLinecap="round" />)}
  <path d={TORSO} fill={fill} stroke={fill} strokeWidth={2 * e} strokeLinejoin="round" /><path d={HIPS} fill={fill} stroke={fill} strokeWidth={2 * e} strokeLinejoin="round" />
  {[[115, 785], [485, 785]].map(([x, y], i) => <ellipse key={'h' + i} cx={x} cy={y} rx={30 + e} ry={42 + e} fill={fill} />)}
  {[[220, 1185], [380, 1185]].map(([x, y], i) => <ellipse key={'f' + i} cx={x} cy={y} rx={46 + e} ry={18 + e} fill={fill} />)}
</g>;
const NERVES = [[[300, 150], [300, 260], [300, 700]], [[300, 270], [190, 295], [140, 520], [118, 760]], [[300, 270], [410, 295], [460, 520], [482, 760]],
  [[300, 700], [250, 770], [235, 990], [228, 1170]], [[300, 700], [350, 770], [365, 990], [372, 1170]], [[300, 360], [215, 395]], [[300, 360], [385, 395]], [[300, 450], [205, 480]], [[300, 450], [395, 480]], [[300, 540], [210, 565]], [[300, 540], [390, 565]]];
const along = (pts, u) => {
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); let d = u * L.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const k = d / L[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= L[i]; }
  return pts[pts.length - 1];
};
const OUTLINE = 'M300 20 C350 20 372 60 372 110 C372 160 345 195 332 205 L332 245 Q400 250 430 262 Q470 280 480 330 L520 520 L515 760 Q520 820 485 828 Q450 828 452 760 L438 540 L425 470 Q420 620 410 690 Q430 760 405 810 L398 990 L392 1170 Q430 1180 426 1200 L334 1200 L332 990 L320 810 L280 810 L268 990 L266 1200 L174 1200 Q170 1180 208 1170 L202 990 L195 810 Q170 760 190 690 Q180 620 175 470 L162 540 L148 760 Q150 828 115 828 Q80 820 85 760 L80 520 L120 330 Q130 280 170 262 Q200 250 268 245 L268 205 C255 195 228 160 228 110 C228 60 250 20 300 20 Z';
const Holo = ({ t, nerves = 0, nervesOn = 0, lungs = 0, lungStop = 1e9, surface = 0, heart = 0, pain = 0, mem = 0 }) => {
  const rot = Math.sin(t * 0.55) * 20;
  const breath = t < lungStop ? 1 + 0.07 * Math.sin(t * 2.6) : 1;
  const dead = cl01((t - lungStop) / 0.5);
  const scan = 600 + 560 * Math.sin(t * 1.1);
  return (
    <div style={{ position: 'absolute', left: 240, top: 330, width: 600, height: 1220, transform: `perspective(1500px) rotateY(${rot}deg)`, transformOrigin: '50% 50%' }}>
      <svg width={600} height={1220} viewBox="0 0 600 1220" style={{ overflow: 'visible' }}>
        <ellipse cx={300} cy={1195} rx={260} ry={40} fill="none" stroke="#6ff3ff" strokeWidth={6} opacity={0.6} />
        <ellipse cx={300} cy={1195} rx={200} ry={28} fill="#6ff3ff" opacity={0.12} />
        <g filter="url(#glow2)"><BodyShape fill="#6ff3ff" e={7} /></g>
        <BodyShape fill="#6ff3ff" e={5} />
        <BodyShape fill="#0c2f45" />
        {[...Array(28)].map((_, i) => <line key={i} x1={60} y1={30 + i * 42} x2={540} y2={30 + i * 42} stroke="#6ff3ff" strokeWidth={1.5} opacity={0.12} />)}
        <ellipse cx={300} cy={scan} rx={250} ry={22} fill="none" stroke="#bffaff" strokeWidth={4} opacity={0.35} />
        {lungs > 0 && <g opacity={lungs}>
          {[[245, 430], [355, 430]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={55 * breath} ry={105 * breath} fill={dead > 0 ? '#ff5c7a' : '#ff9ec2'} fillOpacity={0.55 - dead * 0.25} stroke={dead > 0 ? '#ff2d55' : '#ffc2d8'} strokeWidth={5} />)}
          <path d="M300 300 L300 340 M300 340 Q270 350 250 370 M300 340 Q330 350 350 370" stroke="#ffc2d8" strokeWidth={6} fill="none" />
        </g>}
        {nerves > 0 && <g opacity={nerves}>
          <ellipse cx={300} cy={95} rx={58} ry={50} fill="#ff9ec2" opacity={0.35 + 0.35 * nervesOn * Math.abs(Math.sin(t * 6))} />
          {NERVES.map((p, i) => <path key={i} d={dOf(p)} stroke="#ffe66d" strokeWidth={i < 5 ? 7 : 4} fill="none" strokeLinecap="round" opacity={0.45 + 0.55 * nervesOn} />)}
          {nervesOn > 0 && NERVES.slice(0, 5).map((p, i) => [0, 1, 2].map(k => { const [x, y] = along(p, ((t * 0.9 + k / 3 + i * 0.13) % 1)); return <circle key={i + '_' + k} cx={x} cy={y} r={10} fill="#fff6a8" filter="url(#glow2)" />; }))}
        </g>}
        {heart > 0 && <g opacity={heart} transform="translate(330 470) scale(0.28)"><path d={HEART} fill="url(#heartG)" stroke="#ffc2d8" strokeWidth={14} /></g>}
        {surface > 0 && <g opacity={surface}>
          <path d={OUTLINE} fill="none" stroke="#ffe66d" strokeWidth={14} filter="url(#glow)" opacity={0.8} />
          <path d={OUTLINE} pathLength={100} fill="none" stroke="#fff6a8" strokeWidth={7} strokeDasharray="6 4" strokeDashoffset={-t * 40} strokeLinecap="round" />
        </g>}
        {pain > 0 && [[300, 330, 0], [235, 990, 0.3], [365, 990, 0.6], [140, 520, 0.9]].map(([x, y, ph], i) => { const k = (t * 1.3 + ph) % 1;
          return <g key={i} opacity={pain}><circle cx={x} cy={y} r={20 + k * 60} fill="none" stroke="#ff2d55" strokeWidth={8} opacity={1 - k} /><circle cx={x} cy={y} r={18} fill="#ff2d55" /></g>; })}
        {mem > 0 && <g opacity={mem}>
          <ellipse cx={300} cy={95} rx={58} ry={50} fill="#b388ff" opacity={0.7} />
          {[0, 1, 2, 3].map(i => { const k = (t * 0.6 + i / 4) % 1; return <rect key={i} x={300 + (i % 2 ? 1 : -1) * (30 + k * 140)} y={70 - k * 120} width={34} height={34} rx={6} fill="#b388ff" stroke="#e3d4ff" strokeWidth={4} opacity={1 - k} transform={`rotate(${k * 120} ${300 + (i % 2 ? 1 : -1) * (30 + k * 140)} ${70 - k * 120})`} />; })}
        </g>}
      </svg>
    </div>);
};
const HoloBg = ({ t }) => (
  <Full>
    {[...Array(15)].map((_, i) => <line key={'v' + i} x1={-300 + i * 120} y1={1920} x2={540 + (i - 7) * 30} y2={1150} stroke="#2f6fd0" strokeWidth={2} opacity={0.35} />)}
    {[...Array(9)].map((_, i) => { const y = 1150 + ((i * 90 + t * 60) % 800) ** 1.0; return <line key={'h' + i} x1={0} y1={y} x2={1080} y2={y} stroke="#2f6fd0" strokeWidth={2} opacity={0.3 * (y - 1150) / 770} />; })}
    {[...Array(30)].map((_, i) => <circle key={i} cx={hash(i, 2) * 1080} cy={hash(i, 3) * 1100} r={2 + hash(i, 4) * 3} fill="#6ff3ff" opacity={0.15 + 0.3 * Math.abs(Math.sin(t + i))} />)}
  </Full>);

// ================= 4. sistema nervoso e respiração =================
const Nervos = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const nv = W(4, 'sistema'), rs = W(4, 'interromper');
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #0f2a5e, #050b1f 80%)" len={len} t={t} zoom={0.04}>
      <HoloBg t={t} />
      <Vignette />
      <Holo t={t} nerves={lerp(t, nv - 0.4, nv, 0, 1)} nervesOn={lerp(t, nv, nv + 0.3, 0, 1) * (t < rs + 0.6 ? 1 : 0.4)} lungs={lerp(t, rs - 0.5, rs - 0.1, 0, 1)} lungStop={rs + 0.45} />
      <TopCard from={A(4) + 0.1} to={rs} title="A corrente atinge o" value="sistema nervoso" color="#ffb703" />
      <TopCard from={rs} title="Pode até interromper a" value="respiração" color="#ff2d55" />
      <Pop at={nv + 0.2} style={{ left: 60, top: 470 }}><Pill text="cérebro" bg="#ff9ec2" color={INK} size={34} /></Pop>
      <Pop at={nv + 0.5} style={{ left: 60, top: 860 }}><Pill text="nervos" bg="#ffe66d" color={INK} size={34} /></Pop>
      <Pop at={rs} style={{ left: 760, top: 700 }}><Pill text="pulmões" bg="#ff5c7a" color="#fff" size={34} /></Pop>
      <Corner react={t > rs ? 'serious' : undefined} />
    </Scene>);
};

// ================= 5. pele: queimaduras e figuras de Lichtenberg (bloco de pele em 3D) =================
const LICH = (() => {
  const segs = [];
  const rec = (x, y, ang, len, w, depth, order) => {
    if (depth > 6 || len < 7) return;
    const mx = x + Math.cos(ang) * len * 0.5 + Math.cos(ang + 1.57) * (hash(segs.length, 11) - 0.5) * len * 0.35;
    const my = y + Math.sin(ang) * len * 0.5 + Math.sin(ang + 1.57) * (hash(segs.length, 11) - 0.5) * len * 0.35;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    segs.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, w, o: order });
    const n = depth < 2 ? 3 : 2;
    for (let k = 0; k < n; k++) { const s = hash(segs.length * 3 + k, 5); rec(x2, y2, ang + (k - (n - 1) / 2) * 0.62 + (s - 0.5) * 0.5, len * (0.66 + 0.18 * hash(segs.length, 7 + k)), w * 0.68, depth + 1, order + 1); }
  };
  [-0.2, 0.55, 1.25, 2.0].forEach((a, i) => rec(70, 90, a + 0.1, 92, 13, 0, 0));
  return segs;
})();
const SkinBlock = ({ t, lich, burns }) => {
  const S = 470, D = 120;
  const face = { position: 'absolute', backfaceVisibility: 'hidden' };
  const side = <div style={{ width: '100%', height: '100%', background: 'linear-gradient(#f2b48f 0%, #e8968a 16%, #c95c63 17%, #e88f84 45%, #ffe08a 46%, #ffd66a 100%)', boxShadow: `inset 0 0 0 5px ${INK}` }} />;
  return (
    <div style={{ position: 'absolute', left: 540 - S / 2, top: 700 - S / 2, width: S, height: S, transformStyle: 'preserve-3d', transform: `perspective(1700px) rotateX(57deg) rotateZ(${-38 + Math.sin(t * 0.5) * 10}deg) translateZ(${D / 2}px)` }}>
      <div style={{ ...face, left: 0, top: S, width: S, height: D, transformOrigin: '50% 0', transform: 'rotateX(-90deg)' }}>{side}</div>
      <div style={{ ...face, left: S, top: 0, width: D, height: S, transformOrigin: '0 50%', transform: 'rotateY(90deg)' }}><div style={{ width: '100%', height: '100%', background: 'linear-gradient(90deg, #f2b48f 0%, #e8968a 16%, #c95c63 17%, #e88f84 45%, #ffe08a 46%, #ffd66a 100%)', boxShadow: `inset 0 0 0 5px ${INK}` }} /></div>
      <div style={{ ...face, left: -D, top: 0, width: D, height: S, transformOrigin: '100% 50%', transform: 'rotateY(-90deg)' }}><div style={{ width: '100%', height: '100%', background: 'linear-gradient(270deg, #f2b48f 0%, #e8968a 16%, #c95c63 17%, #e88f84 45%, #ffe08a 46%, #ffd66a 100%)', boxShadow: `inset 0 0 0 5px ${INK}` }} /></div>
      <div style={{ ...face, left: 0, top: -D, width: S, height: D, transformOrigin: '50% 100%', transform: 'rotateX(90deg)' }}>{side}</div>
      <svg width={S} height={S} viewBox="0 0 470 470" style={{ ...face, left: 0, top: 0 }}>
        <rect width={470} height={470} fill="url(#skinTop)" stroke={INK} strokeWidth={8} />
        {[...Array(60)].map((_, i) => <circle key={i} cx={20 + hash(i, 1) * 430} cy={20 + hash(i, 2) * 430} r={2 + hash(i, 3) * 3} fill="#c98466" opacity={0.6} />)}
        {LICH.map((s, i) => { const k = cl01(lich * 7.5 - s.o); return k > 0 && <path key={i} d={s.d} stroke="#d63c55" strokeWidth={s.w} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} opacity={0.85} />; })}
        {LICH.map((s, i) => { const k = cl01(lich * 7.5 - s.o); return k > 0 && s.o < 3 && <path key={'g' + i} d={s.d} stroke="#ff8fa3" strokeWidth={s.w * 2.2} fill="none" strokeLinecap="round" opacity={0.25 * k} filter="url(#glow2)" />; })}
        {[[360, 330, 46], [300, 400, 30], [395, 220, 26]].map(([x, y, r], i) => { const k = cl01((burns - i * 0.2) * 2); return k > 0 && <g key={i}>
          <circle cx={x} cy={y} r={r * 1.6 * k} fill="#ff6b3d" opacity={0.25} filter="url(#glow2)" /><circle cx={x} cy={y} r={r * k} fill="#7a2a1c" stroke="#b5462a" strokeWidth={6} /></g>; })}
      </svg>
    </div>);
};
const Pele = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const bq = W(5, 'queimaduras'), gl = W(5, 'galhos'), lb = W(5, 'Lichtenberg');
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #1a2a4a, #070b17 80%)" len={len} t={t} zoom={0.04}>
      <Full>
        {[...Array(12)].map((_, i) => <line key={i} x1={540} y1={700} x2={540 + Math.cos(i * 0.524 + t * 0.1) * 900} y2={700 + Math.sin(i * 0.524 + t * 0.1) * 900} stroke="#2a3f6a" strokeWidth={2} />)}
        <circle cx={540} cy={700} r={385} fill="#0b1426" stroke={INK} strokeWidth={14} />
        <circle cx={540} cy={700} r={370} fill="none" stroke="#6ff3ff" strokeWidth={5} opacity={0.6} />
      </Full>
      <Vignette />
      <div style={{ position: 'absolute', left: 540 - 370, top: 700 - 370, width: 740, height: 740, borderRadius: '50%', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: -170, top: -330, width: 1080, height: 1920 }}><SkinBlock t={t} lich={lerp(t, gl - 0.3, lb + 0.6, 0, 1, Easing.out(Easing.quad))} burns={lerp(t, bq - 0.1, bq + 0.8, 0, 1)} /></div>
      </div>
      <div style={{ position: 'absolute', left: 230, top: 1000, fontFamily: FONT, fontWeight: 800, fontSize: 26, color: '#6ff3ff', letterSpacing: 2 }}>● AMPLIAÇÃO</div>
      <TopCard from={A(5) + 0.1} to={lb} title="Na pele" value={t < gl ? 'queimaduras' : 'marcas em galhos'} color="#d63c55" />
      <TopCard from={lb} title="São as figuras de" value="Lichtenberg" color="#d63c55" />
      <Pop at={bq} style={{ left: 70, top: 1230 }}><Pill text="queimaduras" bg="#7a2a1c" color="#fff" size={38} /></Pop>
      <Pop at={gl} style={{ left: 70, top: 1340 }}><Pill text="marcas em galhos" bg="#d63c55" color="#fff" size={38} /></Pop>
      <Corner bubbles={[['Olha só!', gl, lb + 1]]} />
    </Scene>);
};

// ================= 6. onda de choque e tímpanos =================
const Ouvido = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const wv = W(6, 'onda'), rp = W(6, 'romper');
  const arrive = (rp + wv) / 2 + 0.2;
  const vib = t > arrive && t < rp ? Math.sin(t * 60) * 10 : 0;
  const torn = cl01((t - rp) / 0.25);
  const sh = t > rp && t < rp + 0.35 ? Math.sin(t * 80) * 10 : 0;
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #3b2a5e, #0d0a1f 80%)" len={len} t={t} zoom={0.05}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${sh}px)` }}>
        <Full>
          <rect x={-20} y={420} width={1120} height={560} rx={40} fill="#f0b996" stroke={INK} strokeWidth={8} />
          <path d="M-20 600 L560 610 L560 790 L-20 800 Z" fill="#5a2b3a" stroke={INK} strokeWidth={7} />
          <path d="M-20 615 L540 622 L540 778 L-20 785 Z" fill="#7a3a4c" />
          {t > wv && [...Array(5)].map((_, i) => { const x = (t - wv - i * 0.18) * (560 / (arrive - wv)) - 40; return x > -40 && x < 600 && <path key={i} d={`M${x} 615 Q${x + 60} 700 ${x} 785`} stroke="#fff" strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.9 - i * 0.12} />; })}
          <g transform={`translate(575 700)`}>
            {torn < 1 && <ellipse cx={vib * 0.5} cy={0} rx={18 + Math.abs(vib)} ry={120} fill="#ffc2c8" stroke={INK} strokeWidth={7} opacity={1 - torn} />}
            {torn > 0 && <g>
              <path d={`M0 -120 Q${-20 - torn * 25} -60 ${-8 - torn * 20} -14 L6 -6 L-6 6 L${4 - torn * 18} 120`} fill="none" stroke={INK} strokeWidth={7} />
              <path d={`M${-10 - torn * 30} -120 Q${-40 - torn * 40} -60 ${-30 - torn * 30} -20 L${-24 - torn * 30} 0`} fill="#ffc2c8" stroke={INK} strokeWidth={6} />
              <path d={`M${10 + torn * 30} 120 Q${40 + torn * 40} 60 ${30 + torn * 30} 20 L${24 + torn * 30} 0`} fill="#ffc2c8" stroke={INK} strokeWidth={6} />
              {[...Array(10)].map((_, i) => { const a = hash(i, 3) * 6.28; const d = torn * (40 + hash(i, 4) * 90); return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={7} fill="#ff2d55" opacity={1 - cl01((t - rp) / 1.2)} />; })}
            </g>}
          </g>
          <path d="M610 690 Q650 640 690 680 L720 650 Q750 630 770 660 L790 700" stroke={INK} strokeWidth={22} fill="none" strokeLinecap="round" />
          <path d="M610 690 Q650 640 690 680 L720 650 Q750 630 770 660 L790 700" stroke="#fff4dd" strokeWidth={12} fill="none" strokeLinecap="round" />
          <g transform="translate(880 700)">
            {[...Array(4)].map((_, i) => <circle key={i} r={90 - i * 22} fill="none" stroke={INK} strokeWidth={22} strokeDasharray={`${(90 - i * 22) * 5} 999`} transform={`rotate(${i * 60})`} />)}
            {[...Array(4)].map((_, i) => <circle key={'c' + i} r={90 - i * 22} fill="none" stroke="#ffb3c6" strokeWidth={12} strokeDasharray={`${(90 - i * 22) * 5} 999`} transform={`rotate(${i * 60})`} />)}
          </g>
        </Full>
        <div style={{ position: 'absolute', left: 60, top: 840, fontFamily: FONT, fontWeight: 900, fontSize: 34, color: INK }}>CANAL DO OUVIDO</div>
        <Pop at={A(6) + 0.3} style={{ left: 470, top: 455 }}><Pill text="tímpano" bg="#fff" color={INK} size={32} /></Pop>
      </div>
      <TopCard from={A(6) + 0.1} to={rp} title="E a" value="onda de choque" color="#7c4dff" />
      <TopCard from={rp} title="Pode romper os" value="tímpanos" color="#ff2d55" />
      <Corner react={t > rp ? 'wow' : undefined} bubbles={[['BUM!', wv + 0.2, wv + 1.6]]} />
      <Flash a={flashOf(t, [rp]) * 0.4} color="#fff" />
    </Scene>);
};

// ================= 7. a surpresa: 9 em cada 10 sobrevivem =================
const Pic = ({ c = '#2ec4b6' }) => <g><circle cy={-70} r={28} fill={c} stroke={INK} strokeWidth={6} /><path d="M-40 0 Q-40 -38 0 -38 Q40 -38 40 0 L40 40 L-40 40 Z" fill={c} stroke={INK} strokeWidth={6} /></g>;
const Surpresa = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const nv = W(7, 'nove'), sb = W(7, 'sobrevivem');
  return (
    <Scene bg="linear-gradient(#2a6bff, #63b3ff 55%, #b9e2ff)" len={len} t={t} zoom={0.04}>
      <Full>
        <g transform={`rotate(${t * 12} 540 760)`}>{[...Array(16)].map((_, i) => <path key={i} d="M540 760 L3200 460 L3200 1060 Z" fill="#fff" opacity={i % 2 ? 0.1 : 0.04} transform={`rotate(${i * 22.5} 540 760)`} />)}</g>
        {[...Array(10)].map((_, i) => { const x = 180 + (i % 5) * 180, y = 520 + Math.floor(i / 5) * 230; const s = pop(f, nv - 0.3 + i * 0.05); const ok = i < 9 && t > nv + 0.25 + i * 0.12;
          return <g key={i} transform={`translate(${x} ${y}) scale(${s * (ok ? 1.06 : 1)})`}><Pic c={i === 9 ? '#9aa3b2' : ok ? '#2ec4b6' : '#dfe6ee'} />
            {ok && <g transform="translate(34 -98)"><circle r={24} fill="#fff" stroke={INK} strokeWidth={5} /><path d="M-11 0 L-3 9 L12 -9" stroke="#1aa37a" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>}</g>; })}
      </Full>
      <TopCard from={A(7) + 0.05} to={nv} title="Mas aqui vai" value="a surpresa!" color="#1f4fd1" />
      <TopCard from={nv} title="Cerca de" value={t < sb ? '9 em cada 10' : '9 em 10 sobrevivem'} color="#1aa37a" />
      <Sabetudo x={540} y={1990} s={0.92} react={t < A(7) + 1.2 || t > sb ? 'wow' : undefined} />
    </Scene>);
};

// ================= 8. corrente pela superfície + sequelas =================
const Superficie = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const fo = W(8, 'por'), sq = A(9), dr = W(9, 'dor'), mm = W(9, 'memória');
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #0f2a5e, #050b1f 80%)" len={len} t={t} zoom={0.04}>
      <HoloBg t={t} />
      <Vignette />
      <Holo t={t} surface={lerp(t, fo - 0.3, fo + 0.1, 0, 1) * (t < sq + 0.3 ? 1 : 0.25)} heart={lerp(t, 0.3, 0.8, 0, 1) * (t < sq ? 1 : 0.4)} pain={lerp(t, dr - 0.2, dr + 0.1, 0, 1)} mem={lerp(t, mm - 0.2, mm + 0.1, 0, 1)} />
      <TopCard from={A(8) + 0.1} to={sq} title="Boa parte da corrente" value="passa por fora" color="#ffb703" sub="pela superfície da pele" />
      <TopCard from={sq} title="Mesmo assim, muitos ficam com" value="sequelas" color="#ff2d55" />
      <Pop at={fo + 0.4} style={{ left: 600, top: 1180 }}><Pill text="superfície" bg="#ffe66d" color={INK} size={34} /></Pop>
      <Pop at={dr} style={{ left: 50, top: 1240 }}><Pill text="dor crônica" bg="#ff2d55" color="#fff" size={36} /></Pop>
      <Pop at={mm} style={{ left: 50, top: 440 }}><Pill text="memória" bg="#b388ff" color="#fff" size={36} /></Pop>
      <Corner react={t > sq ? 'serious' : undefined} bubbles={[['Por fora!', fo + 0.3, sq - 0.1]]} />
    </Scene>);
};

// ================= 9. primeiros socorros =================
const Lying = ({ press = 0 }) => <g>
  <ellipse cx={540} cy={905} rx={380} ry={26} fill="#000" opacity={0.12} />
  <path d="M600 800 L880 800 Q900 802 900 822 L900 868 Q900 888 880 888 L600 888 Z" fill="#3d5a80" stroke={INK} strokeWidth={7} />
  <path d={`M330 790 L620 790 Q640 ${790 + press * 10} 640 ${812 + press * 8} L640 870 Q640 890 620 890 L330 890 Q310 890 310 870 L310 810 Q310 790 330 790 Z`} fill="#ff8c42" stroke={INK} strokeWidth={7} />
  <circle cx={240} cy={835} r={62} fill="#f0b996" stroke={INK} strokeWidth={7} />
  <path d="M190 800 Q240 760 290 795 Q260 780 240 790 Q215 778 190 800 Z" fill="#5b3a29" stroke={INK} strokeWidth={5} />
  <path d="M212 836 q10 8 20 0 M250 836 q10 8 20 0" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
</g>;
// mãos sobrepostas no centro do peito, braços esticados vindo de quem socorre (fora do quadro)
const Hands = ({ y = 0 }) => <g transform={`translate(0 ${y})`}>
  {[0, 30].map(dy => <g key={dy}><line x1={478} y1={700 + dy * 0.3} x2={830} y2={560 + dy} stroke={INK} strokeWidth={66} strokeLinecap="round" />
    <line x1={478} y1={700 + dy * 0.3} x2={830} y2={560 + dy} stroke="#2ec4b6" strokeWidth={52} strokeLinecap="round" /></g>)}
  <ellipse cx={482} cy={752} rx={62} ry={34} fill="#f0b996" stroke={INK} strokeWidth={6} />
  <ellipse cx={490} cy={730} rx={58} ry={32} fill="#e8a882" stroke={INK} strokeWidth={6} />
  {[-30, -10, 10, 30].map(dx => <path key={dx} d={`M${490 + dx} 712 q4 -10 8 0`} stroke={INK} strokeWidth={4} fill="none" />)}
</g>;
const Socorro = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const tc = W(10, 'Pode'), nf = W(10, 'não'), ch = A(11), ms = W(11, 'comece');
  const reach = lerp(t, tc - 0.4, tc + 0.1, 0, 1, Easing.out(Easing.cubic));
  const cpr = t > ms ? Math.max(0, Math.sin((t - ms) * Math.PI * 2 * 1.85)) : 0;
  const ring = t > ch && t < ms ? Math.sin(t * 60) * 6 : 0;
  return (
    <Scene bg="linear-gradient(#e9f4ff, #cfe3f5 60%, #b8d3ea)" len={len} t={t} zoom={0.03}>
      <Full>
        <rect x={0} y={815} width={1080} height={260} fill="#9fbf8f" />
        <rect x={0} y={809} width={1080} height={12} fill={INK} opacity={0.15} />
        <g transform="translate(540 760) scale(1.32) translate(-540 -850)">
        <Lying press={cpr} />
        {t < ms && <g transform={`translate(${1150 - reach * 450} ${790 - reach * 60}) rotate(-20)`}>
          <rect x={0} y={-36} width={300} height={72} rx={36} fill="#2ec4b6" stroke={INK} strokeWidth={6} />
          <ellipse cx={-6} cy={0} rx={48} ry={40} fill="#f0b996" stroke={INK} strokeWidth={6} />
        </g>}
        {t > ms && <Hands y={cpr * 26} />}
        {t > ms && <g transform={`translate(360 640) scale(${0.3 * (1 + cpr * 0.15)})`}><path d={HEART} fill="url(#heartG)" stroke={INK} strokeWidth={14} /></g>}
        </g>
        {t > nf && t < ch + 0.2 && <g transform={`translate(210 470) scale(${pop(f, nf)})`}>
          <circle r={95} fill="#fff" stroke={INK} strokeWidth={8} />
          <path d="M10 -62 L-30 8 L-4 8 L-18 62 L32 -12 L6 -12 L22 -62 Z" fill="#ffd23f" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <line x1={-66} y1={-66} x2={66} y2={66} stroke="#ff2d55" strokeWidth={16} strokeLinecap="round" />
        </g>}
        {t > ch && <g transform={`translate(${210 + ring} 470) scale(${pop(f, ch)})`}>
          <rect x={-70} y={-120} width={140} height={240} rx={26} fill="#1f2a33" stroke={INK} strokeWidth={6} />
          <rect x={-56} y={-96} width={112} height={180} rx={10} fill="#7ff6ff" />
          <path d="M-22 -30 q-14 30 10 56 q20 20 34 -2 l-14 -16 l-12 8 q-14 -14 -8 -30 l10 -6 z" fill={INK} />
          {t < ms && [1, 2].map(i => <path key={i} d={`M${80 + i * 22} -40 q16 40 0 80`} stroke="#ff2d55" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(t * 30 + i)} />)}
        </g>}
      </Full>
      <TopCard from={A(10) + 0.1} to={tc} title="E se alguém" value="for atingido?" color="#1f4fd1" />
      <TopCard from={tc} to={ch} title="Pode tocar!" value="não fica eletrificado" color="#1aa37a" />
      <TopCard from={ch} to={ms} title="Primeiro" value="chame ajuda" color="#ff2d55" />
      <TopCard from={ms} title="Não respira?" value="massagem cardíaca" color="#e53935" />
      <Corner bubbles={[['Pode tocar!', tc + 0.1, nf + 0.9]]} />
    </Scene>);
};

// ================= 10. ouviu o trovão? =================
const T_FAR = boltTree(190, 620, 230, 1290, 55, 12, 40, 3);
const Trovao = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const tv = W(12, 'trovão'), pt = W(12, 'perto');
  const strikes = [A(12) + 0.2, tv - 0.3, pt + 0.4];
  const lit = Math.max(...strikes.map(s => zap(t, s)), 0.15);
  const zone = lerp(t, pt - 0.1, pt + 0.8, 0, 1, Easing.out(Easing.cubic));
  return (
    <Scene bg="#070b1f" len={len} t={t} zoom={0.05} origin="60% 60%">
      <Sky top="#060918" bot="#1d2c5c" />
      <Full>
        <Clouds t={t} y={300} lit={lit} seed={9} n={12} />
        {strikes.map((s, i) => <Bolt key={i} tree={T_FAR} grow={growAt(t, s)} a={zap(t, s)} w={7} />)}
        <circle cx={210} cy={1300} r={zone * 800} fill="#ff2d55" opacity={0.18} />
        <circle cx={210} cy={1300} r={zone * 800} fill="none" stroke="#ff2d55" strokeWidth={8} strokeDasharray="30 18" opacity={0.8 * zone} />
        {t > tv - 0.3 && [...Array(6)].map((_, i) => { const r = ((t - tv + 0.3) * 420 + i * 130) % 900; return <path key={i} d={`M${210 + r * Math.cos(-0.5)} ${1300 + r * Math.sin(-0.5)} A${r} ${r} 0 0 1 ${210 + r * Math.cos(0.15)} ${1300 + r * Math.sin(0.15)}`} stroke="#bfe3ff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.8 * (1 - r / 900)} />; })}
        <Hills y={1300} rim={lit} color="#0a0f26" />
        <Person x={800} y={1345} s={0.8} glow={zone > 0.8 ? 0.25 : 0} />
        <Rain t={t} op={0.35} />
      </Full>
      <Vignette />
      <TopCard from={A(12) + 0.1} to={pt} title="Lembre:" value="ouviu o trovão?" color="#1f4fd1" />
      <TopCard from={pt} title="Então já está" value="perto demais" color="#ff2d55" sub="perto o suficiente para ser atingido" />
      <Pop at={pt + 0.5} style={{ left: 600, top: 1420 }}><Pill text="zona de risco" bg="#ff2d55" color="#fff" size={36} /></Pop>
      <Corner react={t > pt ? 'serious' : undefined} />
      <Flash a={flashOf(t, strikes) * 0.35} />
    </Scene>);
};

// ================= 11. final: você sabia? comente! =================
const Final = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS; const { A, W } = useAt();
  const cm = W(13, 'Comente');
  const vote = t < A(13) + 0.6 ? -1 : t < A(13) + 1.3 ? 0 : t < cm ? 1 : Math.floor((t - cm) / 0.7) % 2;
  const ring = (t * 0.8) % 1;
  return (
    <Scene bg="radial-gradient(circle at 50% 70%, #ffffff, #d9e6ff 45%, #b4c9f5)" len={len} t={t} zoom={0.03}>
      <Full>{[0, 0.33, 0.66].map(k => { const r = ((ring + k) % 1); return <circle key={k} cx={540} cy={1500} r={300 + r * 700} fill="none" stroke="#9db6ef" strokeWidth={14} opacity={1 - r} />; })}</Full>
      <Show from={A(13)} style={{ left: 120, top: 150 }}>
        <div style={{ width: 840, background: '#fff', border: `7px solid ${INK}`, borderRadius: 36, padding: '26px 36px', boxShadow: `0 16px 0 ${INK}33`, fontFamily: FONT }}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}><Pill text="Você sabia?" bg="#ffd23f" color={INK} size={58} /></div>
          {['sim, já sabia', 'não fazia ideia'].map((o, i) => <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 22, margin: '12px 0', fontWeight: 900, fontSize: 44, color: INK, textTransform: 'uppercase' }}>
            <div style={{ width: 58, height: 58, borderRadius: 14, border: `6px solid ${INK}`, background: vote === i ? '#2ec4b6' : '#fff', color: '#fff', fontSize: 44, lineHeight: '50px', textAlign: 'center', transform: `scale(${vote === i ? 1.12 : 1})` }}>{vote === i ? '✓' : ''}</div>{o}</div>)}
        </div>
      </Show>
      <Show from={cm} style={{ left: 0, width: 1080, top: 620, display: 'flex', justifyContent: 'center' }}><Card title="Comente aí embaixo" value="próximo tema" color="#1f4fd1" w={720} /></Show>
      {t > cm && <Full><g transform={`translate(900 ${830 + Math.abs(Math.sin(t * 5)) * -20}) scale(${pop(f, cm + 0.2)})`}>
        <path d="M-80 -50 Q-80 -80 -50 -80 L50 -80 Q80 -80 80 -50 L80 20 Q80 50 50 50 L-10 50 L-40 85 L-36 50 L-50 50 Q-80 50 -80 20 Z" fill="#ffd23f" stroke={INK} strokeWidth={7} />
        {[-36, 0, 36].map(x => <circle key={x} cx={x} cy={-15} r={10} fill={INK} />)}</g></Full>}
      <Sabetudo x={540} y={1990} s={1.12} react={t > cm && t < cm + 0.8 ? 'wow' : undefined} />
    </Scene>);
};

// ================= tela final =================
const End = ({ len }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const s = pop(f, 0.05); const ring = (t * 0.9) % 1;
  return (
    <Scene bg="radial-gradient(circle at 50% 40%, #2b4fd1, #0b1a52 80%)" len={len} t={t}>
      <Full>
        <circle cx={540} cy={1250} r={260 + ring * 320} fill="none" stroke="#ffd23f" strokeWidth={10} opacity={1 - ring} />
        <g transform={`translate(170 760) scale(${pop(f, 0.3)})`}><path d="M-60 0 C-60 -50 -10 -60 0 -40 C10 -60 60 -50 60 0 C60 40 20 55 0 50 C-20 55 -60 40 -60 0 Z" fill="#ffb3c6" stroke={INK} strokeWidth={6} /><path d="M0 -40 L0 48 M-35 -15 Q-20 0 -35 15 M35 -15 Q20 0 35 15" stroke={INK} strokeWidth={5} fill="none" /></g>
        <g transform={`translate(910 820) scale(${pop(f, 0.4)})`}><rect x={-62} y={-44} width={124} height={88} rx={22} fill="#1f2a33" stroke="#fff" strokeWidth={4} /><path d="M-14 -22 L24 0 L-14 22 Z" fill="#fff" /></g>
      </Full>
      <div style={{ position: 'absolute', left: 0, width: 1080, top: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, transform: `scale(${0.3 + 0.7 * Math.min(1.05, s)})` }}>
        <Pill text="Siga o Sr. SabeTudo" bg="#ffd23f" color={INK} size={62} />
        <div style={{ background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, padding: '14px 34px', fontFamily: FONT, fontWeight: 900, fontSize: 42, color: INK, textTransform: 'uppercase', textAlign: 'center' }}>Qual será a próxima<br /><span style={{ color: '#1f4fd1', fontSize: 58 }}>curiosidade?</span></div>
      </div>
      <Sabetudo x={540} y={1990} s={1.12} talk={false} />
    </Scene>);
};

const SCENES = { hook: Hook, descarga: Descarga, coracao: Coracao, nervos: Nervos, pele: Pele, ouvido: Ouvido, surpresa: Surpresa, superficie: Superficie, socorro: Socorro, trovao: Trovao, final: Final, end: End };
const TR = { descarga: ['flash', '#e8f4ff'], coracao: ['flash', '#ffffff'], nervos: ['wipe', '#6ff3ff'], pele: ['wipe', '#ffd23f'], ouvido: ['wipe', '#b388ff'], surpresa: ['flash', '#ffffff'],
  superficie: ['wipe', '#6ff3ff'], socorro: ['wipe', '#2ec4b6'], trovao: ['flash', '#e8f4ff'], final: ['wipe', '#ffd23f'], end: ['wipe', '#ffd23f'] };
const Transition = ({ kind, color }) => {
  const t = useCurrentFrame() / FPS;
  if (t > 0.45) return null;
  if (kind === 'flash') return <AbsoluteFill style={{ background: color, opacity: 1 - cl01(t / 0.4) }} />;
  return <AbsoluteFill style={{ background: color, transform: `translateX(${-cl01(t / 0.34) * 1080}px)` }} />;
};

export const Video = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Defs />
    {SC.map(s => {
      const C = SCENES[s.name]; const tr = TR[s.name];
      const from = Math.round(s.t0 * FPS);
      return <Sequence key={s.name} from={from} durationInFrames={Math.round(s.t1 * FPS) - from}>
        <SceneCtx.Provider value={from / FPS}><AbsoluteFill><C len={s.t1 - s.t0} />{tr && <Transition kind={tr[0]} color={tr[1]} />}</AbsoluteFill></SceneCtx.Provider>
      </Sequence>;
    })}
    <Captions />
  </AbsoluteFill>);
