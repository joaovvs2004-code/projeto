import React from 'react';
import { AbsoluteFill, useCurrentFrame, spring } from 'remotion';
import { FPS, INK, FONT, lerp, cl01, hash, pop, useAt, Full, Cam, Port, Show, Pop, Pill, Card, TopPill, Transition } from './lib';
import { Ocean, Snow, Vignette, Bubbles, beat, Angler, Viper, GlassSquid, Jelly, Lantern, Fish, Eye, SubExt, Courage, Gauge, CornerPort, dep, mixc, sunK, fmt, GodRays, Caustics } from './fx';

export const eo = u => 1 - (1 - cl01(u)) ** 3;
export const useS = name => { const { W, off } = useAt(); const t = useCurrentFrame() / FPS; return { t, T: t + off, w: (word, n = 0) => W(name, word, n) }; };
// anel de onda de pressão
export const Ring = ({ x, y, t, t0, dur = 0.6, r0 = 20, r1 = 600, color = '#fff', w = 24 }) => {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return null;
  return <circle cx={x} cy={y} r={r0 + (r1 - r0) * eo(u)} fill="none" stroke={color} strokeWidth={w * (1 - u)} opacity={1 - u} />;
};
export const shakeAt = (t, t0, dur = 0.35, amp = 18) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return [0, 0]; const k = amp * (1 - u); return [Math.sin(t * 90) * k, Math.cos(t * 77) * k]; };
const Drops = ({ r }) => <svg width={2 * r} height={2 * r} style={{ position: 'absolute', left: 0, top: 0 }}>{[...Array(14)].map((_, i) => { const x = r * 0.3 + hash(i, 41) * r * 1.4, y = r * 0.3 + hash(i, 42) * r * 1.4, rr = 5 + hash(i, 43) * 9; return <g key={i}><circle cx={x} cy={y} r={rr} fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.5)" strokeWidth={2} /><circle cx={x - rr * 0.3} cy={y - rr * 0.3} r={rr * 0.3} fill="#fff" opacity={0.8} /></g>; })}</svg>;

// ===== C01 · O chamado: a isca do peixe-diabo revela o Sr. SabeTudo na escotilha =====
export const Chamado = () => {
  const { t, w } = useS('chamado'); const F = useCurrentFrame(); const tu = w('Tudo');
  const lure = lerp(t, 0.03, 0.22, 0, 1); const lx = 300 + Math.sin(t * 2.2) * 30, ly = 560 + Math.cos(t * 2.2) * 10;
  const reveal = lerp(t, 0.1, tu, 110, 560) + lerp(t, tu, tu + 0.35, 0, 700);
  const hit = spring({ frame: (t - tu) * FPS, fps: FPS, config: { damping: 9, stiffness: 180 } });
  const on = t >= tu;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Cam z={1 + t * 0.05 + (t > tu ? 0.05 * hit : 0)} origin="50% 45%">
        <Ocean d={3500} snow={0.7} />
        <Port cx={600} cy={830} r={300} react={on ? 'wow' : undefined} light={on ? 1 : lerp(t, 0.2, tu, 0.25, 0.7)} warm={on ? 1 : 0} reflect={<Drops r={300} />} />
        <Full><g transform={`translate(${lx - 1.1 * 235} ${ly + 1.1 * 175}) scale(1.1)`}><Angler lure={lure} T={t} lit={0.6 * lure} /></g></Full>
        <AbsoluteFill style={{ background: `radial-gradient(circle at ${lx}px ${ly}px, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${reveal * 0.3}px, rgba(0,0,0,.97) ${reveal}px)` }} />
        <Full style={{ mixBlendMode: 'screen' }}>
          <circle cx={lx} cy={ly} r={260} fill="url(#lureG)" opacity={lure * (0.85 + 0.15 * Math.sin(t * 9))} />
          <Ring x={lx} y={ly} t={t} t0={0.05} dur={0.9} r1={500} color="#7ff6ff" w={16} />
          {on && <circle cx={600} cy={830} r={420} fill="url(#gY)" opacity={0.5 * (1 - cl01((t - tu) / 0.5))} />}
        </Full>
        <Snow layer={2} k={0.6} />
      </Cam>
      <Vignette />
    </AbsoluteFill>);
};

// ===== C02 · A pergunta: recua pela escotilha e revela o abismo; "?" de bolhas =====
const QPTS = (() => {
  const p = [];
  for (let a = -200; a <= 70; a += 15) { const r = a * Math.PI / 180; p.push([540 + Math.cos(r) * 140, 260 + Math.sin(r) * 140]); }
  for (let k = 1; k <= 5; k++) p.push([540 + Math.cos(70 * Math.PI / 180) * 140 * (1 - k / 5), 260 + Math.sin(70 * Math.PI / 180) * 140 + k * 26]);
  p.push([540, 530]); return p;
})();
export const Pergunta = () => {
  const { t, T, w } = useS('pergunta'); const F = useCurrentFrame(); const tp = w('profundas'), tq = w('oceano');
  const u = eo(t / 1.0); const s = 2.8 + (0.66 - 2.8) * u; const x = 606 + (540 - 606) * u; const y = 882 + (780 - 882) * u + Math.sin(t * 2) * 8 * u;
  const open = eo((t - tp) / 0.7); const tilt = -170 * open;
  return (
    <AbsoluteFill>
      <Cam y={tilt * 0.6} z={1 + 0.03 * t}>
        <Ocean d={lerp(t, 0, tp + 0.5, 250, 700)} rays={0.55} caus={0.35} />
        <Full>
          <rect x={0} y={1100 - open * 260} width={1080} height={1400} fill="url(#abyssG)" opacity={0.4 + 0.6 * open} />
          <path d={`M-40 2000 L-40 ${1250 - open * 200} Q120 ${1200 - open * 150} 200 ${1350 - open * 100} L${330 - open * 120} 2000 Z`} fill="#06111f" stroke="#0e2238" strokeWidth={6} />
          <path d={`M1120 2000 L1120 ${1180 - open * 200} Q960 ${1150 - open * 150} 900 ${1320 - open * 100} L${760 + open * 120} 2000 Z`} fill="#06111f" stroke="#0e2238" strokeWidth={6} />
          <ellipse cx={540} cy={1650} rx={420 * open} ry={140 * open} fill="#000" filter="url(#b30)" />
        </Full>
        <SubExt x={x} y={y} s={s} T={T} />
        <Bubbles x={x - 230 * s} y={y} n={10} rise={600} t0={0.5} size={0.8} />
        <Bubbles x={x + 230 * s} y={y} n={10} rise={600} t0={0.6} size={0.8} seed={4} />
      </Cam>
      {t >= tq - 0.1 && <Full style={{ transform: `translateY(${(1 - eo((t - tq + 0.1) / 0.55)) * 700}px)` }}>
        {QPTS.map(([px, py], i) => { const a = pop(F, tq - 0.1 + i * 0.012); const r = (i === QPTS.length - 1 ? 30 : 17 + hash(i, 3) * 8) * a; const wx = px + Math.sin(t * 4 + i) * 4;
          return <g key={i}><circle cx={wx} cy={py} r={r} fill="rgba(210,245,255,.25)" stroke="#fff" strokeWidth={4} /><circle cx={wx - r * 0.35} cy={py - r * 0.35} r={r * 0.25} fill="#fff" /></g>; })}
      </Full>}
      <Snow layer={2} k={0.7} />
      <Vignette k={0.7} />
    </AbsoluteFill>);
};

// ===== C03 · Desafio de coragem: medidor de coragem e linha pontilhada até o fundo =====
export const Coragem = () => {
  const { t, w } = useS('coragem'); const F = useCurrentFrame(); const tc = w('coragem'), tl = w('lugar'), tp = w('profundo');
  const m = eo((t - tc) / 0.5); const go = eo((t - tl + 0.08) / 0.5);
  const r = 270 + (150 - 270) * go, cy = 700 + (330 - 700) * go;
  const b = beat(t, 96); const lineEnd = cy + r + 40 + (1780 - cy - r - 40) * eo((t - tl) / (tp - tl + 0.05));
  return (
    <AbsoluteFill>
      <Ocean d={lerp(t, 0, 3.6, 700, 1400)} rays={0.25} caus={0.15} />
      <Full><rect x={0} y={900} width={1080} height={1100} fill="url(#abyssG)" opacity={0.5 + 0.5 * go} /></Full>
      <Port cx={540} cy={cy} r={r} react={t > tc && t < tl ? 'serious' : undefined} />
      {t > tl - 0.1 && <Full>
        <line x1={540} y1={cy + r + 40} x2={540} y2={lineEnd} stroke="#ffd23f" strokeWidth={12} strokeDasharray="4 30" strokeLinecap="round" strokeDashoffset={-t * 60} filter="url(#glowU)" />
        {t > tp && <g transform={`translate(540 ${1780 + Math.sin(t * 6) * 6})`}>
          <circle r={70 + 30 * ((t * 1.6) % 1)} fill="none" stroke="#ff4d4d" strokeWidth={6} opacity={1 - ((t * 1.6) % 1)} />
          <g transform={`scale(${pop(F, tp)})`}><text y={10} textAnchor="middle" fontSize={120}>📍</text></g>
        </g>}
      </Full>}
      {t > tc - 0.05 && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - m) * 900}px) translateY(${-go * 600}px)`, opacity: 1 - go }}>
        <Courage x={540} y={250} w={680} val={0.5 + 0.38 * Math.sin(t * 4.3) * (0.6 + 0.4 * b)} glow={b} />
      </div>}
      <Full><Ring x={540} y={250} t={t} t0={tc + 0.2} dur={0.6} r1={700} color="#fff" w={30} /></Full>
      <Snow layer={2} k={0.7} />
      <Vignette k={0.65 + 0.3 * b} />
      <Transition kind="flash" color="#bfefff" />
    </AbsoluteFill>);
};

// ===== C04 · Criaturas de outro planeta =====
const CR = [
  { C: p => <Angler {...p} lure={p.lit} />, y: 470, dir: 1, a: 0.10, b: 1.25, flash: 'tão', s: 1.25 },
  { C: p => <GlassSquid T={p.T} xray={p.lit} />, y: 760, dir: -1, a: 0.42, b: 1.65, flash: 'estranhas', s: 0.95, rot: -90 },
];
export const Criaturas = () => {
  const { t, T, w } = useS('criaturas'); const F = useCurrentFrame(); const tcr = w('criaturas'), tou = w('outro'), tpl = w('planeta');
  const dive = cl01(1 - (t - (tcr - 0.6)) / 0.5); const crane = eo((t - (w('que') - 0.2)) / (tou - w('que') + 0.3));
  const jy = -500 + (560 + 500) * crane; const planet = eo((t - tpl) / 0.5);
  return (
    <AbsoluteFill style={{ background: '#020812' }}>
      <Ocean d={1600} snow={0.8} />
      <Full><circle cx={540} cy={700} r={700} fill="url(#gC)" opacity={0.18 * (1 - crane)} /></Full>
      {dive > 0 && <Full opacity={dive}>
        <line x1={540} y1={-100} x2={540} y2={2000} stroke="#ffd23f" strokeWidth={12} strokeDasharray="4 30" strokeLinecap="round" strokeDashoffset={t * 900} filter="url(#glowU)" />
        {[...Array(26)].map((_, i) => { const x = hash(i, 51) * 1080, L = 120 + hash(i, 52) * 300; const y = ((hash(i, 53) * 2400 - t * 2600) % 2400 + 2400) % 2400 - 300; return <line key={i} x1={x} y1={y} x2={x} y2={y + L} stroke="#cfefff" strokeWidth={3 + hash(i, 54) * 4} opacity={0.35} strokeLinecap="round" />; })}
      </Full>}
      <Full>
        {CR.map((c, i) => {
          const u = (t - (tcr + c.a - 0.1)) / c.b; if (u < 0 || u > 1) return null;
          const x = c.dir > 0 ? -450 + u * 2000 : 1530 - u * 2000; const tf = w(c.flash); const lit = cl01(1 - Math.abs(t - tf - 0.12) / 0.35);
          return <g key={i} transform={`translate(${x} ${c.y + Math.sin(u * 6) * 20}) rotate(${c.rot || 0}) scale(${c.s * (c.dir > 0 ? 1 : -1)} ${c.s})`}>
            <g filter="url(#glowS)" opacity={0.5}>{c.C({ T: t, sil: true, lit: 0 })}</g>
            {c.C({ T: t, sil: lit < 0.05, lit })}
            {lit > 0 && <circle r={380} fill="url(#gW)" opacity={lit * 0.6} />}
          </g>;
        })}
        {(() => { const u = (t - (tcr + 0.7)) / 1.7; if (u < 0 || u > 1) return null; const tf = w('estranhas') + 0.25; const lit = cl01(1 - Math.abs(t - tf - 0.1) / 0.35);
          return <g transform={`translate(${760} ${1700 - u * 2100}) scale(0.9)`}><Jelly T={t} r={150} glow={lit} sil={lit < 0.05} pink />{lit > 0 && <circle r={400} fill="url(#gW)" opacity={lit * 0.5} />}</g>; })()}
      </Full>
      {crane > 0 && <AbsoluteFill style={{ opacity: cl01(crane * 2) }}>
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, #08001a, #10022a 55%, #02040c)' }} />
        <Full>
          {[...Array(90)].map((_, i) => <circle key={i} cx={hash(i, 61) * 1080} cy={hash(i, 62) * 1300 + (1 - crane) * 400} r={1.5 + hash(i, 63) * 3.5} fill={i % 3 ? '#bff6ff' : '#ffb8f2'} opacity={0.4 + 0.6 * Math.sin(t * 3 + i) ** 2} />)}
          <g transform={`translate(540 ${jy}) scale(${1 + planet * 0.05})`}>
            <ellipse cx={0} cy={-40} rx={560 + planet * 40} ry={120 + planet * 10} fill="none" stroke="#ffd6fb" strokeWidth={10} opacity={planet * 0.8} filter="url(#glowS)" transform="rotate(-12)" />
            <Jelly T={t} r={330} glow={0.6 + 0.4 * planet} pink />
          </g>
          <g transform={`translate(0 ${(1 - crane) * 700})`}>
            <path d="M-20 1920 L-20 1520 Q120 1430 230 1500 Q330 1380 470 1470 Q600 1400 700 1490 Q860 1360 1100 1480 L1100 1920 Z" fill="#14062a" stroke="#3a1a6a" strokeWidth={6} />
            {[[140, 1500], [330, 1440], [520, 1480], [690, 1470], [880, 1430], [990, 1470]].map(([x, y], i) => <g key={i}>
              <path d={`M${x} ${y + 40} Q${x + 10 * Math.sin(t * 2 + i)} ${y - 40} ${x + 5} ${y - 90 - (i % 3) * 30}`} stroke="#5b2a9a" strokeWidth={14} fill="none" strokeLinecap="round" />
              <circle cx={x + 5} cy={y - 90 - (i % 3) * 30} r={14} fill={i % 2 ? '#4dff9a' : '#3ff0ff'} filter="url(#glowS)" />
            </g>)}
          </g>
          <Ring x={540} y={jy} t={t} t0={tpl} dur={0.9} r0={340} r1={900} color="#ffd6fb" w={20} />
        </Full>
      </AbsoluteFill>}
      <Snow layer={2} k={0.6} />
      <CornerPort react={t > w('estranhas') && t < tou ? 'wow' : undefined} />
      <Vignette k={0.7} />
    </AbsoluteFill>);
};

// ===== C05 · Suspiro misterioso: luz falha e um olho enorme se abre perto do vidro =====
export const Suspiro = () => {
  const { t } = useS('suspiro'); const F = useCurrentFrame();
  const flick = (t > 0.12 && t < 0.2) || (t > 0.4 && t < 0.5) ? 0.12 : 1;
  const open = eo((t - 0.6) / 0.45); const [sx, sy] = [Math.sin(t * 37) * 3, Math.cos(t * 41) * 3];
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Cam x={sx} y={sy} z={1.02 + t * 0.03}>
        <Ocean d={6000} snow={0.5} />
        <Full><circle cx={880} cy={380} r={700} fill="url(#gY)" opacity={0.35 * open} /></Full>
        <Full><g transform={`translate(880 360) rotate(-8)`}><Eye open={open} T={t} r={190} look={-0.6 * open} /></g></Full>
        <Port cx={480} cy={860} r={300} react="sweat" light={flick} reflect={<div style={{ position: 'absolute', left: 330, top: 40, width: 220, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,60,.55), rgba(255,190,60,0) 70%)', opacity: open }} />} />
        <Bubbles x={480} y={1180} n={16} spread={300} rise={900} rate={0.9} t0={0.1} t1={1.1} size={1.1} />
        <Snow layer={2} k={0.5} />
      </Cam>
      <Vignette k={1} />
      <Transition kind="ink" />
    </AbsoluteFill>);
};

// ===== C06 · Mergulho: ele chama, o submarino afunda e a câmera atravessa a linha d'água =====
export const Mergulho = () => {
  const { t, T, w } = useS('mergulho'); const F = useCurrentFrame(); const td = w('descobrir');
  const wl = 760 - eo((t - td + 0.05) / 0.6) * 1200; const splash = t - td;
  return (
    <AbsoluteFill>
      <Ocean d={lerp(t, td, td + 0.8, 0, 40)} />
      <Full>
        <rect x={0} y={-10} width={1080} height={Math.max(0, wl + 10)} fill="#bdeeff" />
        <rect x={0} y={-10} width={1080} height={Math.max(0, wl + 10)} fill="url(#rayG)" opacity={0.6} />
        <circle cx={850} cy={wl - 760} r={110} fill="#fff6c8" filter="url(#glowL)" />
        <path d={`M-20 ${wl} ${[...Array(24)].map((_, i) => `Q${i * 50 + 25 - 20} ${wl - 22 * Math.sin(t * 5 + i)} ${(i + 1) * 50 - 20} ${wl}`).join(' ')} L1100 ${wl + 60} L-20 ${wl + 60} Z`} fill="#7fdcf5" opacity={0.9} />
        <path d={`M-20 ${wl + 30} L1100 ${wl + 30}`} stroke="#fff" strokeWidth={10} opacity={0.5} filter="url(#b4)" />
      </Full>
      <SubExt x={540} y={820 + Math.sin(t * 3) * 10 - eo((t - td) / 0.5) * 100} s={1.0} rot={Math.sin(t * 2) * 2} wave={t < td ? 1 : 0} T={T} />
      {splash > 0 && splash < 0.8 && <Full>
        {[...Array(30)].map((_, i) => { const a = -Math.PI / 2 + (hash(i, 71) - 0.5) * 2.2; const v = 900 + hash(i, 72) * 900; const x = 540 + Math.cos(a) * v * splash; const y = wl + 200 + Math.sin(a) * v * splash + 1600 * splash * splash; return <circle key={i} cx={x} cy={y} r={10 + hash(i, 73) * 18} fill="#eafaff" opacity={1 - splash / 0.8} />; })}
      </Full>}
      <Bubbles x={540} y={1100} n={34} spread={700} rise={1300} rate={1.2} t0={td} size={1.4} seed={9} />
      {splash > 0 && <AbsoluteFill style={{ opacity: cl01(1 - (splash - 0.1) / 0.7) }}>
        <Full>{[...Array(9)].map((_, i) => { const x = hash(i, 81) * 1080, y = hash(i, 82) * 1800, r = 60 + hash(i, 83) * 110; return <g key={i}><circle cx={x} cy={y + splash * 120} r={r} fill="rgba(220,250,255,.18)" stroke="rgba(255,255,255,.6)" strokeWidth={4} /><ellipse cx={x - r * 0.3} cy={y - r * 0.35 + splash * 120} rx={r * 0.3} ry={r * 0.18} fill="#fff" opacity={0.7} /></g>; })}</Full>
      </AbsoluteFill>}
      <TopPill from={0.25} to={1.55} top={170} text="🤿 MERGULHO INICIADO" bg="#ffd23f" color={INK} size={46} />
      <Transition kind="flash" />
    </AbsoluteFill>);
};

// ===== C07 · A luz vai sumindo: cores desbotam, zonas passam, faróis acendem =====
export const Descida = () => {
  const { t, T, w } = useS('descida'); const F = useCurrentFrame(); const d = dep(T); const tl = w('luz'), tc = w('chegar'), te = w('escuridão'), tk = w('completa');
  const dark = lerp(t, te, tk, 0, 0.6); const lights = t > tk + 0.08 ? 1 : 0; const sk = sunK(d);
  const fishC = mixc('#ff8a3d', '#3d5a78', cl01(d / 260));
  const coneMask = 'url(#descCone)';
  return (
    <AbsoluteFill>
      <Ocean />
      <Full>
        {[...Array(16)].map((_, i) => { const u = (t - 0.05 - (i % 4) * 0.08) / 2.2; if (u < 0 || u > 1) return null; const x = 120 + (i % 8) * 110 + Math.sin(u * 8 + i) * 20; const y = 2000 - u * 2400 + Math.floor(i / 8) * 140;
          return <g key={i} transform={`translate(${x} ${y}) rotate(-90)`}><Fish T={T + i} c={fishC} s={0.9} /></g>; })}
      </Full>
      <AbsoluteFill style={{ background: '#000', opacity: dark }} />
      <SubExt x={540} y={640 + Math.sin(t * 1.6) * 10} s={0.95} rot={Math.sin(t * 1.2) * 1.5} lights={lights} T={T} />
      <Full>
        <defs><mask id="descCone"><rect width={1080} height={1920} fill="#000" />
          <g filter="url(#b16)"><polygon points="789,750 1750,1300 1010,2050" fill="#fff" /><polygon points="291,750 -670,1300 70,2050" fill="#fff" /></g></mask></defs>
      </Full>
      {lights > 0 && <Snow layer={1} k={1} mask={coneMask} color="#fffbe6" />}
      {lights > 0 && <Snow layer={2} k={1} mask={coneMask} color="#fffbe6" />}
      {lights > 0 && <Full><Ring x={540} y={720} t={t} t0={tk + 0.08} dur={0.5} r1={800} color="#fffbe0" w={30} /></Full>}
      <Show from={tl - 0.15} to={tk + 0.9} style={{ right: 26, top: 200 }}>
        <div style={{ background: 'rgba(5,15,30,.6)', border: '5px solid #fff', borderRadius: 26, padding: '14px 18px', width: 300, fontFamily: FONT }}>
          <div style={{ color: '#ffd23f', fontWeight: 900, fontSize: 30, textAlign: 'center' }}>☀️ LUZ DO SOL</div>
          <div style={{ marginTop: 10, height: 34, borderRadius: 17, background: '#0b1a2a', border: '4px solid #fff', overflow: 'hidden' }}>
            <div style={{ width: `${sk * 100}%`, height: '100%', background: 'linear-gradient(90deg,#ff8a00,#ffd23f)' }} />
          </div>
          <div style={{ color: '#fff', fontWeight: 900, fontSize: 34, textAlign: 'center', marginTop: 6 }}>{Math.round(sk * 100)}%</div>
        </div>
      </Show>
      <TopPill from={tc} to={te - 0.05} top={110} text="ZONA DO CREPÚSCULO · 200 m" bg="#3fa9f5" size={40} />
      <TopPill from={te} to={tk + 0.9} top={110} text="ZONA DA MEIA-NOITE · 1.000 m" bg="#6a6cf0" size={40} />
      <Snow layer={2} k={1 - dark} />
      <Vignette k={0.5 + dark * 0.5} />
      <Transition kind="bubble" />
    </AbsoluteFill>);
};

// ===== C08 · Pressão absurda: manômetro, lata amassa, copo encolhe, garrafa implode =====
const Can = ({ c }) => { const h = 210 * (1 - 0.55 * c), wd = 110; const z = n => [...Array(7)].map((_, i) => `${(n * (wd / 2 + (i % 2 ? -14 : 8) * c)).toFixed(1)},${(-h + (h * i) / 6).toFixed(1)}`);
  return <g><polygon points={[...z(-1), ...z(1).reverse()].join(' ')} fill="#e0262f" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><ellipse cx={0} cy={-h} rx={wd / 2} ry={12} fill="#d9e2ec" stroke={INK} strokeWidth={5} /><text x={0} y={-h / 2 + 12} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff" transform={`rotate(-90 0 ${-h / 2})`}>COLA</text></g>; };
const Cup = ({ s }) => <g transform={`scale(${s})`}><polygon points="-70,-190 70,-190 48,0 -48,0" fill="#f7f7f2" stroke={INK} strokeWidth={6} strokeLinejoin="round" />{[0, 1, 2, 3].map(i => <line key={i} x1={-66 + i * 3} y1={-150 + i * 40} x2={66 - i * 3} y2={-150 + i * 40} stroke="#c9c9c0" strokeWidth={4} />)}</g>;
const Bottle = ({ c }) => { const k = 1 - 0.6 * c; const j = i => (i % 2 ? -1 : 1) * 16 * c;
  return <g><path d={`M-18 -250 L18 -250 L18 -215 Q${55 * k} -190 ${55 * k + j(1)} -140 L${55 * k + j(2)} -90 L${55 * k + j(3)} -40 L${55 * k} 0 L${-55 * k} 0 L${-55 * k + j(4)} -40 L${-55 * k + j(5)} -90 L${-55 * k + j(6)} -140 Q${-55 * k} -190 -18 -215 Z`} fill="rgba(200,240,255,.45)" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><rect x={-56 * k} y={-120} width={112 * k} height={44} fill="#1f8fd1" stroke={INK} strokeWidth={4} /><rect x={-22} y={-275} width={44} height={28} rx={6} fill="#4dbb5a" stroke={INK} strokeWidth={5} /></g>; };
export const Pressao = () => {
  const { t, T, w } = useS('pressao'); const F = useCurrentFrame(); const tp = w('pressão'), ta = w('absurda'), te = w('esmagar'), ts = w('estruturas'), tn = w('não'), tsu = w('suportá');
  const atm = 1 + dep(T) / 10; const sq = Math.sin(cl01((t - ta) / 0.5) * Math.PI) * 0.06;
  const can = eo((t - te) / 0.12), cup = 1 - 0.5 * eo((t - ts) / 0.7), bot = eo((t - tn) / 0.14);
  const [s1x, s1y] = shakeAt(t, te), [s2x, s2y] = shakeAt(t, tn, 0.4, 22); const red = t > ta && t < tsu ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
  const ok = eo((t - tsu + 0.1) / 0.4);
  return (
    <AbsoluteFill>
      <Ocean d={1500} snow={0.9} />
      <Full><circle cx={180} cy={160} r={900} fill="url(#gW)" opacity={0.18} /></Full>
      <Cam r={-5} x={s1x + s2x} y={s1y + s2y} z={1.04 - sq}>
        <Full>
          <path d="M-200 -100 Q700 960 -200 2100 L-200 2100 L-200 -100 Z" fill="url(#hullG)" stroke={INK} strokeWidth={8} />
          {[...Array(14)].map((_, i) => { const y = -40 + i * 150; const x = -200 + 450 * Math.sin(Math.PI * (y + 100) / 2200) - 50; return <circle key={i} cx={x} cy={y} r={14 + Math.sin(t * 40 + i) * (red ? 1.5 : 0)} fill="#d9e2ec" stroke={INK} strokeWidth={4} />; })}
          {ok > 0 && <g opacity={ok} filter="url(#glowS)">{[...Array(9)].map((_, i) => { const y = 60 + i * 210; const x = -200 + 450 * Math.sin(Math.PI * (y + 100) / 2200); return <path key={i} d={`M-200 ${y} L${x - 50} ${y}`} stroke="#3ff0ff" strokeWidth={10} strokeLinecap="round" />; })}
            <path d="M150 300 L151 1600" stroke="#3ff0ff" strokeWidth={10} opacity={0.7} /></g>}
          <rect x={300} y={620} width={760} height={22} rx={10} fill="#5d6b78" stroke={INK} strokeWidth={5} />
          <g transform="translate(460 900)"><Can c={can} /><rect x={-64} y={-120} width={128} height={20} rx={8} fill="#2a3440" /></g>
          <g transform="translate(690 900)"><Cup s={cup} /><rect x={-74} y={-120} width={148} height={20} rx={8} fill="#2a3440" /></g>
          <g transform="translate(920 900)"><Bottle c={bot} /><rect x={-64} y={-120} width={128} height={20} rx={8} fill="#2a3440" /></g>
          <Ring x={460} y={800} t={t} t0={te} dur={0.5} r1={500} color="#fff" w={26} />
          <Ring x={920} y={780} t={t} t0={tn} dur={0.55} r1={650} color="#bfefff" w={30} />
          {t > tn && t < tn + 0.7 && [...Array(18)].map((_, i) => { const a = hash(i, 91) * Math.PI * 2, u = (t - tn) / 0.7; return <circle key={i} cx={920 + Math.cos(a) * 420 * eo(u)} cy={780 + Math.sin(a) * 420 * eo(u)} r={6 + hash(i, 92) * 8} fill="#e8fbff" opacity={1 - u} />; })}
        </Full>
        <Full><g transform={`translate(700 330) scale(${pop(F, tp - 0.05)})`}><Gauge atm={atm} max={300} r={140} red={red} /></g></Full>
        <Show from={tp + 0.45} to={1e9} style={{ left: 470, top: 515, width: 460, display: 'flex', justifyContent: 'center' }}><Pill text="+1 atm a cada 10 m" bg="#fff" color={INK} size={36} /></Show>
      </Cam>
      {t > ta && t < ta + 0.6 && <Full opacity={Math.sin(cl01((t - ta) / 0.6) * Math.PI)}>
        {[[540, 70, 90], [540, 1850, -90], [60, 960, 0], [1020, 960, 180]].map(([x, y, a], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><polygon points="-50,-60 50,-60 0,30" fill="#ff4d4d" stroke={INK} strokeWidth={6} /></g>)}
      </Full>}
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${120 + 120 * red}px rgba(255,40,40,${0.55 * red})` }} />
      <Snow layer={2} k={0.8} />
      <CornerPort react={t > ta && t < tsu ? 'sweat' : undefined} />
      <Transition kind="sonar" color="#ff6b6b" />
    </AbsoluteFill>);
};

