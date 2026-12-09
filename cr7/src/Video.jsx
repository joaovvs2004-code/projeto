import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion';
import { FPS, DUR, S, W, BG, INK, RED, YEL, CREAM, GREEN, GOLD, ANTON, HAND, MONO, cl01, lerp, hash, useT, pop,
  Fundo, Cena, Box, In, Tag, Nota, Data, Moldura, Img, Escudo, Topo, Legendas } from './lib';
import { Pix, kid, ballon, euro, bandeira, coracao, aviao, sporting, lisboa, Mapa, proj, rotaPt, MS } from './pixel';

// História de Cristiano Ronaldo: vídeo explicativo no formato dos vídeos de história de clubes.
// A narração manda: cada cena começa e cada informação aparece na palavra dita (src/timeline.json).

const F = t => Math.round(t * FPS);
const KID = kid({ a: '#f4f4f4', shorts: '#1d3f8a' });
const KID_SCP = kid({ a: '#127a3e', b: '#f4f4f4', shorts: '#1b1b1b', socks: '#127a3e', ball: false });
const BALLON = ballon(), EURO = euro(), CORACAO = coracao(), AVIAO = aviao(), SCP = sporting(), LISBOA = lisboa();

// ---------- recursos visuais ----------
const Raios = ({ x, y, size = 1400, color = 'rgba(255,204,31,0.35)' }) => {
  const t = useT();
  return <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', transform: `rotate(${t * 12}deg)`,
    background: `repeating-conic-gradient(${color} 0deg 9deg, transparent 9deg 22deg)`, WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 68%)' }} />;
};
const Confete = ({ at, n = 110, dur = 3.2, cores = [RED, YEL, GREEN, '#fff'] }) => {
  const t = useT(); const u = t - at;
  if (u < 0 || u > dur) return null;
  return <>{Array.from({ length: n }, (_, i) => {
    const x = hash(i, 3) * 1080, vy = 500 + hash(i, 5) * 700, y = -60 + u * vy - 200 * hash(i, 7), r = u * 400 * (hash(i, 9) - 0.5);
    const s = 14 + hash(i, 11) * 16;
    return <div key={i} style={{ position: 'absolute', left: x + Math.sin(u * 3 + i) * 30, top: y, width: s, height: s * 0.6, background: cores[i % cores.length], border: `3px solid ${INK}`, transform: `rotate(${r}deg)`, opacity: cl01((dur - u) / 0.4) }} />;
  })}</>;
};
// número que conta até o valor
const Conta = ({ at, to, dur = 0.8 }) => { const t = useT(); return <>{Math.round(to * lerp(t, at, at + dur, 0, 1))}</>; };
const Cartao = ({ children, bg = '#fff', w, style }) => (
  <div style={{ width: w, background: bg, border: `8px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, ...style }}>{children}</div>
);
// letras recortadas (estilo bilhete), uma por caixa
const Recorte = ({ text, at, size = 120, step = 0.05 }) => {
  const t = useT(); const cores = [['#fff', INK], [RED, '#fff'], [YEL, INK], [INK, '#fff']];
  return <div style={{ display: 'flex', gap: 10 }}>{[...text].map((ch, i) => {
    const p = pop(t, at + i * step); const [bg, c] = cores[(i * 7 + 3) % 4];
    return <div key={i} style={{ fontFamily: ANTON, fontSize: size, lineHeight: 1.1, background: bg, color: c, border: `6px solid ${INK}`, padding: '0 12px', boxShadow: `6px 6px 0 ${INK}`,
      transform: `scale(${p}) rotate(${(hash(i, 2) - 0.5) * 12}deg)`, opacity: p > 0 ? 1 : 0 }}>{ch}</div>;
  })}</div>;
};
const Pino = ({ x, y, at }) => {
  const t = useT(); const p = pop(t, at); if (p <= 0) return null;
  const pulse = (t - at) % 1;
  return <>
    <div style={{ position: 'absolute', left: x - 40 * (1 + pulse), top: y - 40 * (1 + pulse), width: 80 * (1 + pulse), height: 80 * (1 + pulse), borderRadius: '50%', border: `5px solid ${YEL}`, opacity: 1 - pulse }} />
    <div style={{ position: 'absolute', left: x - 18, top: y - 18, width: 36, height: 36, borderRadius: '50%', background: RED, border: `6px solid ${INK}`, transform: `scale(${p})` }} />
  </>;
};
const Linha = ({ x1, y1, x2, y2 }) => {
  const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  return <div style={{ position: 'absolute', left: x1, top: y1 - 4, width: len, height: 8, background: INK, transform: `rotate(${ang}deg)`, transformOrigin: '0 50%' }} />;
};
const Funchal = ({ from, to, start }) => (
  <Sequence from={F(from)} durationInFrames={F(to) - F(from)}>
    <OffthreadVideo src={staticFile('clips/funchal.mp4')} startFrom={F(start)} muted style={{ position: 'absolute', inset: 0, width: 1080, height: 1920 }} />
  </Sequence>
);
const Escurece = () => <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0) 22%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.5))' }} />;

// ---------- cenas ----------
const Abertura = () => {
  const t = useT(); const a = S.abertura, b = S.antes;
  return <Cena from={a} to={b} fade={0.01}>
    <Fundo stripes />
    <Box x={50} y={420} style={{ transform: 'rotate(-2deg)' }}>
      <Cartao w={980} style={{ height: 760, overflow: 'hidden' }}>
        <Img src="px_bernabeu.png" w={964} h={744} fit="cover" pos="50% 40%" style={{ transform: `scale(${lerp(t, a, b, 1.04, 1.16)})` }} />
      </Cartao>
    </Box>
    <Raios x={720} y={900} />
    <Box x={440} y={lerp(t, a, b, 430, 400)}><Img src="cr7_real.png" w={590} h={1048} /></Box>
    <In at={0.1} x={44} y={170} rot={-2} from="left"><Tag size={64}>Você conhece</Tag></In>
    <In at={W('cristiano')} x={34} y={280} rot={-2} from="left"><Tag size={124} bg={INK} color="#fff">Cristiano</Tag></In>
    <In at={W('ronaldo')} x={34} y={450} rot={-1} from="left"><Tag size={124} bg={RED} color="#fff">Ronaldo</Tag></In>
    <In at={W('lendário')} x={60} y={700} rot={-6}><Nota size={78} color={INK} style={{ background: CREAM, padding: '2px 16px', border: `5px solid ${INK}` }}>o lendário</Nota></In>
    <In at={W('cr7')} x={70} y={810} rot={-8}>
      <div style={{ width: 330, height: 330, borderRadius: '50%', background: YEL, border: `10px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: ANTON, fontSize: 150, color: INK }}>CR7</div>
    </In>
  </Cena>;
};

