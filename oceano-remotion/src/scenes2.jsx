import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS, INK, FONT, lerp, cl01, hash, pop, Full, Cam, Port, Show, Pop, Pill, TopPill, Transition } from './lib';
import { Ocean, Snow, Vignette, Bubbles, beat, Angler, Viper, GlassSquid, Jelly, Lantern, Fish, GlowEyes, Siphon, ROV, SubExt, Courage, CornerPort, dep, fmt, zoneOf, Caustics } from './fx';
import { eo, useS, Ring, shakeAt } from './scenes1';

// ===== cenário de bioluminescência (usado em C11 e congelado em C12) =====
const LANT = [[520, 820], [610, 870], [700, 830], [580, 930], [690, 950], [800, 890], [470, 900], [760, 990]];
const BioScene = ({ T, lure, jelly, lant, siph, appear = 1 }) => (
  <Full>
    <g transform="translate(60 150)"><Siphon T={T} k={siph} n={20} len={960} /></g>
    <g transform={`translate(830 360) scale(0.75)`} opacity={0.35 + 0.65 * Math.max(jelly, 0.15)}><Jelly T={T} r={150} glow={jelly} /></g>
    {LANT.map(([x, y], i) => <g key={i} transform={`translate(${x + Math.sin(T * 1.3 + i) * 14} ${y + Math.cos(T * 1.1 + i) * 10})`} opacity={0.3 + 0.7 * appear}><Lantern T={T + i} s={0.9} glow={cl01(lant * 8 - i)} c={i % 3 ? '#7ff6ff' : '#4dff9a'} /></g>)}
    <g transform="translate(300 660)" opacity={appear}><Angler T={T} lure={lure} lit={0.25 + 0.5 * lure} mouth={0.35} /></g>
  </Full>);
const SYL = ['BI', 'O', 'LU', 'MI', 'NES', 'CÊN', 'CIA'];

// ===== C11 · Bioluminescência: a isca acende e a luz passa de animal em animal =====
export const Biolum = () => {
  const { t, T, w } = useS('biolum'); const F = useCurrentFrame(); const ta = w('animais'), tp = w('própria'), tb = w('bioluminescência');
  const lure = eo((t - tp) / 0.15), jelly = eo((t - tp - 0.35) / 0.2), lant = eo((t - tp - 0.7) / 0.35), siph = cl01((t - tp - 1.12) / 0.8);
  const appear = eo((t - ta + 0.15) / 0.5); const boom = t - (tb + 1.25);
  const beam = (x1, y1, x2, y2, t0, dur, c) => { const u = (t - t0) / dur; if (u < 0 || u > 1.4) return null; const k = cl01(u); return <g><line x1={x1} y1={y1} x2={x1 + (x2 - x1) * k} y2={y1 + (y2 - y1) * k} stroke={c} strokeWidth={8} opacity={1 - cl01((u - 1) / 0.4)} filter="url(#glowS)" strokeLinecap="round" /><circle cx={x1 + (x2 - x1) * k} cy={y1 + (y2 - y1) * k} r={16} fill="#fff" filter="url(#glowS)" opacity={1 - cl01((u - 1) / 0.4)} /></g>; };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Cam y={t * 20} z={1.02}>
        <Ocean d={2300} snow={0.5} dark={0.2} />
        <BioScene T={t} lure={lure} jelly={jelly} lant={lant} siph={siph} appear={appear} />
        <Full style={{ mixBlendMode: 'screen' }}>
          {beam(565, 485, 830, 360, tp + 0.1, 0.25, '#7ff6ff')}
          {beam(830, 360, 640, 880, tp + 0.45, 0.25, '#7ff6ff')}
          {beam(640, 880, 80, 150, tp + 0.8, 0.32, '#ff9fe8')}
          <Ring x={565} y={485} t={t} t0={tp} dur={0.6} r1={420} color="#7ff6ff" w={16} />
          <Ring x={830} y={360} t={t} t0={tp + 0.35} dur={0.6} r1={380} color="#7ff6ff" w={14} />
          <Ring x={640} y={880} t={t} t0={tp + 0.7} dur={0.6} r1={420} color="#4dff9a" w={14} />
        </Full>
      </Cam>
      {t > tb - 0.05 && <div style={{ position: 'absolute', left: 0, width: 1080, top: 1310, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 90, letterSpacing: 2, whiteSpace: 'nowrap' }}>
        {SYL.map((s, i) => { const ts = tb + i * 0.11; const a = pop(F, ts); if (t < ts) return null; const bx = boom > 0 ? (i - 3) * 160 * eo(boom / 0.35) : 0, by = boom > 0 ? (hash(i, 7) - 0.6) * 500 * eo(boom / 0.35) : 0;
          return <span key={i} style={{ display: 'inline-block', color: i % 2 ? '#ffd6fb' : '#d8ffff', textShadow: `0 0 18px ${i % 2 ? '#ff4fd8' : '#3ff0ff'}, 0 0 40px ${i % 2 ? '#ff4fd8' : '#3ff0ff'}`, transform: `translate(${bx}px, ${by}px) scale(${a * (boom > 0 ? 1 + boom : 1)})`, opacity: boom > 0 ? 1 - cl01(boom / 0.35) : 1 }}>{s}</span>; })}
      </div>}
      {boom > 0 && <Full style={{ mixBlendMode: 'screen' }}>{[...Array(40)].map((_, i) => { const a = hash(i, 111) * Math.PI * 2, v = 200 + hash(i, 112) * 600, u = cl01(boom / 0.4); return <circle key={i} cx={540 + Math.cos(a) * v * u} cy={1360 + Math.sin(a) * v * u} r={6 * (1 - u) + 2} fill={i % 2 ? '#ff9fe8' : '#7ff6ff'} filter="url(#glowS)" opacity={1 - u} />; })}</Full>}
      <Show from={tb + 0.5} to={tb + 1.3} style={{ left: 0, width: 1080, top: 1450, display: 'flex', justifyContent: 'center' }}><Pill text="= produzir a própria luz" bg="#fff" color={INK} size={40} /></Show>
      <Snow layer={2} k={0.4} />
      <CornerPort react={t > tp ? 'wow' : undefined} />
      <Vignette k={0.7} />
      <Transition kind="bubble" />
    </AbsoluteFill>);
};

