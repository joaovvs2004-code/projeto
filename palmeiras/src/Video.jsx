import React from 'react';
import { AbsoluteFill, staticFile } from 'remotion';
import { S, W, useT, lerp, cl01, pop, hash, Fundo, Cena, In, Tag, Nota, Data, Moldura, Img, Topo, Legendas, INK, RED, YEL, CREAM, ANTON, MONO } from './lib';
import { Pix } from './pixel';
import { jogador, KITS, goleiroVoo, bola, taca, Globo, Estadio, AreaGol, Confete, flip, sepiaGrid } from './sprites';

// ============ peças comuns ============
const VERDE = '#11803d';
const fr = (t, rate = 8, n = 4) => Math.floor(t * rate) % n;
// sprite pelo pé (x, y em px da tela)
const Sp = ({ g, x, y, s = 8, flipX, style }) => (
  <div style={{ position: 'absolute', left: Math.round(x - g[0].length * s / 2), top: Math.round(y - g.length * s), ...style }}><Pix g={flipX ? flip(g) : g} s={s} /></div>
);
// cartão com imagem em pixel e moldura de gravação
const Card = ({ src, w, h, x, y, label, rot = 0, scale = 1, origin = 'center' }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)` }}>
    <div style={{ border: `8px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, background: INK, lineHeight: 0, overflow: 'hidden', width: w, height: h }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: origin }}><Img src={src} w={w} h={h} fit="cover" /></div>
    </div>
    <div style={{ position: 'absolute', left: 8, top: 8 }}><Moldura w={w} h={h} label={label} color="#fff" /></div>
  </div>
);
const Raios = ({ x, y, size = 1400, color = 'rgba(255,204,31,0.3)' }) => {
  const t = useT();
  return <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', transform: `rotate(${t * 12}deg)`,
    background: `repeating-conic-gradient(${color} 0deg 9deg, transparent 9deg 22deg)`, WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 68%)' }} />;
};
const Recorte = ({ text, at, size = 120, step = 0.05 }) => {
  const t = useT(); const cores = [['#fff', INK], [RED, '#fff'], [YEL, INK], [INK, '#fff']];
  return <div style={{ display: 'flex', gap: 10 }}>{[...text].map((ch, i) => {
    const p = pop(t, at + i * step); const [bg, c] = cores[(i * 7 + 3) % 4];
    return <div key={i} style={{ fontFamily: ANTON, fontSize: size, lineHeight: 1.1, background: bg, color: c, border: `6px solid ${INK}`, padding: '0 12px', boxShadow: `6px 6px 0 ${INK}`,
      transform: `scale(${p}) rotate(${(hash(i, 2) - 0.5) * 12}deg)`, opacity: p > 0 ? 1 : 0 }}>{ch}</div>;
  })}</div>;
};
const Escudo = ({ size = 300, style }) => <Img src="escudo_pal.png" w={size} h={size} style={style} />;
// escudo do Palestra Italia (como na camisa da foto de 1914: escudo com a cruz)
const ESC_PI = (() => {
  const w = 26, h = 30, g = Array.from({ length: h }, () => Array(w).fill(null));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const half = y < 17 ? 12.5 : 12.5 * Math.sqrt(Math.max(0, 1 - ((y - 17) / 12.6) ** 2));
    if (Math.abs(x + 0.5 - 13) > half) continue;
    const border = Math.abs(x + 0.5 - 13) > half - 2 || y < 2;
    const cross = (x >= 11 && x <= 14) || (y >= 10 && y <= 13);
    g[y][x] = border ? '#f1ead8' : cross ? '#ffffff' : (x >= 14 ? '#9e1f25' : '#bf272d');
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a])) g[y][x] = '#1b1410';
  return g;
})();
const mixRows = (a, b, k) => a.map((r, y) => (y < k * a.length ? b[y] : r));
const Fogos = ({ t, t0, list }) => <>{list.map(([dt, x, y, c], i) => {
  const u = t - t0 - dt; if (u < 0 || u > 1.2) return null;
  const r = 40 + u * 260, o = 1 - u / 1.2;
  return <React.Fragment key={i}>{Array.from({ length: 16 }, (_, k) => {
    const a = k / 16 * Math.PI * 2; const px = Math.round((x + Math.cos(a) * r) / 12) * 12, py = Math.round((y + Math.sin(a) * r + u * u * 80) / 12) * 12;
    return <div key={k} style={{ position: 'absolute', left: px, top: py, width: 12, height: 12, background: c, opacity: o, boxShadow: `0 0 12px ${c}` }} />;
  })}</React.Fragment>;
})}</>;
const Placar = ({ a, b, x = 140, y = 150 }) => (
  <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', background: '#0d0d12', border: `8px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, padding: '10px 18px', gap: 18 }}>
    <Escudo size={96} />
    <div style={{ fontFamily: MONO, fontSize: 38, color: '#fff' }}>PAL</div>
    <div style={{ fontFamily: MONO, fontSize: 86, color: YEL, background: '#000', padding: '0 14px', lineHeight: 1.1 }}>{a}</div>
    <div style={{ fontFamily: MONO, fontSize: 50, color: '#fff' }}>x</div>
    <div style={{ fontFamily: MONO, fontSize: 86, color: YEL, background: '#000', padding: '0 14px', lineHeight: 1.1 }}>{b}</div>
    <div style={{ fontFamily: MONO, fontSize: 38, color: '#fff' }}>TOL</div>
    <div style={{ width: 80, height: 96, background: '#d21f2c', border: `5px solid #fff`, borderRadius: '10px 10px 40px 40px', fontFamily: ANTON, fontSize: 40, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>T</div>
  </div>
);

// ============ o lance do gol contra o Toluca (recriado da foto: goleiro de amarelo, 17 e 19 do Palmeiras, adversário de vermelho) ============
const KICK = 0.3, HIT = 0.72;
const Lance = ({ t0 }) => {
  const t = useT(); const u = t - t0;
  const bp = cl01((u - KICK) / (HIT - KICK));
  const BX0 = 95, BY0 = 181, BX1 = 21, BY1 = 146;
  const bx = BX0 + (BX1 - BX0) * bp, by = BY0 + (BY1 - BY0) * bp - Math.sin(bp * Math.PI) * 12 + (u > HIT ? Math.abs(Math.sin((u - HIT) * 9)) * 3 * Math.exp(-(u - HIT) * 3) : 0);
  const imp = u > HIT ? Math.exp(-(u - HIT) * 2.5) : 0;
  const flash = u > HIT && u < HIT + 0.15 ? 0.45 * (1 - (u - HIT) / 0.15) : 0;
  const cel = u > HIT + 0.1;
  const dv = cl01((u - 0.34) / 0.42);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#3c9a46' }}><div style={{ position: 'absolute', inset: 0, transform: `translateY(-200px) scale(${1 + 0.06 * cl01(u / 2.5)})`, transformOrigin: '30% 55%' }}>
      <AreaGol t={t} impacto={imp} bx={BX1} by={BY1} flash={flash} />
      {dv <= 0 ? <Sp g={jogador({ kit: KITS.goleiro, pose: 'crouch', skin: 2, hair: 1 })} x={64 * 8} y={152 * 8} />
        : <Sp g={goleiroVoo()} x={(62 - 24 * dv) * 8} y={(148 - 12 * Math.sin(dv * Math.PI)) * 8} />}
      <Sp g={jogador({ kit: KITS.toluca, back: true, num: 4, pose: cel ? 'crouch' : 'run', f: fr(t, 7), skin: 4, hair: 2 })} x={(114 - (cel ? 0 : u * 3)) * 8} y={173 * 8} />
      <Sp g={jogador({ kit: KITS.pal, back: true, num: 19, pose: cel ? 'up' : 'kick', f: cel ? fr(t, 4, 2) : (u < KICK ? 0 : 1), skin: 2, hair: 0 })} x={97 * 8} y={(181 - (cel ? Math.abs(Math.sin((u - HIT) * 7)) * 3 : 0)) * 8} />
      <Sp g={bola(fr(t, 12, 2))} x={bx * 8} y={by * 8 + 28} />
      <Sp g={jogador({ kit: KITS.pal, back: true, num: 17, pose: cel ? 'up' : 'run', f: cel ? fr(t, 4, 2) : fr(t, 8), skin: 1, hair: 1 })} x={(34 + Math.min(u, 1.4) * 5) * 8} y={(201 - (cel ? Math.abs(Math.sin((u - HIT) * 6)) * 3 : 0)) * 8} />
    </div></div>
  );
};
const Gol = ({ at, y = 260 }) => {
  const t = useT(); const p = pop(t, at, 9); if (p <= 0) return null;
  return <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', transform: `scale(${0.3 + 0.7 * p}) rotate(-4deg)` }}>
    <span style={{ fontFamily: ANTON, fontSize: 250, color: YEL, WebkitTextStroke: `18px ${INK}`, paintOrder: 'stroke fill', textShadow: `14px 14px 0 ${INK}`, letterSpacing: 6 }}>GOL!</span>
  </div>;
};
// comemoração (foto de referência 2 em pixel art)
const Retrato = ({ from, y = 170, zoom = 0.07, origin = '58% 38%' }) => {
  const t = useT(); const u = t - from;
  const sh = u < 0.3 ? Math.sin(u * 80) * 10 * (1 - u / 0.3) : 0;
  return <div style={{ position: 'absolute', left: 36, top: y, transform: `translateX(${sh}px) rotate(-1.5deg)` }}>
    <div style={{ border: `9px solid ${INK}`, boxShadow: `14px 14px 0 ${INK}`, overflow: 'hidden', width: 1008, height: 972, lineHeight: 0, background: INK }}>
      <div style={{ transform: `scale(${1 + zoom * cl01(u / 3)})`, transformOrigin: origin }}><Img src="px_comemora.png" w={1008} h={972} fit="cover" /></div>
    </div>
  </div>;
};

// ============ 1. abertura: o lance e a comemoração (0 - 3,7 s) ============
const T_ABRE = 0.05, T_RETRATO = 1.62;
const Abertura = () => {
  const t = useT();
  return <Cena from={S.abertura} to={S.rewind} fade={0.12}>
    {t < T_RETRATO ? <>
      <Lance t0={T_ABRE} />
      <Gol at={T_ABRE + HIT + 0.05} />
    </> : <>
      <Estadio t={t} horizonte={150} />
      <Raios x={540} y={640} size={1700} color="rgba(255,255,255,0.12)" />
      <Retrato from={T_RETRATO} />
      <Confete t={t} t0={T_RETRATO} area={[0, 150, 1080, 1350]} />
      <In at={T_RETRATO + 0.05} x={70} y={1060} rot={-2} from="left"><Tag size={46} bg="#fff" pad="4px 18px">vitória sobre o Toluca</Tag></In>
      <In at={W('dois') - 0.05} x={60} y={1170} rot={-3} from="left"><Tag size={96} bg={YEL}>A 2 jogos</Tag></In>
      <In at={W('mundo') - 0.05} x={440} y={1180} rot={2}><Tag size={96} bg={VERDE} color="#fff">do mundo!</Tag></In>
      <In at={W('mundo') - 0.1} x={830} y={930}><Pix g={taca('mundial')} s={6} /></In>
    </>}
  </Cena>;
};

// ============ 2. volta no tempo (3,7 - 7,1 s) ============
const Rewind = () => {
  const t = useT(); const r0 = W('história') - 0.1;
  const back = t > r0;
  const tt = back ? r0 - (t - r0) * 2.2 : t;                    // tempo de trás para frente
  const sep = cl01((t - r0) / (S.origem - r0 - 0.3));
  const ano = Math.round(lerp(t, r0, S.origem - 0.25, 2026, 1914));
  const time = [0, 1, 2, 3, 4];
  return <Cena from={S.rewind} to={S.origem} fade={0.15}>
    <div style={{ position: 'absolute', inset: 0, filter: `sepia(${sep}) contrast(${1 + 0.15 * sep}) brightness(${1 - 0.1 * sep})` }}>
      <Estadio t={tt} horizonte={130} cam={0} />
      {time.map(i => {
        const x = -150 + (tt - S.rewind + 0.2) * 300 - i * 170;
        return <Sp key={i} g={jogador({ kit: KITS.pal, pose: 'run', f: back ? 3 - fr(t, 14) : fr(t, 9 + i * 0.3), skin: i, hair: i + 1, back: false })} x={x} y={1400} />;
      })}
      <Sp g={jogador({ kit: KITS.pal, pose: 'up', f: fr(t, 4, 2), skin: 1, hair: 2, smile: true })} x={880} y={1400 - Math.abs(Math.sin(t * 6)) * 24} />
    </div>
    {back && <>
      <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 4px, transparent 4px 8px)' }} />
      {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: (hash(i, Math.floor(t * 15)) * 1900) | 0, height: 18 + i * 10, background: 'rgba(255,255,255,0.22)' }} />)}
      <div style={{ position: 'absolute', left: 60, top: 150, fontFamily: MONO, fontSize: 40, color: '#fff', textShadow: `3px 3px 0 ${INK}` }}>{'<<'} VOLTANDO NO TEMPO</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center' }}>
        <span style={{ fontFamily: ANTON, fontSize: 260, color: YEL, WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', textShadow: `12px 12px 0 ${INK}` }}>{ano}</span>
      </div>
    </>}
    <In at={W('você') - 0.05} x={70} y={190} rot={-2} from="left"><Tag size={72} bg="#fff">Você conhece</Tag></In>
    <In at={W('história') - 0.05} x={110} y={700} rot={2}><Tag size={110} bg={RED} color="#fff">a história?</Tag></In>
  </Cena>;
};