const Antes = () => {
  const t = useT();
  return <Cena from={S.antes} to={S.funchal1}>
    <Fundo stripes />
    <Box x={540 - 240} y={700} style={{ transform: `rotate(${t * 40}deg)` }}><Pix g={BOLA} s={20} /></Box>
    <In at={W('antes')} x={60} y={260} rot={-2} from="left"><Tag size={90}>Antes de</Tag></In>
    <In at={W('conquistar')} x={60} y={400} rot={-2} from="left"><Tag size={130} bg={INK} color="#fff">conquistar</Tag></In>
    <In at={W('mundo')} x={60} y={580} rot={-1} from="left"><Tag size={130} bg={RED} color="#fff">o mundo</Tag></In>
    <In at={W('ele')} x={560} y={1250} rot={-4}><Nota size={86}>ele era…</Nota></In>
  </Cena>;
};
const BOLA = (() => { const g = Array.from({ length: 24 }, () => Array(24).fill(null));
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const dx = x - 11.5, dy = y - 11.5, d = dx * dx + dy * dy; if (d < 132) {
    const pent = [[11.5, 11.5], [4, 7], [19, 7], [6, 19], [17, 19], [11.5, 1]].some(([px, py]) => (x - px) ** 2 + (y - py) ** 2 < 7);
    g[y][x] = pent ? '#262626' : (dx + dy > 10 ? '#d4d4d4' : '#f6f6f6'); } }
  return g.map((r, y) => r.map((c, x) => !c && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a]) ? INK : c)); })();