// ===== C12 · O mais impressionante: tudo congela, anel de sonar descongela =====
export const Impressionante = () => {
  const { t, T, w } = useS('impressionante'); const F = useCurrentFrame(); const ti = w('impressionante'); const off = T - t;
  const g = t >= ti ? 1 - eo((t - ti) / 0.4) : 1; const r = 140 + (330 - 140) * eo(t / 0.55); const Tb = t >= ti ? t - ti + 1.7 : 1.7;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: `grayscale(${g * 0.85}) brightness(${1 - g * 0.35})` }}>
        <Ocean d={2300} snow={0.5} dark={0.2} />
        <BioScene T={Tb} lure={1} jelly={1} lant={1} siph={1} />
        <Snow layer={1} k={0.8} freeze={t < ti ? off : undefined} />
      </AbsoluteFill>
      <Full><circle cx={540} cy={800} r={r * 1.6} fill="url(#gY)" opacity={0.35} /></Full>
      <Port cx={540} cy={800} r={r} react="wow" />
      <Full><Ring x={540} y={800} t={t} t0={ti} dur={0.7} r0={r} r1={1500} color="#fff" w={40} /><Ring x={540} y={800} t={t} t0={ti + 0.12} dur={0.7} r0={r} r1={1300} color="#7ff6ff" w={20} /></Full>
      {t < ti && <AbsoluteFill style={{ border: `14px solid rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 12)})`, boxSizing: 'border-box' }} />}
      <Vignette k={0.8} />
    </AbsoluteFill>);
};