// ============ 3. 1914: nasce o Palestra Italia (7,1 - 12,8 s) ============
const Origem = () => {
  const t = useT();
  const passe = (t - S.origem) * 1.3; const k = passe % 2, ida = Math.floor(passe) % 2 === 0;
  const bx = ida ? lerp(k % 1, 0, 1, 330, 760) : lerp(k % 1, 0, 1, 760, 330);
  const p1 = sepiaGrid(jogador({ kit: KITS.palestra, pose: ida && k % 1 < 0.2 ? 'kick' : 'stand', f: 1, skin: 2, hair: 0 }), 0.7);
  const p2 = sepiaGrid(jogador({ kit: KITS.palestra, pose: !ida && k % 1 < 0.2 ? 'kick' : 'stand', f: 1, skin: 0, hair: 2 }), 0.7);
  const ano = t >= W('1914') - 0.05;
  return <Cena from={S.origem} to={S.nome}>
    <Fundo stripes />
    <In at={S.origem + 0.1} x={70} y={170} rot={-1.5} from="up"><Card src="px_1914.png" w={924} h={660} x={0} y={0} label="1º TIME · PALESTRA ITALIA" /></In>
    <In at={S.origem + 0.25} x={50} y={760} rot={-3}><Data label={ano ? 'FUNDADO EM' : 'HÁ MAIS DE'} value={ano ? '1914' : (t >= W('século') - 0.05 ? '1 SÉCULO' : '100 ANOS')} w={470} size={140} /></In>
    <In at={W('palestra') - 0.05} x={560} y={860} rot={2} from="right"><Tag size={86} bg="#fff" style={{ borderColor: VERDE }}>Palestra</Tag></In>
    <In at={W('italia') - 0.05} x={640} y={990} rot={-1} from="right"><Tag size={86} bg={VERDE} color="#fff">Italia</Tag></In>
    <In at={W('palestra') - 0.15} x={462} y={1000}><Pix g={ESC_PI} s={6} /></In>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1380, height: 70, background: '#b59a6a', borderTop: `6px solid ${INK}` }} />
    <Sp g={p1} x={300} y={1390} s={6} /><Sp g={p2} x={790} y={1390} s={6} flipX />
    <Sp g={sepiaGrid(bola(fr(t, 10, 2)), 0.6)} x={bx} y={1385 - Math.sin((k % 1) * Math.PI) * 60} s={6} />
  </Cena>;
};

