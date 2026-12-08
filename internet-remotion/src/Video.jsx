import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { FPS, DUR, SC, SceneCtx, Captions, Sabetudo, Corner, useAt, cl01 } from './lib';
import { Chip, Big, Status, Glitch, Flash } from './hud';

// Vídeo inteiro: 15 cenas renderizadas em 3D (tools/r3d, shaders próprios), cada uma começando na primeira palavra
// dela no áudio pronto (src/timeline.json). Por cima: brilho (bloom), etiquetas, o Sr. SabeTudo e as legendas.
export { FPS, DUR };
const full = { position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 };
const Clip = ({ name, bloom = 0.42 }) => (
  <>
    <OffthreadVideo src={staticFile(`clips/${name}.mp4`)} muted style={full} />
    {bloom > 0 && <OffthreadVideo src={staticFile(`clips/${name}.mp4`)} muted style={{ ...full, filter: 'blur(16px) brightness(1.05) contrast(1.9) saturate(1.25)', mixBlendMode: 'screen', opacity: bloom }} />}
  </>);
const TOP = 230, TOP2 = 350, LOW = 1420, LOW2 = 1545;

const Gancho = () => { const { W } = useAt(); return (<>
  <Clip name="gancho" bloom={0.5} />
  <Chip at={W('gancho', 'parasse') + 0.1} y={TOP} kind="no" text="INTERNET DESLIGADA" />
  <Big at={W('gancho', '24')} y={LOW} text="24 HORAS" sub="O MUNDO SEM INTERNET" />
</>); };

const Minutos = () => { const { W } = useAt(); return (<>
  <Clip name="minutos" bloom={0.35} />
  <Glitch />
  <Chip at={W('minutos', 'Pix')} x={290} y={LOW} kind="no" text="PIX" />
  <Chip at={W('minutos', 'mensagens')} x={760} y={LOW} kind="no" text="MENSAGENS" />
  <Chip at={W('minutos', 'aplicativos')} x={290} y={LOW2} kind="no" text="APLICATIVOS" size={40} />
  <Chip at={W('minutos', 'serviços')} x={760} y={LOW2} kind="no" text="SERVIÇOS" size={40} />
</>); };

const Calma = () => { const { W } = useAt(); const t = useCurrentFrame() / FPS; return (<>
  <Clip name="calma" bloom={0.45} />
  <Glitch color="#ff6a3d" />
  <Chip at={W('calma', 'imaginar')} y={TOP} kind="warn" text="SÓ NA IMAGINAÇÃO" />
  <Corner t0={0.05} react={t > W('calma', 'você') ? undefined : 'wow'} />
</>); };

const Apresenta = () => (<>
  <Clip name="apresenta" bloom={0.4} />
  <Flash />
  <Sabetudo x={540} y={1805} s={0.86} t0={0.05} wave={1} />
</>);

const Avioes = () => { const { W } = useAt(); return (<>
  <Clip name="avioes" bloom={0.35} />
  <Glitch />
  <Chip at={W('avioes', 'navegação')} y={TOP} kind="ok" text="NAVEGAÇÃO PRÓPRIA" />
  <Chip at={W('avioes', 'comunicação')} y={TOP2 + 10} kind="ok" text="COMUNICAÇÃO PRÓPRIA" />
  <Big at={W('avioes', 'não')} y={LOW} text="NÃO CAIRIAM" color="#ffffff" glowC="#21c46b" size={120} sub="DO CÉU" />
</>); };

const Aeroportos = () => { const { W } = useAt(); return (<>
  <Clip name="aeroportos" bloom={0.4} />
  <Glitch color="#ffb020" />
  <Chip at={W('aeroportos', 'operações')} x={540} y={LOW} kind="warn" text="OPERAÇÕES" />
  <Chip at={W('aeroportos', 'informações')} x={540} y={LOW2} kind="warn" text="INFORMAÇÕES" />
</>); };

const Navios = () => { const { W } = useAt(); return (<>
  <Clip name="navios" bloom={0.35} />
  <Glitch />
  <Chip at={W('navios', 'equipamentos')} y={TOP} kind="ok" text="EQUIPAMENTOS PRÓPRIOS" size={42} />
  <Chip at={W('navios', 'navegar')} y={TOP2} kind="ok" text="PARA NAVEGAR" size={42} />
</>); };