// ===== C09 · A vida continua: faróis apagam e a escuridão vira uma galáxia viva =====
const GAL = [...Array(260)].map((_, i) => { const arm = i % 3; const k = hash(i, 101); const a = arm * 2.09 + k * 5.2 + (hash(i, 102) - 0.5) * 0.5; const r = 30 + k * 620; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.75, r: 2 + hash(i, 103) * 5, d: r, c: i % 5 === 0 ? '#ff9fe8' : i % 4 === 0 ? '#4dff9a' : '#7ff6ff' }; });
export const Vida = () => {
  const { t, T, w } = useS('vida'); const F = useCurrentFrame(); const tm = w('Mas'), te = w('ambiente'), tv = w('vida');
  const lights = 1 - eo((t - tm - 0.05) / 0.3); const lv = t - tv;
  const n = lv < 0 ? 0 : lv < 0.25 ? 1 : lv < 0.55 ? 10 : 10 + Math.floor((lv - 0.55) / 0.55 * 250);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Cam z={1 + t * 0.04} origin="50% 42%">
        <Ocean d={2000} snow={0.45} dark={0.35} />
        <SubExt x={540} y={300 - eo((t - tm - 0.5) / 1.2) * 560} s={0.5} lights={lights} T={T} />
        <Full><g transform={`translate(540 760) rotate(${t * 6})`} style={{ mixBlendMode: 'screen' }}>
          {GAL.slice(0, Math.min(GAL.length, n)).map((p, i) => { const age = lv - (i === 0 ? 0 : i < 10 ? 0.25 : 0.55 + (i - 10) / 250 * 0.55); const a = cl01(age / 0.25); const pul = 0.7 + 0.3 * Math.sin(T * 5 + i);
            return <g key={i}><circle cx={p.x} cy={p.y} r={p.r * 5 * a} fill={p.c === '#7ff6ff' ? 'url(#gC)' : p.c === '#ff9fe8' ? 'url(#gM)' : 'url(#gG)'} opacity={0.6 * pul} /><circle cx={p.x} cy={p.y} r={p.r * a} fill="#fff" opacity={pul} /></g>; })}
        </g></Full>
        {lv > 0 && <Full><Ring x={540} y={760} t={t} t0={tv} dur={0.8} r1={700} color="#7ff6ff" w={14} /></Full>}
      </Cam>
      <Show from={te - 0.05} to={tv - 0.1} style={{ left: 0, width: 1080, top: 450, display: 'flex', justifyContent: 'center', gap: 30 }}>
        <Pill text="🌑 ESCURIDÃO" bg="#1d2b3a" size={40} /><Pill text="⚠️ PRESSÃO" bg="#e0262f" size={40} />
      </Show>
      <Show from={tv} to={1e9} style={{ left: 0, width: 1080, top: 150, display: 'flex', justifyContent: 'center' }}>
        <div style={{ transform: `scale(${1 + 0.08 * beat(t, 84)})` }}><Pill text="💙 VIDA" bg="#1f8fd1" size={64} glow="#7ff6ff" /></div>
      </Show>
      <Snow layer={2} k={0.4} />
      <CornerPort react={lv > 0 ? 'wow' : undefined} />
      <Vignette k={0.8} />
    </AbsoluteFill>);
};