// ============ 4. desafios históricos e a mudança de nome (12,8 - 16,8 s) ============
const NOME = 'PALESTRA ITALIA';
const Nome = () => {
  const t = useT(); const cai = W('nome') - 0.1;
  return <Cena from={S.nome} to={S.s1942}>
    <Fundo stripes />
    <div style={{ position: 'absolute', inset: 0, background: `rgba(20,20,30,${0.55 * cl01((t - W('desafios') + 0.2) / 0.4)})` }} />
    {t > W('desafios') && [0, 1, 2, 3, 4, 5, 6, 7].map(i => <div key={i} style={{ position: 'absolute', left: Math.round(hash(i, 4) * 1060 / 12) * 12, top: Math.round(((hash(i, 5) * 1900 + t * 1400) % 1900) / 12) * 12, width: 12, height: 60, background: 'rgba(200,210,255,0.5)' }} />)}
    <In at={W('desafios') - 0.05} x={90} y={240}><Recorte text="DESAFIOS" at={W('desafios') - 0.05} size={110} /></In>
    <In at={W('históricos') - 0.05} x={160} y={420} rot={-2}><Tag size={80} bg={RED} color="#fff">históricos</Tag></In>
    <div style={{ position: 'absolute', left: 70, top: 690, width: 940, height: 220, background: CREAM, border: `10px solid ${INK}`, boxShadow: `14px 14px 0 ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {[...NOME].map((ch, i) => {
        const d = t - cai - i * 0.05; const y = d > 0 ? 900 * d * d : 0; const r = d > 0 ? (hash(i, 7) - 0.5) * 300 * d : 0;
        const tremor = t > W('precisou') && d < 0 ? Math.sin(t * 60 + i) * 3 : 0;
        return <span key={i} style={{ fontFamily: ANTON, fontSize: 130, color: VERDE, display: 'inline-block', width: ch === ' ' ? 40 : 'auto', transform: `translate(${tremor}px, ${y}px) rotate(${r}deg)` }}>{ch}</span>;
      })}
    </div>
    <In at={W('nome') + 0.25} x={300} y={760} rot={-8}><div style={{ fontFamily: ANTON, fontSize: 120, color: RED, border: `12px solid ${RED}`, padding: '0 30px', background: 'rgba(255,248,234,0.85)', letterSpacing: 4 }}>NOVO NOME?</div></In>
    <In at={W('mudar') - 0.05} x={120} y={1060} rot={1}><Tag size={76} bg={YEL}>Mudar de nome</Tag></In>
    <Sp g={sepiaGrid(jogador({ kit: KITS.palestra, pose: 'stand', skin: 2 }), 0.6)} x={870} y={1390} s={6} />
  </Cena>;
};

// ============ 5. 1942: nasce a Sociedade Esportiva Palmeiras (16,8 - 22,9 s) ============
const NOVO = 'SOCIEDADE ESPORTIVA';
const S1942 = () => {
  const t = useT(); const tp = W('palmeiras', 0, 19);
  const m = cl01((t - tp + 0.15) / 0.9);                 // transformação do escudo e das camisas
  const typ = cl01((t - W('nasceu')) / (tp - W('nasceu')));
  const velho = jogador({ kit: KITS.palestra, pose: 'stand', skin: 2, hair: 0 }), novo = jogador({ kit: KITS.pal1942, pose: m >= 1 ? 'up' : 'stand', f: fr(t, 4, 2), skin: 2, hair: 0, smile: m >= 1 });
  const velho2 = jogador({ kit: KITS.palestra, pose: 'stand', skin: 0, hair: 2 }), novo2 = jogador({ kit: KITS.pal1942, pose: m >= 1 ? 'up' : 'stand', f: 1 - fr(t, 4, 2), skin: 0, hair: 2, smile: m >= 1 });
  return <Cena from={S.s1942} to={S.grandeza}>
    <Fundo stripes />
    <In at={S.s1942 + 0.1} x={70} y={160} rot={1.2} from="up"><Card src="px_1942.png" w={924} h={518} x={0} y={0} label="1942 · A NOVA ERA" /></In>
    <In at={W('1942') - 0.05} x={60} y={600} rot={-3}><Data label="EM" value="1942" w={400} size={150} /></In>
    {/* escudo: do Palestra ao Palmeiras */}
    <div style={{ position: 'absolute', left: 540 - 190, top: 760, width: 380, height: 420 }}>
      <div style={{ position: 'absolute', left: 8, top: 0, opacity: 1 - m }}><Pix g={ESC_PI} s={14} /></div>
      {Array.from({ length: 100 }, (_, i) => {
        const bx = i % 10, by = Math.floor(i / 10); if (m <= hash(i, 21) * 0.85) return null;
        return <div key={i} style={{ position: 'absolute', left: bx * 38, top: 20 + by * 38, width: 38, height: 38, backgroundImage: `url(${staticFile('img/escudo_pal.png')})`, backgroundSize: '380px 380px', backgroundPosition: `-${bx * 38}px -${by * 38}px`, imageRendering: 'pixelated' }} />;
      })}
      {m > 0 && m < 1 && <div style={{ position: 'absolute', inset: -60, borderRadius: '50%', border: `${20 * (1 - m)}px solid rgba(255,255,255,${1 - m})`, transform: `scale(${0.6 + m})` }} />}
    </div>
    <Sp g={mixRows(velho, novo, m)} x={170} y={1180} s={7} />
    <Sp g={mixRows(velho2, novo2, m)} x={910} y={1180} s={7} flipX />
    {/* nome novo sendo escrito */}
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1210, textAlign: 'center' }}>
      {typ > 0 && <div style={{ display: 'inline-block', background: CREAM, border: `8px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, padding: '6px 26px' }}>
        <div style={{ fontFamily: MONO, fontSize: 40, color: INK, letterSpacing: 3, minHeight: 50 }}>{NOVO.slice(0, Math.round(typ * NOVO.length))}</div>
        <div style={{ fontFamily: ANTON, fontSize: 110, color: VERDE, lineHeight: 1.05, minHeight: 116, letterSpacing: 4 }}>{t >= tp - 0.05 ? 'PALMEIRAS' : ''}</div>
      </div>}
    </div>
    {m >= 1 && <Confete t={t} t0={tp + 0.75} n={50} area={[0, 700, 1080, 700]} />}
  </Cena>;
};