const Funchal1 = () => (
  <Cena from={S.funchal1} to={S.historia}>
    <Funchal from={S.funchal1} to={S.historia} start={0} />
    <Escurece />
    <Box x={40} y={150}><Moldura w={1000} h={1200} label="REC · AQUI COMEÇA A HISTÓRIA" color="#fff" /></Box>
    <In at={W('garoto')} x={70} y={1030} rot={-2} from="left"><Tag size={64}>Um garoto</Tag></In>
    <In at={W('pequena')} x={70} y={1150} rot={-2} from="left"><Tag size={84} bg={RED} color="#fff">de uma pequena ilha</Tag></In>
    <In at={W('portuguesa')} x={560} y={1280} rot={3}><Tag size={60} bg={YEL}>portuguesa</Tag></In>
  </Cena>
);

const CAPITULOS = ['MADEIRA', 'SPORTING', 'MANCHESTER UNITED', 'REAL MADRID', 'NOVOS DESAFIOS', 'PORTUGAL'];
const Historia = () => {
  const t0 = W('tornou');
  return <Cena from={S.historia} to={S.madeira}>
    <Fundo stripes />
    <In at={W('essa')} x={60} y={200} rot={-2} from="left"><Tag size={70}>E essa é</Tag></In>
    <In at={W('história', 0, 11)} x={50} y={310} rot={-2} from="left"><Tag size={140} bg={INK} color="#fff">a história</Tag></In>
    <In at={W('como')} x={50} y={500} rot={-1} from="left"><Tag size={110} bg={RED} color="#fff">de CR7</Tag></In>
    <In at={W('lenda')} x={480} y={540} rot={-5}><Nota size={84}>como virou lenda</Nota></In>
    {CAPITULOS.map((c, i) => (
      <In key={c} at={t0 + i * 0.22} x={90 + (i % 2) * 40} y={720 + i * 112} from="left">
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 84, height: 84, background: i === 0 ? RED : '#fff', color: i === 0 ? '#fff' : INK, border: `6px solid ${INK}`, borderRadius: 14, fontFamily: MONO, fontSize: 40,
            display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `6px 6px 0 ${INK}` }}>{i + 1}</div>
          <Tag size={58} shadow={6} border={6}>{c}</Tag>
        </div>
      </In>
    ))}
  </Cena>;
};

const Madeira = () => (
  <Cena from={S.madeira} to={S.mapa}>
    <Funchal from={S.madeira} to={S.mapa} start={3.0} />
    <Escurece />
    <In at={W('cristiano', 1)} x={60} y={180} rot={-2} from="left"><Tag size={64}>Cristiano Ronaldo</Tag></In>
    <In at={W('nasceu')} x={60} y={300} rot={-3}><Data label="NASCEU EM" value={useT() >= W('1985') ? '1985' : '····'} w={500} size={170} /></In>
  </Cena>
);

const V_LARGO = { lon: -10, lat: 36, span: 20 }, V_PERTO = { lon: -12.6, lat: 34.8, span: 11 };
const vista = t => { const u = lerp(t, S.mapa + 0.1, S.mapa + 1.3, 0, 1); return { lon: V_LARGO.lon + (V_PERTO.lon - V_LARGO.lon) * u, lat: V_LARGO.lat + (V_PERTO.lat - V_LARGO.lat) * u, span: V_LARGO.span * Math.pow(V_PERTO.span / V_LARGO.span, u) }; };
const P = (v, lon, lat) => proj(v, lon, lat).map(c => c * MS);
const Rotulos = ({ v }) => <>{[['ESPANHA', -4.5, 40.2], ['MARROCOS', -6.5, 31.8], ['OCEANO ATLÂNTICO', -17.5, 37.5]].map(([n, lo, la]) => {
  const [x, y] = P(v, lo, la);
  return <div key={n} style={{ position: 'absolute', left: x - 120, top: y, width: 240, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: n.startsWith('OCEANO') ? '#cfe3f7' : '#5b4a2e', letterSpacing: 3 }}>{n}</div>;
})}</>;
const Mapa1 = () => {
  const t = useT(); const v = vista(t);
  const [mx, my] = P(v, -16.91, 32.65), [px, py] = P(v, -8.2, 39.6);
  const pt = lerp(t, W('portugal'), W('portugal') + 0.4, 0, 1);
  return <Cena from={S.mapa} to={S.paixao}>
    <Mapa v={v} pt={pt} t={t} />
    <Pino x={mx} y={my} at={W('ilha', 1)} />
    <In at={W('ilha', 1)} x={mx - 60} y={my - 230} rot={-2}><Tag size={66}>Ilha da Madeira</Tag></In>
    <In at={W('madeira')} x={mx - 20} y={my + 50}><div style={{ fontFamily: MONO, fontSize: 36, color: '#fff', background: INK, padding: '4px 14px', border: `4px solid #fff` }}>FUNCHAL</div></In>
    <In at={W('portugal')} x={px - 300} y={py - 60} rot={2}><Tag size={70} bg={RED} color="#fff">Portugal</Tag></In>
    <Rotulos v={v} />
  </Cena>;
};