// ===== C10 · Dentes enormes e corpos transparentes =====
export const Dentes = () => {
  const { t, T, w } = useS('dentes'); const F = useCurrentFrame(); const tpx = w('peixes'), td = w('dentes'), tcr = w('criaturas'), ttr = w('transparentes');
  const tFreeze = Math.min(t, td); const lunge = eo((tFreeze - tpx + 0.25) / (td - tpx + 0.25)); const frozen = t >= td && t < tcr - 0.1;
  const zoom = frozen ? eo((t - td) / 0.25) : 0; const squid = t >= tcr - 0.1;
  const xray = cl01(1 - Math.abs(t - ttr - 0.15) / 0.2);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {!squid && <Cam z={1 + zoom * 0.55} origin="79% 33%" style={{ filter: frozen ? 'saturate(0.6) contrast(1.15)' : undefined }}>
        <Ocean d={2100} snow={0.7} />
        <Full><circle cx={540} cy={600} r={800} fill="url(#gW)" opacity={0.16} /></Full>
        <Full><g transform={`translate(${540 - 80 * lunge} ${760 - 120 * lunge}) scale(${0.25 + 1.75 * lunge}) rotate(${-8 + 8 * lunge})`}><Viper T={frozen ? td : t} open={0.4 + 0.6 * lunge} /></g></Full>
        {frozen && <Full>
          <circle cx={850} cy={620} r={150 + 10 * Math.sin(t * 10)} fill="none" stroke="#ffd23f" strokeWidth={12} strokeDasharray="30 18" strokeDashoffset={t * 120} filter="url(#glowS)" />
        </Full>}
        <Snow layer={2} k={0.6} />
      </Cam>}
      {frozen && <AbsoluteFill style={{ border: '18px solid #fff', boxSizing: 'border-box', opacity: 1 - cl01((t - td) / 0.25) * 0.6 }} />}
      {frozen && <Pop at={td + 0.1} style={{ left: 330, top: 300 }}><Pill text="PEIXE-VÍBORA" bg="#ffd23f" color={INK} size={40} /></Pop>}
      {squid && <AbsoluteFill>
        <Ocean d={1800} snow={1} />
        <Full><circle cx={540} cy={560} r={520} fill="url(#gW)" opacity={0.3} /></Full>
        <Full><g transform={`translate(540 700) scale(${1.3 * (1 + 0.08 * Math.sin(t * 1.4))} 1.3) rotate(${Math.sin(t * 1.1) * 5})`}><GlassSquid T={t} xray={xray} /></g></Full>
        <Snow layer={2} k={0.9} />
        <Full>{xray > 0 && <rect width={1080} height={1920} fill="#3ff0ff" opacity={xray * 0.1} />}</Full>
      </AbsoluteFill>}
      {squid && t < tcr + 0.5 && <AbsoluteFill><Bubblewipe t={t - (tcr - 0.1)} /></AbsoluteFill>}
      <CornerPort react={t > tpx && t < td + 0.3 ? 'sweat' : squid ? 'wow' : undefined} />
      <Vignette k={0.8} />
      <Transition kind="flash" />
    </AbsoluteFill>);
};
const Bubblewipe = ({ t }) => { const u = cl01(t / 0.55);
  return <Full>{[...Array(36)].map((_, i) => { const y = 2100 - (u * 2700 + hash(i, 3) * 600) + 300; const r = 60 + hash(i, 4) * 120;
    return <g key={i} opacity={1 - u * 0.5}><circle cx={hash(i, 2) * 1080} cy={y} r={r} fill="rgba(210,245,255,0.5)" stroke="#fff" strokeWidth={5} /><circle cx={hash(i, 2) * 1080 - r * 0.35} cy={y - r * 0.35} r={r * 0.22} fill="#fff" /></g>; })}</Full>; };
export { Drops };