// ============ escada (trajetória) ============
const Escada = ({ n, x0, y0, sw, sh, prog, kit = KITS.pal, s = 6, labels = [], icons = [], hl = -1, t }) => {
  const i = Math.min(n - 1, Math.floor(prog)), f = prog - i;
  const sx = x0 + i * sw + sw / 2 + (i < n - 1 ? f * sw : 0);
  const sy = y0 - (i + 1) * sh - (i < n - 1 ? f * sh + Math.sin(f * Math.PI) * 50 : 0);
  return <>
    {Array.from({ length: n }, (_, k) => {
      const top = y0 - (k + 1) * sh, on = k <= i, isH = k === hl;
      return <div key={k} style={{ position: 'absolute', left: x0 + k * sw, top, width: sw, height: y0 - top, background: isH ? '#ffcc1f' : on ? '#1f9a4a' : '#8fb79c', border: `6px solid ${INK}`, boxSizing: 'border-box' }}>
        <div style={{ height: 18, background: isH ? '#fff2a8' : on ? '#5fd47e' : '#c9dccf', borderBottom: `4px solid ${INK}` }} />
        {labels[k] && <div style={{ fontFamily: MONO, fontSize: 24, color: isH ? INK : '#fff', textAlign: 'center', marginTop: 10, lineHeight: 1.15, textShadow: isH ? 'none' : `2px 2px 0 ${INK}`, padding: '0 4px' }}>{labels[k]}</div>}
        {icons[k] && on && <div style={{ position: 'absolute', left: sw / 2 - 45, top: -150 }}><Pix g={taca(icons[k])} s={3} /></div>}
      </div>;
    })}
    <Sp g={jogador({ kit, pose: 'run', f: fr(t, 10), skin: 2, hair: 0 })} x={sx} y={sy} s={s} />
  </>;
};

// ============ 6. trajetória gigantesca (22,9 - 26,6 s) ============
const Grandeza = () => {
  const t = useT();
  const prog = lerp(t, S.grandeza + 0.3, S.tacas - 0.2, 0, 5.999, x => x);
  return <Cena from={S.grandeza} to={S.tacas}>
    <Fundo stripes />
    <In at={S.grandeza + 0.05} x={70} y={170} rot={-2}><Tag size={70} bg="#fff">Desde 1942</Tag></In>
    <In at={W('trajetória') - 0.05} x={70} y={290} rot={1} from="left"><Tag size={96} bg={VERDE} color="#fff">Trajetória</Tag></In>
    <In at={W('gigantesca') - 0.05} x={150} y={430} rot={-2}><Tag size={120} bg={YEL}>gigantesca!</Tag></In>
    <In at={S.grandeza + 0.15} x={790} y={170}><Escudo size={230} /></In>
    <Escada n={6} x0={30} y0={1430} sw={170} sh={120} prog={prog} t={t} icons={['brasileiro', 'copabr', 'liberta', 'brasileiro', 'copabr', 'liberta']} />
  </Cena>;
};