const Paixao = () => {
  const t = useT();
  return <Cena from={S.paixao} to={S.decisao}>
    <Fundo />
    <In at={W('desde')} x={60} y={190} rot={-2} from="left"><Tag size={76}>Desde pequeno</Tag></In>
    <In at={W('bola')} x={60} y={320} rot={-2} from="left"><Tag size={96} bg={INK} color="#fff">a bola era</Tag></In>
    <In at={W('paixão')} x={60} y={470} rot={-1} from="left"><Tag size={96} bg={RED} color="#fff">sua maior paixão</Tag></In>
    <Box x={260} y={640} style={{ transform: `scale(${lerp(t, S.paixao, S.decisao, 1, 1.05)})`, transformOrigin: '50% 100%' }}><Pix g={KID} s={18} /></Box>
    <In at={W('paixão') + 0.2} x={760} y={1080} rot={-8}><Pix g={CORACAO} s={16} /></In>
    <In at={S.paixao + 0.3} x={40} y={1300} rot={-3}><div style={{ fontFamily: MONO, fontSize: 32, background: CREAM, border: `4px solid ${INK}`, padding: '4px 14px' }}>FUNCHAL · ILHA DA MADEIRA</div></In>
  </Cena>;
};

const Decisao = () => (
  <Cena from={S.decisao} to={S.rota}>
    <Fundo stripes />
    <In at={W('mas')} x={60} y={200} rot={-2} from="left"><Tag size={70}>Para realizar</Tag></In>
    <In at={W('sonho')} x={60} y={320} rot={-2} from="left"><Tag size={110} bg={YEL}>seu sonho</Tag></In>
    <Box x={70} y={560}><Recorte text="DECISÃO" at={W('decisão')} size={124} /></Box>
    <Box x={160} y={760}><Recorte text="DIFÍCIL" at={W('difícil')} size={124} /></Box>
    <In at={S.decisao + 0.2} x={640} y={950}><Pix g={KID} s={11} /></In>
    <In at={W('precisou')} x={90} y={1080} rot={-4}><Nota size={80}>longe de casa…</Nota></In>
  </Cena>
);

const Rota = () => {
  const t = useT(); const v = V_PERTO;
  const [mx, my] = P(v, -16.91, 32.65), [lx, ly] = P(v, -9.14, 38.72);
  const r = lerp(t, W('partiu'), W('lisboa') + 0.6, 0, 1, x => x);
  const [ax, ay] = rotaPt(v, Math.max(0.001, r));
  return <Cena from={S.rota} to={S.sporting}>
    <Mapa v={v} pt={1} rota={r} t={t} />
    <Pino x={mx} y={my} at={S.rota} />
    <Rotulos v={v} />
    <In at={W('12')} x={120} y={200} rot={-3}><Data label="AOS" value="12 ANOS" w={460} size={130} /></In>
    <In at={W('família')} x={mx + 40} y={my - 170} rot={-6}><Pix g={CORACAO} s={12} /></In>
    <In at={W('família')} x={mx - 60} y={my + 50} rot={-2}><Tag size={56}>Deixou a família</Tag></In>
    {r > 0 && r < 1 && <Box x={ax - 50} y={ay - 40} style={{ transform: 'rotate(45deg)' }}><Pix g={AVIAO} s={10} /></Box>}
    {r >= 0.98 && <Pino x={lx} y={ly} at={W('lisboa') + 0.5} />}
    <In at={W('lisboa')} x={lx - 470} y={ly - 40} rot={-2}><Tag size={86} bg={YEL}>Lisboa</Tag></In>
  </Cena>;
};