// ===== C13 · Milhares de metros: contador dispara e tela dividida fatal × casa =====
const ZNAME = ['ZONA DO SOL', 'ZONA DO CREPÚSCULO', 'ZONA DA MEIA-NOITE', 'ZONA ABISSAL', 'FOSSAS'];
export const Milhares = () => {
  const { t, T, w } = useS('milhares'); const F = useCurrentFrame(); const tm = w('milhares'), tc = w('condições'), tf = w('fatais'), tsv = w('seres');
  const d = dep(T); const fast = t > tm - 0.1 && t < tc + 0.3;
  const split = eo((t - tf) / 0.28) * (1 - eo((t - tsv - 0.3) / 0.3));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Ocean snow={1} />
      <Full>
        {[2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500].map(D => { const y = 700 + (D - d) * 0.55; if (y < -60 || y > 1980) return null;
          return <g key={D}><line x1={130} x2={1080} y1={y} y2={y} stroke={D === 4000 ? '#a65cf0' : '#ffffff'} strokeWidth={D % 1000 ? 3 : 6} strokeDasharray="20 16" opacity={0.6} />
            {D % 1000 === 0 && <text x={1050} y={y - 14} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={42} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">{fmt(D)} m</text>}</g>; })}
      </Full>
      <SubExt x={540} y={620 + Math.sin(t * 1.5) * 10} s={0.62} lights={1} T={T} />
      <Full>
        {LANT.slice(0, 5).map(([x, y], i) => <g key={i} transform={`translate(${x - 380 + (i % 2) * 560 + Math.sin(t + i) * 20} ${y - 150 + Math.cos(t * 1.2 + i) * 16})`}><Lantern T={t + i} s={0.8} /></g>)}
        <g transform={`translate(${880 + Math.sin(t) * 15} ${320 + Math.cos(t * 0.8) * 20}) scale(0.5)`}><Jelly T={t} r={150} pink /></g>
      </Full>
      {t > tm - 0.15 && t < tf && <div style={{ position: 'absolute', left: 0, width: 1080, top: 110, textAlign: 'center', fontFamily: FONT, fontWeight: 900 }}>
        <div style={{ fontSize: 150, color: '#fff', WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', fontVariantNumeric: 'tabular-nums', textShadow: fast ? '0 18px 0 rgba(255,255,255,.25), 0 -18px 0 rgba(255,255,255,.25)' : `0 10px 0 ${INK}`, transform: `scale(${pop(F, tm - 0.15)})` }}>{fmt(Math.round(d / 10) * 10)} m</div>
        <div style={{ marginTop: 6 }}><Pill text={ZNAME[zoneOf(d)]} bg={zoneOf(d) >= 3 ? '#a65cf0' : '#6a6cf0'} size={42} /></div>
      </div>}
      <Show from={tc} to={tf} style={{ left: 0, width: 1080, top: 1300, display: 'flex', justifyContent: 'center', gap: 26 }}>
        <Pill text="🌑 ESCURIDÃO" bg="#1d2b3a" size={42} />
        <Pop at={w('seriam')} style={{ position: 'relative' }}><Pill text="⚠️ PRESSÃO" bg="#e0262f" size={42} /></Pop>
      </Show>
      {split > 0.001 && <AbsoluteFill>
        <div style={{ position: 'absolute', left: -540 * (1 - split), top: 0, width: 540, height: 1920, overflow: 'hidden', background: `linear-gradient(180deg, #4a0a10, #1a0306)`, borderRight: '8px solid #fff' }}>
          <AbsoluteFill style={{ boxShadow: `inset 0 0 120px rgba(255,40,40,${0.5 + 0.4 * Math.sin(t * 10)})` }} />
          <svg width={540} height={1920} style={{ position: 'absolute' }}><g transform={`translate(270 650) scale(2.6)`}><Fish T={t} c="#ff8a3d" /></g></svg>
          <div style={{ position: 'absolute', left: 0, width: 540, top: 780, textAlign: 'center', fontSize: 200 }}>❌</div>
        </div>
        <div style={{ position: 'absolute', left: 540 + 540 * (1 - split), top: 0, width: 540, height: 1920, overflow: 'hidden', background: `linear-gradient(180deg, #032018, #010a07)`, borderLeft: '8px solid #fff' }}>
          <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 35%, rgba(77,255,154,.25), rgba(0,0,0,0) 60%)' }} />
          <svg width={540} height={1920} style={{ position: 'absolute' }}><g transform={`translate(250 680) scale(0.85)`}><Angler T={t} lure={1} lit={0.6} /></g></svg>
          <div style={{ position: 'absolute', left: 0, width: 540, top: 780, textAlign: 'center', fontSize: 200 }}>✅</div>
        </div>
      </AbsoluteFill>}
      <Snow layer={2} k={0.8} />
      {split < 0.5 && <CornerPort react={t > tm && t < tc ? 'wow' : undefined} />}
      <Vignette k={0.6} />
      <Transition kind="sonar" />
    </AbsoluteFill>);
};

// ===== C14 · E não para por aí: a escala trinca e se estende para baixo =====
const CRACKS = ['M540 1640 L520 1560 L548 1500 L530 1440', 'M540 1640 L575 1580 L560 1520 L590 1470', 'M520 1560 L480 1540 M548 1500 L600 1490', 'M530 1440 L505 1380 L540 1320 M590 1470 L612 1400'];
export const Naopara = () => {
  const { t, w } = useS('naopara'); const F = useCurrentFrame(); const tn = w('não'), tpa = w('para'), tpo = w('por'), ta = w('aí');
  const k = [tn, tpa, tpo, tpo + 0.1].map(x => eo((t - x) / 0.15)); const br = t - ta; const pan = eo((br - 0.05) / 0.35);
  const Y0 = 230, Y1 = 1640; const red = 0.5 + 0.5 * Math.sin(t * 14);
  return (
    <AbsoluteFill style={{ background: '#03060c' }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 80%, rgba(255,50,50,${0.25 * red}), rgba(0,0,0,0) 60%)` }} />
      <Cam y={-pan * 1500} style={{ filter: pan > 0.05 && pan < 0.95 ? 'blur(3px)' : undefined }}>
        <Full>
          <rect x={460} y={Y0 - 20} width={160} height={Y1 - Y0 + 40} rx={60} fill="rgba(5,15,30,.8)" stroke="#fff" strokeWidth={8} />
          {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={478} y={Y0 + i * (Y1 - Y0) / 6} width={124} height={(Y1 - Y0) / 6} fill={['#ffd23f', '#3fa9f5', '#6a6cf0', '#6a6cf0', '#a65cf0', '#a65cf0'][i]} opacity={0.85} />)}
          {[0, 1000, 2000, 3000, 4000, 5000, 6000].map((D, i) => <g key={D}><line x1={440} x2={640} y1={Y0 + D / 6000 * (Y1 - Y0)} y2={Y0 + D / 6000 * (Y1 - Y0)} stroke="#fff" strokeWidth={5} />
            <text x={420} y={Y0 + D / 6000 * (Y1 - Y0) + 14} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">{fmt(D)} m</text></g>)}
          <g filter="url(#glowS)" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round">{CRACKS.map((d, i) => <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k[i]} opacity={br > 0.02 ? 0 : 1} />)}</g>
          <circle cx={540} cy={Y1} r={34 + 6 * Math.sin(t * 9)} fill="#fff" stroke={INK} strokeWidth={6} filter="url(#glowS)" opacity={br > 0.02 ? 0 : 1} />
          {br > 0 && <g>
            <rect x={460} y={Y1 - 20} width={160} height={1700 * eo(br / 0.3)} fill="rgba(5,15,30,.8)" stroke="#ff4f9a" strokeWidth={8} />
            <rect x={478} y={Y1} width={124} height={1680 * eo(br / 0.3)} fill="#ff4f9a" opacity={0.85} />
            <text x={420} y={Y1 + 900} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={60} fill="#ff4f9a" stroke={INK} strokeWidth={10} paintOrder="stroke">???</text>
            {[...Array(22)].map((_, i) => { const a = hash(i, 121) * Math.PI * 2, v = 300 + hash(i, 122) * 700, u = cl01(br / 0.5); const sz = 20 + hash(i, 123) * 40;
              return <polygon key={i} points={`0,${-sz} ${sz * 0.7},${sz * 0.6} ${-sz * 0.6},${sz * 0.4}`} fill="rgba(220,245,255,.7)" stroke="#fff" strokeWidth={3} transform={`translate(${540 + Math.cos(a) * v * u} ${Y1 - 200 + Math.sin(a) * v * u + 900 * u * u}) rotate(${u * 720 * (hash(i, 124) - 0.5)})`} opacity={1 - u} />; })}
          </g>}
        </Full>
      </Cam>
      {pan > 0.05 && pan < 0.98 && <Full>{[...Array(20)].map((_, i) => <line key={i} x1={hash(i, 131) * 1080} x2={hash(i, 131) * 1080} y1={hash(i, 132) * 1920} y2={hash(i, 132) * 1920 + 300} stroke="#fff" strokeWidth={4} opacity={0.35} />)}</Full>}
      <Full><Ring x={540} y={Y1} t={t} t0={ta} dur={0.45} r1={800} color="#fff" w={30} /></Full>
      <CornerPort react="wow" />
      <Transition kind="flash" color="#ff9b9b" />
    </AbsoluteFill>);
};

// ===== C15 · O que ainda não conhecemos: a fossa e o mapa com névoa =====
const MAPQ = [['conhecemos', 230, 300], ['completamente', 620, 220], ['tudo', 380, 600], ['existe', 700, 560], ['nelas', 160, 520]];
export const Fossa = () => {
  const { t, T, w } = useS('fossa'); const F = useCurrentFrame(); const tr = w('regiões'), tpf = w('profundas'), tn = w('não');
  const dive = eo((t - tr) / 1.1); const mapA = eo((t - tn + 0.05) / 0.35);
  const wall = side => { let d = `M${side < 0 ? -20 : 1100} -400`; for (let i = 0; i <= 26; i++) { const y = -400 + i * 120; const x = 540 + side * (130 + 60 * Math.sin(i * 1.7) + 40 * hash(i, side > 0 ? 141 : 142) + i * 8); d += ` L${x.toFixed(1)} ${y}`; } return d + ` L${side < 0 ? -20 : 1100} 2800 Z`; };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Ocean d={8000} snow={0.8} />
      <Full>
        <g transform={`translate(0 ${-dive * 1500})`}>
          <path d="M-20 820 L380 760 Q450 790 470 900 L470 2000 L-20 2000 Z" fill="#0b1626" stroke="#1d3350" strokeWidth={6} />
          <path d="M1100 820 L700 760 Q630 790 610 900 L610 2000 L1100 2000 Z" fill="#0b1626" stroke="#1d3350" strokeWidth={6} />
          <rect x={0} y={700} width={1080} height={160} fill="#3a6a9a" opacity={0.12} filter="url(#b30)" />
          <rect x={470} y={900} width={140} height={1300} fill="#000" />
        </g>
        {dive > 0 && <g transform={`translate(0 ${1700 - dive * 1900})`} opacity={cl01(dive * 3)}>
          <path d={wall(-1)} fill="#081220" stroke="#183050" strokeWidth={6} /><path d={wall(1)} fill="#081220" stroke="#183050" strokeWidth={6} />
        </g>}
        {[0, 1, 2].map(i => <rect key={i} x={-100} y={((i * 700 - t * 260 * (1 + dive * 3)) % 2100 + 2100) % 2100 - 200} width={1280} height={160} fill="#6a9acc" opacity={0.08} filter="url(#b30)" />)}
      </Full>
      <SubExt x={540} y={560 + dive * 260} s={0.3 + dive * 0.2} lights={1} T={T} />
      <Show from={tpf} to={tn - 0.05} style={{ left: 0, width: 1080, top: 120, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <Pill text="FOSSAS OCEÂNICAS" bg="#ff4f9a" size={52} glow="#ff4f9a" />
        <Pill text="≈ 11.000 m" bg="#fff" color={INK} size={44} />
      </Show>
      {mapA > 0 && <AbsoluteFill style={{ opacity: mapA * (t < tn + 0.25 ? 0.6 + 0.4 * (Math.sin(t * 60) > 0 ? 1 : 0) : 1) }}>
        <div style={{ position: 'absolute', left: 90, top: 210, width: 900, height: 780, borderRadius: 30, border: '5px solid #3ff0ff', background: 'rgba(0,25,40,.72)', boxShadow: '0 0 40px #3ff0ff88', overflow: 'hidden', transform: `scale(${0.85 + 0.15 * mapA})` }}>
          <div style={{ position: 'absolute', top: 18, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 38, color: '#bff8ff', letterSpacing: 3 }}>MAPA DO FUNDO DO OCEANO</div>
          <div style={{ position: 'absolute', left: -150, top: 60, width: 1200, height: 900, transform: 'perspective(900px) rotateX(48deg)', transformOrigin: '50% 50%' }}>
            <svg width={1200} height={900}>
              {[...Array(25)].map((_, i) => <line key={i} x1={i * 50} y1={0} x2={i * 50} y2={900} stroke="#3ff0ff" strokeWidth={2} opacity={0.35} />)}
              {[...Array(19)].map((_, i) => <line key={'h' + i} x1={0} y1={i * 50} x2={1200} y2={i * 50} stroke="#3ff0ff" strokeWidth={2} opacity={0.35} />)}
              {[...Array(6)].map((_, i) => { let d = ''; for (let a = 0; a <= 36; a++) { const an = a / 36 * Math.PI * 2; const rr = 60 + i * 55 + 25 * Math.sin(an * 3 + i); d += (a ? 'L' : 'M') + (600 + Math.cos(an) * rr * 1.4).toFixed(1) + ' ' + (450 + Math.sin(an) * rr).toFixed(1); } return <path key={'c' + i} d={d} stroke="#4dff9a" strokeWidth={3} fill="none" opacity={0.6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cl01((t - tn - i * 0.08) / 0.4)} />; })}
            </svg>
          </div>
          <svg width={900} height={780} style={{ position: 'absolute', left: 0, top: 0 }}>
            {[[200, 330, 220], [640, 260, 200], [430, 560, 240], [760, 600, 180], [120, 600, 160]].map(([x, y, r], i) => <ellipse key={i} cx={x + Math.sin(t + i) * 12} cy={y} rx={r * 1.2} ry={r * 0.7} fill="#04101a" opacity={0.85} filter="url(#b30)" />)}
            {MAPQ.map(([wd, x, y], i) => { const tq = w(wd); if (t < tq) return null; const a = pop(F, tq);
              return <g key={i} transform={`translate(${x} ${y}) scale(${a})`}><circle r={44 + 6 * Math.sin(t * 6 + i)} fill="rgba(255,210,63,.18)" stroke="#ffd23f" strokeWidth={5} /><text y={22} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={64} fill="#ffd23f">?</text></g>; })}
            {[...Array(30)].map((_, i) => <rect key={i} x={0} y={((i * 26 + t * 120) % 780)} width={900} height={3} fill="#3ff0ff" opacity={0.08} />)}
          </svg>
        </div>
      </AbsoluteFill>}
      <Snow layer={2} k={0.7} />
      <CornerPort />
      <Vignette k={0.8} />
    </AbsoluteFill>);
};

// ===== C16 · Cientistas descobrindo: robô submarino, escaneamento e "NOVA ESPÉCIE" =====
const NewCreature = ({ T }) => (
  <g>
    <circle r={200} fill="url(#gM)" opacity={0.4} />
    <path d="M-120 20 Q-130 -80 -20 -90 Q110 -95 130 0 Q140 60 60 70 L-80 70 Q-125 65 -120 20 Z" fill="rgba(255,150,200,.55)" stroke="#ffc4e4" strokeWidth={5} />
    {[...Array(7)].map((_, i) => <path key={i} d={`M${-90 + i * 30} 66 Q${-95 + i * 30} 100 ${-88 + i * 30 + Math.sin(T * 3 + i) * 6} 118`} stroke="#ffc4e4" strokeWidth={9} strokeLinecap="round" fill="none" />)}
    {[[-60, -80], [-20, -94], [30, -92]].map(([x, y], i) => <path key={'p' + i} d={`M${x} ${y} Q${x - 10 + Math.sin(T * 2 + i) * 8} ${y - 50} ${x + Math.sin(T * 2 + i) * 14} ${y - 80}`} stroke="#ffc4e4" strokeWidth={8} strokeLinecap="round" fill="none" />)}
    {[...Array(8)].map((_, i) => <circle key={'d' + i} cx={-90 + hash(i, 151) * 200} cy={-60 + hash(i, 152) * 110} r={6} fill="#fff0fa" filter="url(#glowS)" opacity={0.6 + 0.4 * Math.sin(T * 4 + i)} />)}
    <circle cx={95} cy={-20} r={10} fill="#1a0a14" />
  </g>);
export const Cientistas = () => {
  const { t, T, w } = useS('cientistas'); const F = useCurrentFrame(); const tc = w('cientistas'), td = w('descobrindo'), te = w('espécies'), ti = w('investigando'), tm = w('misteriosos');
  const rx = 1500 - (1500 - 760) * eo((t - tc + 0.05) / 0.7); const ry = 640 + Math.sin(t * 2) * 12;
  const scan = cl01((t - td) / 0.85); const sonar = cl01((t - ti) / 0.9); const rack = eo((t - tm + 0.2) / 0.4);
  const ground = x => 1490 + 60 * Math.sin(x * 0.006) + 30 * Math.sin(x * 0.017 + 1);
  let gpath = 'M-20 2000'; for (let x = -20; x <= 1100; x += 40) gpath += ` L${x} ${ground(x).toFixed(1)}`; gpath += ' L1100 2000 Z';
  let spath = ''; for (let x = 1100; x >= -20 + 1120 * (1 - sonar); x -= 20) spath += (spath ? ' L' : 'M') + x + ' ' + (ground(x) - 8).toFixed(1);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Ocean d={11000} snow={0.8} />
      <Full>
        {t > tm - 0.6 && <g transform={`translate(${-500 + (t - tm + 0.6) * 900} 760) scale(2.4)`} filter={`url(#b${rack > 0.5 ? 8 : 16})`} opacity={0.75}><Viper T={t} open={0.3} sil /></g>}
        <path d={gpath} fill="#0d1726" stroke="#1d3350" strokeWidth={6} />
        {[[140, 40], [880, 60], [600, 30]].map(([x, r], i) => <ellipse key={i} cx={x} cy={ground(x) + 10} rx={r * 2} ry={r} fill="#142236" stroke="#1d3350" strokeWidth={4} />)}
        <g transform={`translate(330 ${ground(330) - 110})`}><NewCreature T={t} /></g>
        {scan > 0 && scan < 1 && <g>
          <polygon points={`${rx - 10},${ry + 20} 160,${ground(330) - 260} 500,${ground(330) - 260}`} fill="#3ff0ff" opacity={0.12} />
          <rect x={160} y={ground(330) - 260} width={340} height={300} fill="none" stroke="#3ff0ff" strokeWidth={4} />
          {[...Array(7)].map((_, i) => <line key={i} x1={160 + i * 56} x2={160 + i * 56} y1={ground(330) - 260} y2={ground(330) + 40} stroke="#3ff0ff" strokeWidth={2} opacity={0.5} />)}
          <line x1={160} x2={500} y1={ground(330) - 260 + scan * 300} y2={ground(330) - 260 + scan * 300} stroke="#bff8ff" strokeWidth={8} filter="url(#glowU)" />
        </g>}
        {sonar > 0 && <g><path d={spath} stroke="#4dff9a" strokeWidth={6} fill="none" filter="url(#glowS)" />
          {[0, 1, 2].map(i => { const u = ((t - ti) * 1.4 + i / 3) % 1; return <circle key={i} cx={rx} cy={ry} r={80 + u * 900} fill="none" stroke="#4dff9a" strokeWidth={5} opacity={(1 - u) * 0.5} />; })}</g>}
        <g transform={`translate(${rx} ${ry}) scale(0.9)`}><ROV T={t} arm={eo((t - td) / 0.5) * (1 - eo((t - ti) / 0.5))} /></g>
      </Full>
      <Show from={te - 0.45} to={1e9} style={{ left: 0, width: 1080, top: 150, display: 'flex', justifyContent: 'center', filter: `blur(${rack * 5}px)` }}>
        <div style={{ position: 'relative', width: 760, height: 330, borderRadius: 28, border: '5px solid #3ff0ff', background: 'rgba(0,25,40,.78)', boxShadow: '0 0 40px #3ff0ff88', fontFamily: FONT }}>
          <svg width={260} height={260} style={{ position: 'absolute', left: 30, top: 35 }}><rect width={260} height={260} rx={20} fill="rgba(63,240,255,.08)" stroke="#3ff0ff" strokeWidth={3} /><g transform="translate(130 150) scale(0.8)"><NewCreature T={t} /></g></svg>
          <div style={{ position: 'absolute', left: 320, top: 60, color: '#bff8ff', fontWeight: 900, fontSize: 40 }}>ESPÉCIE:</div>
          <div style={{ position: 'absolute', left: 320, top: 115, color: '#ffd23f', fontWeight: 900, fontSize: 86 }}>???</div>
          {t > te && <div style={{ position: 'absolute', left: 300, top: 200, padding: '8px 22px', border: '8px solid #ff4d4d', borderRadius: 16, color: '#ff4d4d', fontWeight: 900, fontSize: 54, background: 'rgba(255,255,255,.9)',
            transform: `rotate(-10deg) scale(${1 + 1.6 * (1 - eo((t - te) / 0.18))})`, opacity: cl01((t - te) / 0.08) }}>NOVA ESPÉCIE</div>}
        </div>
      </Show>
      <Snow layer={2} k={0.7} />
      <CornerPort react={t > te && t < te + 1 ? 'wow' : undefined} />
      <Vignette k={0.8} />
      <Transition kind="bubble" />
    </AbsoluteFill>);
};

// ===== C17 · Você teria coragem? Enquete SIM/NÃO e olhos acendendo em volta =====
export const EYES = (() => { const out = []; let i = 0;
  while (out.length < 26 && i < 900) { const x = 60 + hash(i, 161) * 960, y = 360 + hash(i, 162) * 1520; i++;
    if (Math.hypot(x - 540, y - 690) < 380 || (y > 990 && y < 1470) || out.some(o => Math.hypot(o[0] - x, o[1] - y) < 150)) continue; out.push([x, y, 0.6 + hash(i, 163) * 0.6]); }
  return out; })();
export const Coragem2 = () => {
  const { t, w } = useS('coragem2'); const F = useCurrentFrame(); const tc = w('coragem'), tcr = w('criaturas'), tlb = w('embaixo');
  const taps = [tc + 0.7, tc + 1.4, tc + 2.05]; const tgt = ['sim', 'nao', 'sim'];
  const last = taps.filter(x => t >= x).length; const val = last ? (tgt[last - 1] === 'sim' ? 0.85 : 0.15) + Math.sin(t * 7) * 0.06 : 0.5 + 0.35 * Math.sin(t * 4.5);
  const hp = (() => { const P = { start: [540, 2000], sim: [330, 1390], nao: [780, 1390] }; const seq = [['start', tc + 0.2], ['sim', taps[0]], ['nao', taps[1]], ['sim', taps[2]]];
    for (let k = seq.length - 1; k >= 1; k--) if (t >= seq[k - 1][1]) { const u = eo((t - seq[k - 1][1]) / Math.max(0.2, seq[k][1] - seq[k - 1][1] - 0.1)); const a = P[seq[k - 1][0]], b = P[seq[k][0]]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + (t >= seq[k][1] ? 0 : 0)]; } return P.start; })();
  const press = b => taps.some((x, i) => tgt[i] === b && t > x && t < x + 0.15);
  const z = 1 + Math.min(t, tcr) * 0.012 - eo((t - tcr) / 0.9) * 0.1; const bl = cl01(1 - Math.abs(t - tlb - 0.08) / 0.09);
  const b = beat(t, 90 + t * 8);
  const Btn = ({ x, txt, bg, on }) => <div style={{ position: 'absolute', left: x - 190, top: 1300, width: 380, textAlign: 'center', transform: `scale(${(on ? 0.9 : 1) * pop(F, tc + 0.25)})` }}><Pill text={txt} bg={bg} size={58} glow={on ? '#fff' : undefined} /></div>;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Cam z={z} origin="50% 40%">
        <Ocean d={11000} snow={0.7} />
        <Full>{EYES.map(([x, y, s], i) => { const ton = tcr + i * 0.045; if (t < ton) return null; return <g key={i} transform={`translate(${x} ${y})`}><GlowEyes on={eo((t - ton) / 0.12)} blink={bl} s={s} c={i % 3 ? '#c9ff4d' : '#ff9b3d'} /></g>; })}</Full>
        <Port cx={540} cy={690} r={270} />
      </Cam>
      {t > tc - 0.05 && <Courage x={540} y={235} w={680} val={val} s={pop(F, tc) * 1.02} glow={b} />}
      {t > tc + 0.2 && t < tcr + 0.4 && <AbsoluteFill style={{ opacity: 1 - cl01((t - tcr) / 0.4) }}>
        <Btn x={330} txt="SIM 😎" bg="#22b35e" on={press('sim')} /><Btn x={780} txt="NÃO 😱" bg="#e0262f" on={press('nao')} />
        <div style={{ position: 'absolute', left: hp[0] - 20, top: hp[1] - 10, fontSize: 110, transform: `rotate(-12deg)` }}>👆</div>
      </AbsoluteFill>}
      <Vignette k={0.6 + 0.35 * b} />
      <Transition kind="flash" color="#bfefff" />
    </AbsoluteFill>);
};

// ===== C18 · Risada: faróis no máximo, as criaturas fogem e uma lula solta tinta =====
export const Risada = () => {
  const { t } = useS('risada'); const F = useCurrentFrame(); const fl = cl01(1 - t / 0.35); const run = eo(t / 0.6);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Cam z={0.9 - t * 0.04} origin="50% 40%">
        <Ocean d={11000} snow={0.8} />
        <Full style={{ mixBlendMode: 'screen' }}>{[...Array(10)].map((_, i) => { const a = i / 10 * Math.PI * 2 + 0.2; return <polygon key={i} points={`540,690 ${540 + Math.cos(a - 0.12) * 1500},${690 + Math.sin(a - 0.12) * 1500} ${540 + Math.cos(a + 0.12) * 1500},${690 + Math.sin(a + 0.12) * 1500}`} fill="url(#gW)" opacity={0.25} filter="url(#b16)" />; })}</Full>
        <Full>{EYES.map(([x, y, s], i) => { const dx = x - 540, dy = y - 690, L = Math.hypot(dx, dy); const nx = x + dx / L * 900 * run, ny = y + dy / L * 900 * run;
          return <g key={i} opacity={1 - run}><line x1={x + dx / L * 300 * run} y1={y + dy / L * 300 * run} x2={nx} y2={ny} stroke={i % 3 ? '#c9ff4d' : '#ff9b3d'} strokeWidth={10 * s} strokeLinecap="round" filter="url(#glowS)" opacity={0.7} /><g transform={`translate(${nx} ${ny})`}><GlowEyes s={s} c={i % 3 ? '#c9ff4d' : '#ff9b3d'} /></g></g>; })}
          {[...Array(8)].map((_, i) => { const u = cl01((t - 0.1 - i * 0.03) / 0.6); return <circle key={'ink' + i} cx={880 + hash(i, 171) * 120 - u * 60} cy={1560 + hash(i, 172) * 120 - u * 40} r={40 + u * (90 + hash(i, 173) * 80)} fill="#05030a" opacity={0.9 * (u > 0 ? 1 : 0)} filter="url(#b8)" />; })}
          <g transform={`translate(${900 + run * 500} ${1500 - run * 900}) rotate(${-35}) scale(0.5)`}><GlassSquid T={t} /></g>
        </Full>
        <Port cx={540} cy={690} r={270} react="laugh" />
        <Bubbles x={540} y={980} n={20} spread={360} rise={900} rate={1.4} t0={0} size={1.1} />
      </Cam>
      <AbsoluteFill style={{ background: '#fff', opacity: fl * 0.85 }} />
    </AbsoluteFill>);
};

// ===== C19 · E aí? O submarino sobe e a luz volta =====
export const Subida = () => {
  const { t, T, w } = useS('subida'); const F = useCurrentFrame(); const ta = w('achou');
  return (
    <AbsoluteFill>
      <Ocean />
      <SubExt x={540} y={760 - eo(t / 1.4) * 90} s={0.95} rot={Math.sin(t * 2) * 1.5} lights={lerp(t, 0.6, 1.2, 1, 0)} T={T} />
      <Bubbles x={540} y={1000} n={40} spread={800} rise={1500} rate={1.5} size={1.3} t0={0} seed={13} />
      <TopPill from={ta} to={1e9} top={150} text="O QUE VOCÊ ACHOU? 🤔" bg="#ffd23f" color={INK} size={50} />
      <Snow layer={2} k={0.8} />
      <Transition kind="bubble" />
    </AbsoluteFill>);
};

// ===== C20 · Comente o próximo tema =====
const THEMES = ['🌋', '🦈', '🚀', '🧠', '🦖', '🌪️'];
export const Comente = () => {
  const { t, T, w } = useS('comente'); const F = useCurrentFrame(); const tc = w('Comente'), tt = w('tema'), tv = w('vídeo');
  const g = eo((t - tc) / 0.45); const fill = cl01((t - tc - 0.4) / 0.2);
  const X0 = 110, X1 = 970, Y0 = 300, Y1 = 610; const per = 2 * (X1 - X0) + 2 * (Y1 - Y0);
  const perim = s => { let d = s * per; if (d < X1 - X0) return [X0 + d, Y0]; d -= X1 - X0; if (d < Y1 - Y0) return [X1, Y0 + d]; d -= Y1 - Y0; if (d < X1 - X0) return [X1 - d, Y1]; d -= X1 - X0; return [X0, Y1 - d]; };
  return (
    <AbsoluteFill>
      <Ocean d={15} />
      <Full>
        <path d={`M-20 1600 Q270 1540 540 1590 Q800 1640 1100 1570 L1100 1940 L-20 1940 Z`} fill="url(#sandG)" stroke="#b08a48" strokeWidth={5} />
        {[[160, 1660], [420, 1720], [760, 1680], [930, 1760]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={34} ry={14} fill="#d9be84" />)}
      </Full>
      <Caustics k={1} T={T} y0={1560} h={360} color="#ffffff" />
      <Full>
        {[...Array(90)].map((_, i) => { const [px, py] = perim(i / 90); const sx = hash(i, 181) * 1080, sy = 300 + hash(i, 182) * 1300; const x = sx + (px - sx) * g, y = sy + (py - sy) * g;
          return <circle key={i} cx={x + Math.sin(T * 3 + i) * 3 * (1 - g)} cy={y} r={5} fill="#d8ffff" filter="url(#glowS)" opacity={(t < tc ? 0.5 : 1) * (1 - fill * 0.7)} />; })}
      </Full>
      {fill > 0 && <div style={{ position: 'absolute', left: X0, top: Y0, width: X1 - X0, height: Y1 - Y0, borderRadius: 34, background: '#fff', border: `6px solid ${INK}`, boxShadow: `0 14px 0 ${INK}55, 0 0 50px #bff8ff`, opacity: fill, boxSizing: 'border-box', fontFamily: FONT }}>
        <div style={{ position: 'absolute', left: 34, top: 40, width: 96, height: 96, borderRadius: '50%', background: '#ffd23f', border: `5px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60 }}>🙂</div>
        <div style={{ position: 'absolute', left: 160, top: 52, fontWeight: 900, fontSize: 52, color: INK }}>Qual o próximo tema?<span style={{ opacity: Math.sin(t * 10) > 0 ? 1 : 0, color: '#1f8fd1' }}>|</span></div>
        <div style={{ position: 'absolute', left: 160, top: 150, display: 'flex', gap: 18 }}>{THEMES.slice(0, 5).map((e, i) => <span key={i} style={{ fontSize: 66, transform: `scale(${pop(F, tt + 0.4 + i * 0.1)})`, display: 'inline-block' }}>{e}</span>)}</div>
      </div>}
      <Show from={tc} to={1e9} style={{ left: 0, width: 1080, top: 150, display: 'flex', justifyContent: 'center' }}><Pill text="💬 COMENTE AÍ EMBAIXO" bg="#1f8fd1" size={50} /></Show>
      {t > tc + 0.5 && <div style={{ position: 'absolute', left: 0, width: 1080, top: 640 + 20 * Math.abs(Math.sin(t * 5)), textAlign: 'center', fontSize: 120 }}>👇</div>}
      <Full>{THEMES.map((e, i) => { const u = (t - tt + 0.1 - i * 0.08) / 0.7; if (u < 0) return null; const y = 1520 - eo(u) * (560 + (i % 2) * 120); const x = 190 + i * 140 + Math.sin(t * 3 + i) * 14; const r = 66;
        return <g key={i} opacity={1 - cl01((u - 1.4) / 0.3)}><circle cx={x} cy={y} r={r} fill="rgba(220,250,255,.35)" stroke="#fff" strokeWidth={5} /><text x={x} y={y + 24} textAnchor="middle" fontSize={68}>{e}</text><circle cx={x - r * 0.4} cy={y - r * 0.4} r={r * 0.18} fill="#fff" /></g>; })}</Full>
      <Show from={tv - 0.5} to={1e9} style={{ left: 0, width: 1080, top: 1320, display: 'flex', justifyContent: 'center' }}><Pill text="🔔 SIGA O SR. SABETUDO" bg="#ffd23f" color={INK} size={50} glow="#fff6c8" /></Show>
      <Snow layer={2} k={0.6} />
      <CornerPort wave={t > tv - 0.5 ? 1 : 0} />
      <Transition kind="flash" />
    </AbsoluteFill>);
};