// ============ 7. as taças: 12, 5, 4 (26,6 - 32,6 s) ============
const LINHAS = [['brasileiro', 12, 'Campeonatos Brasileiros', '12'], ['copabr', 5, 'Copas do Brasil', 'cinco'], ['liberta', 4, 'Libertadores', 'quatro']];
const Tacas = () => {
  const t = useT();
  return <Cena from={S.tacas} to={S.ano2026}>
    <Fundo />
    {LINHAS.map(([k, n, label, word], r) => {
      const at = W(word) - 0.12, y = 160 + r * 410, p = pop(t, at, 11);
      if (p <= 0) return null;
      const cnt = Math.round(n * cl01((t - at) / (0.6 + n * 0.03)));
      const glint = cl01((t - at - 0.2) / 0.5);
      return <div key={k} style={{ position: 'absolute', left: 0, top: y, width: 1080, height: 400 }}>
        <div style={{ position: 'absolute', left: 30, top: 20, width: 300, height: 360, background: r % 2 ? '#14245c' : '#0b3d22', border: `7px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, transform: `scale(${p})`, overflow: 'hidden' }}>
          <Raios x={150} y={160} size={600} color="rgba(255,255,255,0.12)" />
          <div style={{ position: 'absolute', left: 30, top: 0 }}><Pix g={taca(k)} s={8} /></div>
          <div style={{ position: 'absolute', left: -200 + glint * 600, top: -40, width: 50, height: 460, background: 'rgba(255,255,255,0.45)', transform: 'rotate(20deg)' }} />
        </div>
        <div style={{ position: 'absolute', left: 370, top: 0, display: 'flex', alignItems: 'flex-end', gap: 20, transform: `translateX(${(1 - p) * 200}px)`, opacity: Math.min(1, p * 2) }}>
          <div style={{ fontFamily: ANTON, fontSize: 210, lineHeight: 1, color: INK, WebkitTextStroke: `4px ${INK}`, textShadow: `8px 8px 0 ${YEL}` }}>{cnt}</div>
        </div>
        <div style={{ position: 'absolute', left: 560, top: 40, transform: `scale(${p})`, transformOrigin: 'left center' }}><Tag size={label.length > 16 ? 44 : 54} bg={r === 0 ? YEL : r === 1 ? '#fff' : VERDE} color={r === 2 ? '#fff' : INK} pad="4px 16px">{label}</Tag></div>
        <div style={{ position: 'absolute', left: 370, top: n > 6 ? 205 : 240, display: 'flex', flexWrap: 'wrap', width: n > 6 ? 6 * 66 : 690, gap: 6 }}>
          {Array.from({ length: n }, (_, i) => i < cnt ? <div key={i} style={{ transform: `scale(${pop(t, at + i * 0.05, 10)})` }}><Pix g={taca(k)} s={n > 6 ? 2 : 2.4} /></div> : null)}
        </div>
      </div>;
    })}
  </Cena>;
};

// ============ prateleira da temporada 2026 ============
const SLOTS = [['paulista', 'PAULISTA'], ['liberta', 'LIBERTADORES'], ['copabr', 'COPA DO BRASIL']];
const Prateleira = ({ y = 1130, fills = [] }) => {
  const t = useT();
  return <div style={{ position: 'absolute', left: 60, top: y, width: 960, height: 300 }}>
    <div style={{ position: 'absolute', left: 0, top: 226, width: 960, height: 34, background: '#7a4a20', border: `6px solid ${INK}`, boxShadow: `8px 8px 0 ${INK}`, boxSizing: 'border-box' }} />
    {SLOTS.map(([k, lab], i) => {
      const at = fills[i]; const p = at !== undefined ? pop(t, at, 11) : 0;
      return <div key={k} style={{ position: 'absolute', left: 30 + i * 310, top: 0, width: 280, height: 230 }}>
        {p <= 0 ? <div style={{ position: 'absolute', left: 74, top: 44, width: 120, height: 176, border: '6px dashed rgba(255,255,255,0.7)', boxSizing: 'border-box', fontFamily: ANTON, fontSize: 90, color: 'rgba(255,255,255,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>?</div>
          : <div style={{ position: 'absolute', left: 80, top: 50, transform: `translateY(${(1 - p) * -260}px)` }}><Pix g={taca(k)} s={4} /></div>}
        <div style={{ position: 'absolute', left: -10, top: 268, width: 300, textAlign: 'center', fontFamily: MONO, fontSize: 25, color: '#fff', textShadow: `3px 3px 0 ${INK}` }}>{lab}</div>
      </div>;
    })}
  </div>;
};
const ESTRELAS_2026 = [[0.1, 200, 300, '#ffcc1f'], [0.35, 860, 260, '#22b052'], [0.7, 520, 180, '#ffffff'], [1.1, 260, 520, '#22b052'], [1.4, 820, 560, '#ffcc1f'], [1.9, 540, 380, '#ffffff'], [2.3, 180, 240, '#ffcc1f']];

// ============ 8. 2026 entrou para a história (32,6 - 35,7 s) ============
const Ano2026 = () => {
  const t = useT(); const at = W('2026') - 0.1; const p = pop(t, at, 9);
  const sh = t > at && t < at + 0.3 ? Math.sin((t - at) * 90) * 14 * (1 - (t - at) / 0.3) : 0;
  return <Cena from={S.ano2026} to={S.paulista}>
    <Estadio t={t} horizonte={150} />
    <Fogos t={t} t0={at} list={ESTRELAS_2026} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', transform: `translateX(${sh}px) scale(${p > 0 ? 0.4 + 0.6 * p : 0}) rotate(-3deg)` }}>
      <span style={{ fontFamily: ANTON, fontSize: 330, color: YEL, WebkitTextStroke: `20px ${INK}`, paintOrder: 'stroke fill', textShadow: `16px 16px 0 ${INK}`, letterSpacing: 8 }}>2026</span>
    </div>
    <In at={W('história', 0, 33) - 0.05} x={150} y={800} rot={2}><Tag size={90} bg={VERDE} color="#fff">para a história</Tag></In>
    <In at={S.ano2026 + 0.1} x={70} y={190} rot={-2}><Tag size={56} bg="#fff">Temporada</Tag></In>
    <Prateleira />
  </Cena>;
};

// ============ 9-11. as três comemorações de 2026 ============
const Comemoracao = ({ from, to, src, w, h, label, rotulo, tipo, kit, at, fills, cores }) => {
  const t = useT(); const u = t - from;
  const ergue = t >= at;
  return <Cena from={from} to={to}>
    <Estadio t={t} horizonte={150} flash={t > at && t < at + 0.12 ? 0.35 : 0} />
    <Raios x={540} y={560} size={1600} color="rgba(255,255,255,0.1)" />
    <Card src={src} w={w} h={h} x={(1080 - w) / 2} y={175} label={rotulo} rot={-1} scale={1 + 0.05 * cl01(u / 2.5)} />
    <In at={at - 0.05} x={0} y={175 + h + 40} rot={-3} from="up"><div style={{ width: 1080, textAlign: 'center' }}><Tag size={74} bg={YEL}>{label}</Tag></div></In>
    {/* jogador erguendo a taça */}
    <div style={{ position: 'absolute', left: 60, top: 0 }}>
      {ergue && <div style={{ position: 'absolute', left: 30, top: 1140 - 336 - 176 + 40 - Math.abs(Math.sin(t * 5)) * 16 }}><Pix g={taca(tipo)} s={4} /></div>}
      <Sp g={jogador({ kit, pose: ergue ? 'lift' : 'run', f: fr(t, 8), skin: 1, hair: 1, smile: ergue })} x={90} y={1140 - (ergue ? Math.abs(Math.sin(t * 5)) * 16 : 0)} />
    </div>
    <Sp g={jogador({ kit, pose: 'up', f: fr(t, 4, 2), skin: 3, hair: 3, smile: true })} x={980} y={1140 - Math.abs(Math.sin(t * 6 + 1)) * 30} />
    <Confete t={t} t0={at} area={[0, 150, 1080, 1300]} cores={cores} />
    <Prateleira y={1130} fills={fills} />
  </Cena>;
};

// ============ 12. três conquistas (43,3 - 47,3 s) ============
const Tres = () => {
  const t = useT(); const at = W('três') - 0.1;
  return <Cena from={S.tres} to={S.ambicao}>
    <Estadio t={t} horizonte={150} />
    <Raios x={540} y={760} size={1800} color="rgba(255,204,31,0.22)" />
    <In at={at} x={70} y={170} rot={-2}><div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ fontFamily: ANTON, fontSize: 220, color: YEL, WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', textShadow: `10px 10px 0 ${INK}`, lineHeight: 1 }}>3</div>
      <Tag size={80} bg="#fff">títulos em 2026</Tag></div></In>
    <div style={{ position: 'absolute', left: 60, top: 920, width: 960, height: 70, background: '#2f8a3a', border: `7px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}` }} />
    {['paulista', 'liberta', 'copabr'].map((k, i) => <In key={k} at={S.tres + 0.1 + i * 0.15} x={90 + i * 310} y={575} from="up"><Pix g={taca(k)} s={8} /></In>)}
    {[0, 1, 2, 3, 4, 5].map(i => <Sp key={i} g={jogador({ kit: i % 3 === 2 ? KITS.palBranco : KITS.pal, pose: i % 2 ? 'up' : 'hug', f: fr(t + i * 0.3, 4, 2), skin: i, hair: i, smile: true })} x={110 + i * 172} y={1390 - Math.abs(Math.sin(t * 6 + i)) * 26} s={6} />)}
    <In at={W('inesquecível') - 0.05} x={120} y={1030} rot={2}><Tag size={70} bg={VERDE} color="#fff">Temporada inesquecível</Tag></In>
    <Confete t={t} t0={S.tres} area={[0, 150, 1080, 1300]} cores={['#ffcc1f', '#11803d', '#ffffff']} />
  </Cena>;
};

// ============ 13. a ambição: o próximo degrau é o mundo (47,3 - 49,8 s) ============
const Ambicao = () => {
  const t = useT();
  const prog = lerp(t, S.ambicao + 0.3, S.toluca - 0.3, 2, 3.0, x => x);
  return <Cena from={S.ambicao} to={S.toluca}>
    <Fundo stripes />
    <In at={W('ambição') - 0.05} x={70} y={180} rot={-2}><Tag size={110} bg={RED} color="#fff">Ambição</Tag></In>
    <In at={W('não', 0, 47) - 0.05} x={110} y={330} rot={1}><Tag size={60} bg="#fff">não terminou por aí</Tag></In>
    <Escada n={5} x0={20} y0={1430} sw={208} sh={150} prog={prog} t={t} hl={3}
      labels={['PAULISTA ✓', 'LIBERTA- DORES ✓', 'COPA DO BRASIL ✓', 'INTER- CONTINEN- TAL', 'MUNDO']} />
    <div style={{ position: 'absolute', left: 20 + 4 * 208 + 104 - 90, top: 1430 - 5 * 150 - 264 - 10 + Math.sin(t * 3) * 8 }}><Pix g={taca('mundial')} s={6} /></div>
    <Raios x={20 + 4 * 208 + 104} y={1430 - 5 * 150 - 130} size={700} color="rgba(255,204,31,0.35)" />
  </Cena>;
};

// ============ 14. Toluca: o placar, o lance e os autores dos gols (49,8 - 56,4 s) ============
const T_GOL = S.toluca + 0.35;
const Toluca = () => {
  const t = useT(); const tB = W('com', 0, 53.5) - 0.12;
  const a = t >= W('2', 0, 52) - 0.05 ? 2 : t >= T_GOL + HIT ? 1 : 0, b = t >= W('1', 0, 52) - 0.05 ? 1 : 0;
  return <Cena from={S.toluca} to={S.avancou}>
    {t < tB ? <>
      <Lance t0={T_GOL} />
      <Gol at={T_GOL + HIT + 0.05} y={430} />
      <Placar a={a} b={b} x={110} y={150} />
      <In at={W('nesta') - 0.05} x={640} y={290} rot={3}><Tag size={52} bg={YEL}>quarta-feira</Tag></In>
      <In at={W('venceu') - 0.05} x={60} y={300} rot={-3} from="left"><Tag size={60} bg={VERDE} color="#fff">Vitória!</Tag></In>
    </> : <>
      <Estadio t={t} horizonte={150} />
      <Retrato from={tB} y={160} zoom={0.1} origin="50% 30%" />
      <In at={tB + 0.02} x={60} y={1010} rot={-2}><Tag size={56} bg="#fff">gols do Palmeiras</Tag></In>
      <In at={W('flaco') - 0.05} x={60} y={1110} rot={-2} from="left"><div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><Pix g={bola()} s={9} /><Tag size={84} bg={YEL}>Flaco López</Tag></div></In>
      <In at={W('ramón') - 0.05} x={260} y={1260} rot={2} from="right"><div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><Pix g={bola(1)} s={9} /><Tag size={84} bg={VERDE} color="#fff">Ramón Sosa</Tag></div></In>
      <Confete t={t} t0={tB} area={[0, 150, 1080, 1000]} n={60} />
    </>}
  </Cena>;
};

// ============ 15-17. o caminho na Copa Intercontinental (56,4 - 66,5 s) ============
const Badge = ({ bg, fg, txt, size = 150, borda = '#fff' }) => (
  <div style={{ width: size, height: size * 1.12, background: bg, border: `8px solid ${INK}`, outline: `5px solid ${borda}`, outlineOffset: -16, borderRadius: '18px 18px 50% 50%', boxShadow: `8px 8px 0 ${INK}`,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ANTON, fontSize: size * 0.34, color: fg, boxSizing: 'border-box' }}>{txt}</div>
);
const No = ({ y, at, titulo, children, cor = '#fff', status }) => {
  const t = useT(); const p = pop(t, at, 11); if (p <= 0) return null;
  return <div style={{ position: 'absolute', left: 100, top: y, width: 930, transform: `scale(${0.7 + 0.3 * p})`, opacity: Math.min(1, p * 2), transformOrigin: 'center top' }}>
    <div style={{ display: 'inline-block', background: INK, color: '#fff', fontFamily: MONO, fontSize: 30, padding: '4px 16px', letterSpacing: 2 }}>{titulo}</div>
    <div style={{ background: cor, border: `8px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, padding: '18px 26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 190 }}>{children}</div>
    {status}
  </div>;
};
const Chave = () => {
  const t = useT();
  const N = [[290, S.avancou], [680, W('mamelodi') - 0.2], [1070, W('psg') - 0.1]];
  const tb = [S.avancou + 0.2, W('terá'), W('se', 0, 62) + 0.1, W('psg')];
  const seg = t < tb[1] ? 0 : t < tb[3] ? lerp(t, tb[2], tb[3], 1, 2, x => x) : 2;
  const ballY = lerp(seg, 0, 2, 420, 1200, x => x);
  return <Cena from={S.avancou} to={S.final}>
    <Fundo />
    <In at={W('intercontinental') - 0.1} x={60} y={150} rot={-1}><Tag size={64} bg={YEL}>Copa Intercontinental</Tag></In>
    <div style={{ position: 'absolute', left: 50, top: 380, width: 0, height: 780, borderLeft: `10px dashed ${INK}`, opacity: 0.35 }} />
    <No y={N[0][0]} at={N[0][1]} titulo="QUARTA-FEIRA" status={<In at={W('avançou') - 0.05} x={560} y={215} rot={6}><div style={{ fontFamily: ANTON, fontSize: 70, color: '#fff', background: VERDE, border: `7px solid ${INK}`, padding: '0 20px', boxShadow: `7px 7px 0 ${INK}` }}>AVANÇOU ✓</div></In>}>
      <Escudo size={150} /><div style={{ fontFamily: ANTON, fontSize: 120, color: INK }}>2 x 1</div><Badge bg="#d21f2c" fg="#fff" txt="TOL" size={140} />
    </No>
    <No y={N[1][0]} at={N[1][1]} titulo="PRÓXIMO JOGO" cor="#fffbe6">
      <Escudo size={150} />
      <Sp g={jogador({ kit: KITS.pal, pose: 'stand', skin: 1, hair: 1 })} x={300} y={218} s={5} />
      <div style={{ fontFamily: ANTON, fontSize: 90, color: RED }}>VS</div>
      <Sp g={jogador({ kit: KITS.sundowns, pose: 'stand', skin: 3, hair: 3 })} x={620} y={218} s={5} flipX />
      <div style={{ textAlign: 'center' }}><Badge bg="#f7d417" fg="#1f43a0" txt="MS" size={130} borda="#127a3c" />
        <div style={{ fontFamily: MONO, fontSize: 22, marginTop: 6 }}>MAMELODI SUNDOWNS</div><div style={{ fontFamily: MONO, fontSize: 20, color: '#666' }}>ÁFRICA DO SUL</div></div>
    </No>
    <In at={W('se', 0, 62) - 0.05} x={130} y={985} rot={-2}><Tag size={48} bg="#fff">se vencer...</Tag></In>
    <No y={N[2][0]} at={N[2][1]} titulo="GRANDE DECISÃO" cor="#e8f0ff">
      <Escudo size={150} />
      <div style={{ fontFamily: ANTON, fontSize: 90, color: RED }}>VS</div>
      <div style={{ textAlign: 'center' }}><Badge bg="#14245c" fg="#fff" txt="PSG" size={130} borda="#d4202e" />
        <div style={{ fontFamily: MONO, fontSize: 22, marginTop: 6 }}>PARIS SAINT-GERMAIN</div><div style={{ fontFamily: MONO, fontSize: 20, color: '#666' }}>FRANÇA</div></div>
      <div style={{ marginTop: -60 }}><Pix g={taca('mundial')} s={4} /></div>
    </No>
    {t > S.avancou + 0.1 && <Sp g={bola(fr(t, 10, 2))} x={55} y={ballY} s={8} />}
    <In at={W('decisão') - 0.05} x={560} y={1355} rot={3}><Tag size={56} bg={RED} color="#fff">a grande final</Tag></In>
  </Cena>;
};

// ============ 18. encerramento: o mundo vai ficar verde? (66,5 - 73,7 s) ============
const MAO = ['...##.......', '..#ww#......', '..#ww#......', '..#ww###....', '..#ww#ww##..', '###ww#ww#w#.', '#ww#wwwww#w#', '#wwwwwwwwww#', '.#wwwwwwwww#', '..#wwwwwwww#', '...#wwwwww#.', '....######..']
  .map(r => [...r].map(c => c === '#' ? INK : c === 'w' ? '#fff' : null));
const JOINHA = ['....##......', '...#ww#.....', '...#ww#.....', '..#www#.....', '.#wwww######', '#wwwwwwwwww#', '#ww#wwwwwww#', '#ww#wwwwww#.', '#ww#wwwwwww#', '#ww#wwwwww#.', '#ww#wwwwwww#', '.##.#######.']
  .map(r => [...r].map(c => c === '#' ? INK : c === 'w' ? '#fff' : null));
const Final = () => {
  const t = useT();
  const tv = W('verde'), cta = W('comente') - 0.15, tc = W('curta'), sg = W('siga');
  const verde = cl01((t - tv + 0.1) / 1.3);
  const enc = cl01((t - cta) / 0.5);                         // globo sobe para dar lugar à chamada
  const gs = 640 - 260 * enc;
  return <Cena from={S.final} to={S.fim + 1} fade={0.15}>
    <Estadio t={t} horizonte={170} />
    <Raios x={540} y={700 - 280 * enc} size={1500} color={`rgba(34,176,82,${0.15 + 0.25 * verde})`} />
    <div style={{ position: 'absolute', left: 540 - gs / 2, top: 400 - 230 * enc }}><Globo size={gs} rot={-150 + (t - S.final) * 18 + 0} verde={verde} /></div>
    <div style={{ position: 'absolute', left: 540 + gs / 2 - 70 - 40 * enc, top: 400 - 230 * enc + gs - 200 + 80 * enc, transform: `scale(${1 - 0.4 * enc})`, transformOrigin: 'left top' }}><Pix g={taca('mundial', verde)} s={7} /></div>
    <In at={W('mundo', 0, 66) - 0.05} x={60} y={180} rot={-2} out={cta}><Tag size={90} bg="#fff">O mundo vai</Tag></In>
    <In at={tv - 0.05} x={150} y={1080} rot={2} out={cta}><Tag size={120} bg={VERDE} color="#fff">ficar verde?</Tag></In>
    {t < cta + 0.3 && [0, 1, 2, 3].map(i => <Sp key={i} style={{ opacity: 1 - cl01((t - cta) / 0.3) }} g={jogador({ kit: KITS.pal, pose: t > tv ? 'up' : 'stand', f: fr(t + i * 0.25, 4, 2), skin: i + 1, hair: i, smile: t > tv })} x={150 + i * 260} y={1430 - (t > tv ? Math.abs(Math.sin(t * 6 + i)) * 24 : 0)} s={6} />)}
    {/* chamada final */}
    <In at={cta} x={70} y={640} rot={-2}><div style={{ position: 'relative', background: '#fff', border: `8px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, padding: '16px 34px', borderRadius: 24 }}>
      <div style={{ fontFamily: ANTON, fontSize: 92, color: INK, lineHeight: 1.05 }}>COMENTE SUA APOSTA</div>
      <div style={{ fontFamily: MONO, fontSize: 34, color: VERDE, marginTop: 6 }}>O VERDÃO VAI SER CAMPEÃO DO MUNDO?</div>
      <div style={{ position: 'absolute', left: 80, bottom: -46, width: 0, height: 0, borderLeft: '40px solid transparent', borderRight: '10px solid transparent', borderTop: `46px solid ${INK}` }} />
    </div></In>
    <In at={tc - 0.05} x={80} y={980}><div style={{ display: 'flex', alignItems: 'center', gap: 20, background: YEL, border: `8px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, padding: '10px 26px', borderRadius: 18 }}>
      <Pix g={JOINHA} s={8} /><div style={{ fontFamily: ANTON, fontSize: 80, color: INK }}>CURTA</div></div></In>
    <In at={sg - 0.05} x={545} y={980}><div style={{ position: 'relative' }}>
      <div style={{ background: t > sg + 0.6 ? INK : RED, color: '#fff', fontFamily: ANTON, fontSize: 76, border: `8px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, padding: '8px 30px', borderRadius: 18 }}>{t > sg + 0.6 ? 'SEGUINDO ✓' : 'SIGA O CANAL'}</div>
      <div style={{ position: 'absolute', left: 330, top: 90 - 40 * cl01(1 - (t - sg - 0.15) / 0.4) }}><Pix g={MAO} s={9} /></div>
    </div></In>
    <In at={sg + 0.1} x={640} y={1150} rot={2}><div style={{ background: '#fff', border: `6px solid ${INK}`, boxShadow: `6px 6px 0 ${INK}`, fontFamily: ANTON, fontSize: 48, padding: '2px 20px', color: INK }}>FUT MAIS</div></In>
  </Cena>;
};

export const Video = () => (
  <AbsoluteFill style={{ background: '#e8e1d3' }}>
    <Abertura />
    <Rewind />
    <Origem />
    <Nome />
    <S1942 />
    <Grandeza />
    <Tacas />
    <Ano2026 />
    <Comemoracao from={S.paulista} to={S.liberta} src="px_paulista.png" w={640} h={800} label="Campeão Paulista" rotulo="PAULISTÃO 2026" tipo="paulista" kit={KITS.pal} at={W('paulista') - 0.1} fills={[W('paulista')]} cores={['#11803d', '#ffffff', '#22b052']} />
    <Comemoracao from={S.liberta} to={S.copabr} src="px_liberta.png" w={900} h={600} label="Libertadores" rotulo="LIBERTADORES 2026" tipo="liberta" kit={KITS.pal} at={W('levantar') - 0.1} fills={[S.liberta - 1, W('levantar')]} cores={['#ffcc1f', '#fff2a8', '#ffffff']} />
    <Comemoracao from={S.copabr} to={S.tres} src="px_copabr.png" w={900} h={600} label="Copa do Brasil" rotulo="COPA DO BRASIL 2026" tipo="copabr" kit={KITS.palBranco} at={W('taça') - 0.1} fills={[S.copabr - 2, S.copabr - 1, W('taça')]} cores={['#11803d', '#ffffff', '#ffcc1f']} />
    <Tres />
    <Ambicao />
    <Toluca />
    <Chave />
    <Final />
    <Topo />
    <Legendas />
  </AbsoluteFill>
);