const Sporting = () => (
  <Cena from={S.sporting} to={S.manutd}>
    <Fundo />
    <In at={S.sporting + 0.05} x={60} y={200} rot={-1}>
      <Cartao w={960} bg="#bfe0f2" style={{ overflow: 'hidden', paddingTop: 30 }}><Pix g={LISBOA} s={13} /></Cartao>
    </In>
    <In at={S.sporting + 0.25} x={90} y={230} rot={-3}><Tag size={60}>Lisboa</Tag></In>
    <In at={W('categorias')} x={60} y={720} rot={-2} from="left"><Tag size={74} bg={INK} color="#fff">Categorias de base</Tag></In>
    <In at={W('trajetória')} x={600} y={860}><Pix g={KID_SCP} s={13} /></In>
    <In at={W('sporting')} x={80} y={880} rot={-4}><Escudo size={300} bg={CREAM} pad={20}><Pix g={SCP} s={10} /></Escudo></In>
    <In at={W('sporting')} x={60} y={1240} rot={-2}><Tag size={78} bg={GREEN} color="#fff">Sporting — Lisboa</Tag></In>
  </Cena>
);

const ManUtd = () => (
  <Cena from={S.manutd} to={S.mundo}>
    <Fundo />
    <In at={W('2003')} x={60} y={190} rot={-3}><Data label="CHEGADA" value="2003" w={430} size={150} /></In>
    <In at={W('manchester')} x={700} y={170} rot={4}><Escudo src="escudo_mu.png" size={320} pad={16} /></In>
    <In at={W('alex')} x={60} y={540} rot={-1} from="left"><Tag size={80} bg={INK} color="#fff">Sir Alex Ferguson</Tag></In>
    <In at={W('atenção')} x={600} y={660} rot={-4}><Nota size={64}>o técnico do United</Nota></In>
    <In at={W('manchester')} x={40} y={790} from="up">
      <Moldura w={1000} h={500} label="MANCHESTER UNITED · 2003" color={RED}>
        <Cartao w={1000} style={{ height: 500, overflow: 'hidden', boxSizing: 'border-box' }}><Img src="jogo_pixel.png" w={984} h={484} fit="cover" /></Cartao>
      </Moldura>
    </In>
    <In at={W('united')} x={170} y={1250} rot={-2}><Tag size={80} bg={RED} color="#fff">Manchester United</Tag></In>
  </Cena>
);

const Mundo = () => {
  const t = useT();
  return <Cena from={S.mundo} to={S.real}>
    <Fundo stripes />
    <Box x={40} y={360} style={{ transform: 'rotate(2deg)' }}>
      <Cartao w={1000} style={{ height: 760, overflow: 'hidden' }}><Img src="jogo_pixel.png" w={984} h={744} fit="cover" style={{ transform: `scale(${lerp(t, S.mundo, S.real, 1.3, 1.45)})` }} /></Cartao>
    </Box>
    <Raios x={540} y={820} size={1200} />
    <Box x={110} y={lerp(t, S.mundo, S.real, 470, 440)} style={{ transform: `scale(${lerp(t, S.mundo, S.real, 1, 1.06)})` }}><Img src="cr7_mu.png" w={860} h={860} /></Box>
    <In at={W('mundo', 0, 44)} x={60} y={180} rot={-2} from="left"><Tag size={96}>O mundo conhece</Tag></In>
    <In at={W('mundo', 0, 44) + 0.25} x={600} y={300} rot={-6}><Tag size={110} bg={YEL}>CR7</Tag></In>
    <In at={W('jogador')} x={80} y={1310} rot={-3}><Nota size={66} color={INK} style={{ background: CREAM, padding: '0 14px', border: `5px solid ${INK}` }}>o jogador que estava nascendo</Nota></In>
  </Cena>;
};

const Real = () => {
  const t = useT();
  return <Cena from={S.real} to={S.bolas}>
    <Fundo />
    <Box x={40} y={180}><Cartao w={1000} style={{ height: 1180, overflow: 'hidden' }}>
      <Img src="px_bernabeu.png" w={984} h={1164} fit="cover" style={{ transform: `scale(${lerp(t, S.real, S.bolas, 1.0, 1.12)})`, transformOrigin: '50% 55%' }} />
    </Cartao></Box>
    <In at={W('real')} x={60} y={210} rot={-3}><Escudo src="px_escudo_rm.png" size={260} pad={18} /></In>
    <In at={W('madrid')} x={360} y={1220} rot={-2}><Tag size={96} bg="#fff">Real Madrid</Tag></In>
  </Cena>;
};

