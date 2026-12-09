import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Pix } from './pixel';
import { jogador, KITS, goleiroVoo, bola, taca, Globo, Estadio, AreaGol } from './sprites';
export const Teste = () => {
  const poses = [['stand'], ['run', 0], ['run', 1], ['run', 2], ['up', 0], ['lift'], ['point'], ['hug'], ['kick', 0], ['crouch']];
  return <AbsoluteFill style={{ background: '#e8e1d3' }}>
    <Estadio t={1} />
    <div style={{ position: 'absolute', left: 0, top: 20, display: 'flex', flexWrap: 'wrap', gap: 8, width: 1080 }}>
      {poses.map(([p, f], i) => <Pix key={i} g={jogador({ pose: p, f: f || 0, smile: i > 3, skin: i, hair: i })} s={4} />)}
      {['pal', 'palBranco', 'palestra', 'pal1942', 'toluca', 'goleiro', 'sundowns', 'psg'].map((k, i) => <Pix key={k} g={jogador({ kit: KITS[k], back: i % 2 === 1, num: 17 + i, skin: i })} s={4} />)}
      <Pix g={goleiroVoo()} s={4} /><Pix g={bola()} s={6} />
      {['brasileiro', 'copabr', 'liberta', 'paulista', 'mundial'].map(k => <Pix key={k} g={taca(k, 0.5)} s={6} />)}
    </div>
    <div style={{ position: 'absolute', left: 300, top: 1200 }}><Globo size={480} verde={0.5} /></div>
  </AbsoluteFill>;
};