const Portos = () => { const { W } = useAt(); return (<>
  <Clip name="portos" bloom={0.4} />
  <Glitch color="#ff3b30" />
  <Chip at={W('portos', 'comunicações')} x={540} y={LOW - 40} kind="warn" text="COMUNICAÇÕES" size={42} />
  <Chip at={W('portos', 'monitoramento')} x={540} y={LOW + 80} kind="warn" text="MONITORAMENTO" size={42} />
  <Chip at={W('portos', 'operações')} x={540} y={LOW + 200} kind="warn" text="OPERAÇÕES PORTUÁRIAS" size={42} />
  <Big at={W('portos', 'interrupções') - 0.15} y={TOP + 40} text="INTERRUPÇÕES" color="#ffffff" glowC="#ff3b30" size={112} />
</>); };

const Pagar = () => { const { W } = useAt(); return (<>
  <Clip name="pagar" bloom={0.35} />
  <Glitch />
  <Chip at={W('pagar', 'Aplicativos')} y={TOP} kind="no" text="APLICATIVOS BANCÁRIOS" size={42} />
  <Chip at={W('pagar', 'pagamentos')} y={TOP2} kind="no" text="PAGAMENTOS DIGITAIS" size={42} />
</>); };

const Dinheiro = () => { const { W } = useAt(); const t = useCurrentFrame() / FPS; return (<>
  <Clip name="dinheiro" bloom={0.4} />
  <Glitch color="#21c46b" />
  <Chip at={W('dinheiro', 'desapareceria')} to={W('dinheiro', 'registros') - 0.2} y={TOP} kind="ok" text="O DINHEIRO NÃO SOME" />
  {t < W('dinheiro', 'registros') + 0.2 && <Corner t0={0.0} react="laugh" />}
</>); };

const Hospitais = () => { const { W } = useAt(); return (<>
  <Clip name="hospitais" bloom={0.42} />
  <Glitch />
  <Chip at={W('hospitais', 'hospitais')} to={W('hospitais', 'transportes') - 0.25} y={TOP} kind="no" text="HOSPITAIS" glow={false} />
  <Chip at={W('hospitais', 'transportes')} to={W('hospitais', 'empresas') - 0.25} y={TOP} kind="no" text="TRANSPORTES" glow={false} />
  <Chip at={W('hospitais', 'empresas')} to={W('hospitais', 'Muitos') - 0.2} y={TOP} kind="no" text="EMPRESAS" glow={false} />
  <Chip at={W('hospitais', 'conectados')} y={LOW} kind="net" text="SISTEMAS CONECTADOS" />
</>); };

const Alguns = () => { const { W } = useAt(); return (<>
  <Clip name="alguns" bloom={0.45} />
  <Chip at={W('alguns', 'continuar')} y={LOW} kind="ok" text="FUNCIONANDO NORMALMENTE" size={40} />
  <Chip at={W('alguns', 'enfrentariam')} y={LOW2 + 10} kind="no" text="COM DIFICULDADES" size={40} />
</>); };

const Energia = () => { const { W } = useAt(); return (<>
  <Clip name="energia" bloom={0.5} />
  <Glitch color="#ffd23f" />
  <Chip at={W('energia', 'surpreendente')} to={W('energia', 'internet') - 0.2} y={TOP} kind="gold" text="O DETALHE SURPREENDENTE" size={40} />
  <Status at={W('energia', 'parar')} x={290} y={1560} kind="no" title="INTERNET" sub="PAROU" />
  <Status at={W('energia', 'energia')} x={790} y={1560} kind="ok" title="ENERGIA" sub="CONTINUA" />
</>); };

const Depe = () => { const { W } = useAt(); return (<>
  <Clip name="depe" bloom={0.45} />
  <Glitch />
  <Chip at={W('depe', 'pé')} to={W('depe', 'simples') - 0.2} y={TOP} kind="ok" text="O MUNDO CONTINUA DE PÉ" size={42} />
  <Chip at={W('depe', 'enorme')} y={TOP} kind="warn" text="UM ENORME PROBLEMA" size={42} />
</>); };

const Pergunta = () => (<>
  <Clip name="pergunta" bloom={0.4} />
  <Flash color="#ff3b30" />
  <Sabetudo x={540} y={1805} s={0.86} t0={0.05} />
</>);

const MAP = { gancho: Gancho, minutos: Minutos, calma: Calma, apresenta: Apresenta, avioes: Avioes, aeroportos: Aeroportos, navios: Navios, portos: Portos,
  pagar: Pagar, dinheiro: Dinheiro, hospitais: Hospitais, alguns: Alguns, energia: Energia, depe: Depe, pergunta: Pergunta };

export const Video = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    {SC.map(s => {
      const C = MAP[s.name]; const f0 = Math.round(s.t0 * FPS), f1 = Math.round(s.t1 * FPS);
      return <Sequence key={s.name} from={f0} durationInFrames={f1 - f0}><SceneCtx.Provider value={f0 / FPS}><C /></SceneCtx.Provider></Sequence>;
    })}
    <Captions />
  </AbsoluteFill>
);