const ANOS_BOLA = [2008, 2013, 2014, 2016, 2017];
const Bolas = () => {
  const t = useT(); const a = W('alcançou'), b = W('impressionantes');
  return <Cena from={S.bolas} to={S.stats}>
    <div style={{ position: 'absolute', inset: 0, background: '#14161f' }} />
    <Img src="px_bernabeu.png" w={1080} h={1920} fit="cover" style={{ position: 'absolute', opacity: 0.28 }} />
    <Raios x={540} y={780} size={1500} />
    <Box x={250} y={lerp(t, S.bolas, S.stats, 330, 300)}><Img src="cr7_real.png" w={580} h={1030} /></Box>
    <In at={W('que', 0, 50)} x={60} y={180} rot={-2} from="left"><Tag size={86} bg={YEL}>5 Bolas de Ouro</Tag></In>
    <In at={W('que', 0, 50) + 0.2} x={60} y={310}><div style={{ fontFamily: MONO, fontSize: 30, color: '#fff', background: INK, border: '4px solid #fff', padding: '4px 14px' }}>CONQUISTAS DA CARREIRA, NÃO SÓ NO REAL</div></In>
    {ANOS_BOLA.map((ano, i) => {
      const at = a + (b - a) * i / 4;
      return <In key={ano} at={at} x={34 + i * 206} y={1060} from="up">
        <div style={{ textAlign: 'center' }}>
          <Pix g={BALLON} s={10} style={{ margin: '0 auto', filter: 'drop-shadow(0 0 18px rgba(255,204,31,0.7))' }} />
          <div style={{ fontFamily: MONO, fontSize: 30, color: INK, background: YEL, border: `4px solid ${INK}`, marginTop: 8, display: 'inline-block', padding: '0 10px' }}>{ano}</div>
        </div>
      </In>;
    })}
  </Cena>;
};

const STATS = [['451', 'GOLS', RED, '#fff', () => W('451')], ['438', 'PARTIDAS', '#fff', INK, () => W('438')], ['4', 'CHAMPIONS LEAGUE', YEL, INK, () => W('4', 0, 59)]];
const Stats = () => {
  const t = useT();
  return <Cena from={S.stats} to={S.depois}>
    <Fundo />
    <Box x={500} y={lerp(t, S.stats, S.depois, 420, 400)} style={{ opacity: 0.95 }}><Img src="cr7_real.png" w={560} h={995} /></Box>
    <In at={S.stats + 0.05} x={60} y={180} rot={-2}><Tag size={66}>No Real Madrid</Tag></In>
    {STATS.map(([n, label, bg, color, at], i) => (
      <In key={n} at={at()} x={50} y={330 + i * 330} rot={i % 2 ? 1.5 : -1.5} from="left">
        <Cartao bg={bg} w={i === 2 ? 760 : 620} style={{ padding: '6px 30px', boxSizing: 'border-box' }}>
          <div style={{ fontFamily: ANTON, fontSize: 190, color, lineHeight: 1.05 }}><Conta at={at()} to={+n} dur={n.length > 1 ? 0.9 : 0.3} /></div>
          <div style={{ fontFamily: ANTON, fontSize: 66, color, lineHeight: 1.1, marginTop: -10, paddingBottom: 10 }}>{label}</div>
        </Cartao>
      </In>
    ))}
    <In at={W('oficiais')} x={420} y={830} rot={-5}><Nota size={60} color={INK} style={{ background: CREAM, border: `4px solid ${INK}`, padding: '0 12px' }}>partidas oficiais</Nota></In>
  </Cena>;
};

const Depois = () => (
  <Cena from={S.depois} to={S.juve} fade={0.12}>
    <Fundo stripes />
    <In at={S.depois} x={60} y={300} rot={-2} from="left"><Tag size={150} bg={INK} color="#fff">Depois…</Tag></In>
    {['escudo_juve.png', 'escudo_mu.png', 'px_escudo_nassr.png'].map((s, i) => (
      <In key={s} at={S.depois + 0.1 + i * 0.1} x={60 + i * 330} y={760} rot={(i - 1) * 5}><Escudo src={s} size={290} pad={14} /></In>
    ))}
  </Cena>
);

const Clube = ({ from, to, img, escudo, nome, anos, faixa, cor, txt = '#fff', sub }) => {
  const t = useT();
  return <Cena from={from} to={to} fade={0.12}>
    <Fundo />
    <div style={{ position: 'absolute', left: 420, top: -200, width: 900, height: 2400, background: faixa, borderLeft: `10px solid ${INK}`, transform: 'rotate(8deg)' }} />
    <Box x={lerp(t, from, from + 0.35, 700, 450, x => 1 - Math.pow(1 - x, 3))} y={360}><Img src={img} w={610} h={1083} /></Box>
    <In at={from + 0.05} x={60} y={200} rot={-4}><Escudo src={escudo} size={320} pad={16} /></In>
    <In at={from + 0.15} x={50} y={600} rot={-2} from="left"><Tag size={96} bg={cor} color={txt}>{nome}</Tag></In>
    {sub && <In at={from + 0.25} x={60} y={740} rot={-2} from="left"><Tag size={56}>{sub}</Tag></In>}
    <In at={from + 0.3} x={60} y={sub ? 860 : 740}><div style={{ fontFamily: MONO, fontSize: 40, background: INK, color: '#fff', padding: '4px 16px', border: `4px solid ${INK}` }}>{anos}</div></In>
  </Cena>;
};

const Portugal = () => {
  const t = useT(); const e = W('eurocopa');
  return <Cena from={S.portugal} to={S.garoto}>
    <Fundo />
    <In at={S.portugal + 0.05} x={40} y={190} rot={-4}><Pix g={bandeira(t * 4)} s={13} /></In>
    <In at={W('portugal', 0, 68)} x={760} y={190} rot={5}><Escudo src="escudo_pt.png" size={260} bg={RED} pad={10} /></In>
    <Box x={470} y={lerp(t, S.portugal, S.garoto, 440, 410)}><Img src="cr7_portugal.png" w={580} h={1030} /></Box>
    {t > e && <Raios x={250} y={900} size={900} />}
    <In at={e} x={110} y={600} from="up"><Pix g={EURO} s={16} style={{ filter: 'drop-shadow(0 0 22px rgba(255,255,255,0.8))' }} /></In>
    <In at={W('2016')} x={40} y={1215} rot={-2}><Tag size={96} bg={YEL}>Eurocopa 2016</Tag></In>
    <In at={W('entrando')} x={560} y={1340} rot={-4}><Nota size={58} color={INK} style={{ background: CREAM, border: `4px solid ${INK}`, padding: '0 10px' }}>na história do país</Nota></In>
    <Confete at={e + 0.1} n={120} dur={3.6} cores={[RED, '#0f6b33', YEL, '#fff']} />
  </Cena>;
};

const Garoto = () => {
  const a = W('garoto', 1), b = W('lenda', 0, 76);
  return <Cena from={S.garoto} to={S.final}>
    <Fundo stripes />
    <In at={a} x={40} y={420} from="left"><Pix g={KID} s={14} /></In>
    <In at={W('madeira', 1)} x={40} y={1040} rot={-3}><Tag size={60}>Garoto da Madeira</Tag></In>
    <In at={b - 0.3} x={430} y={760}><div style={{ fontFamily: ANTON, fontSize: 160, color: RED, WebkitTextStroke: `8px ${INK}` }}>→</div></In>
    {useT() >= b && <Raios x={800} y={860} size={1000} />}
    <In at={b} x={560} y={340} from="right"><Img src="cr7_real.png" w={500} h={888} /></In>
    <In at={W('mundial')} x={420} y={1220} rot={-2}><Tag size={92} bg={GOLD}>Lenda mundial</Tag></In>
  </Cena>;
};

const Final = () => {
  const t = useT();
  const q = W('você', 0, 79), c = W('comente'), qm = W('quem', 0, 85), sg = W('siga');
  const tap = t > sg + 0.6 ? pop(t, sg + 0.6, 8) : 0;
  return <Cena from={S.final} to={DUR + 1}>
    <Fundo />
    <Box x={40} y={760}><Cartao w={1000} style={{ height: 560, overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', background: 'linear-gradient(#bfe0f2, #e8f4ec)' }}><Img src="px_estadio.png" w={984} h={544} fit="contain" style={{ transform: `scale(${lerp(t, S.final, DUR, 1.0, 1.15)})` }} /></div>
    </Cartao></Box>
    <Box x={150} y={lerp(t, S.final, DUR, 470, 440)}><Img src="cr7_terno.png" w={780} h={780} /></Box>
    <In at={W('agora')} x={60} y={190} rot={-3} out={q}><Nota size={90}>agora me conta…</Nota></In>
    <In at={q} x={50} y={180} rot={-2} from="left" out={c}><Tag size={104} bg={INK} color="#fff">CR7 é o maior</Tag></In>
    <In at={W('maior')} x={50} y={340} rot={-1} from="left" out={c}><Tag size={104} bg={RED} color="#fff">da história?</Tag></In>
    <In at={c} x={60} y={190} rot={-2} out={qm}>
      <div style={{ position: 'relative' }}>
        <Tag size={92} bg="#fff">Comente aqui</Tag>
        <div style={{ position: 'absolute', left: 60, top: 118, width: 0, height: 0, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderTop: `44px solid ${INK}` }} />
      </div>
    </In>
    <In at={qm} x={50} y={180} rot={-2} from="left" out={sg}><Tag size={96}>Quem merece ser</Tag></In>
    <In at={W('próximo')} x={50} y={330} rot={-1} from="left" out={sg}><Tag size={110} bg={YEL}>o próximo?</Tag></In>
    <In at={sg} x={130} y={210} out={DUR + 2}>
      <div style={{ position: 'relative', transform: `scale(${1 - 0.08 * Math.sin(Math.PI * cl01(tap))})` }}>
        <div style={{ background: t > sg + 0.75 ? INK : RED, color: '#fff', fontFamily: ANTON, fontSize: 110, padding: '10px 54px', border: `9px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, borderRadius: 26 }}>
          {t > sg + 0.75 ? 'SEGUINDO ✓' : 'SIGA O CANAL'}
        </div>
        <div style={{ position: 'absolute', left: 560, top: 120 - 40 * cl01(1 - (t - sg - 0.2) / 0.4), fontSize: 0 }}><Pix g={MAO} s={9} /></div>
      </div>
    </In>
    <In at={W('outras')} x={180} y={480} rot={-4}><Nota size={72} color={INK} style={{ background: CREAM, border: `5px solid ${INK}`, padding: '0 14px' }}>outras lendas do futebol</Nota></In>
  </Cena>;
};
const MAO = ['...##.......', '..#ww#......', '..#ww#......', '..#ww###....', '..#ww#ww##..', '###ww#ww#w#.', '#ww#wwwww#w#', '#wwwwwwwwww#', '.#wwwwwwwww#', '..#wwwwwwww#', '...#wwwwww#.', '....######..']
  .map(r => [...r].map(c => c === '#' ? INK : c === 'w' ? '#fff' : null));

export const Video = () => (
  <AbsoluteFill style={{ background: BG, overflow: 'hidden' }}>
    <Abertura /><Antes /><Funchal1 /><Historia /><Madeira /><Mapa1 /><Paixao /><Decisao /><Rota /><Sporting /><ManUtd /><Mundo />
    <Real /><Bolas /><Stats /><Depois />
    <Clube from={S.juve} to={S.mu2} img="cr7_juve.png" escudo="escudo_juve.png" nome="Juventus" anos="2018 – 2021" faixa="repeating-linear-gradient(90deg, #1b1b1b 0 70px, #f2f2f2 70px 140px)" cor={INK} />
    <Clube from={S.mu2} to={S.nassr} img="cr7_manutd.png" escudo="escudo_mu.png" nome="Manchester United" sub="o retorno" anos="2021 – 2022" faixa="#c8102e" cor={RED} />
    <Clube from={S.nassr} to={S.portugal} img="cr7_nassr.png" escudo="px_escudo_nassr.png" nome="Al-Nassr" sub="nova aventura" anos="DESDE 2023 · ARÁBIA SAUDITA" faixa="linear-gradient(#f6d21a 0 70%, #1d2f6b 70%)" cor={YEL} txt={INK} />
    <Portugal /><Garoto /><Final />
    <Topo />
    <Legendas />
  </AbsoluteFill>
);
