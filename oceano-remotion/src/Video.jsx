import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { FPS, DUR, SC, SceneCtx, Captions } from './lib';
import { Defs, DepthHUD } from './fx';
import { Chamado, Pergunta, Coragem, Criaturas, Suspiro, Mergulho, Descida, Pressao, Vida, Dentes } from './scenes1';
import { Biolum, Impressionante, Milhares, Naopara, Fossa, Cientistas, Coragem2, Risada, Subida, Comente } from './scenes2';

// Vídeo inteiro: 20 cenas, cada uma começando na primeira palavra dela no áudio pronto (src/timeline.json).
// Por cima de todas: profundímetro/manômetro (DepthHUD) e legendas palavra a palavra.
const MAP = { chamado: Chamado, pergunta: Pergunta, coragem: Coragem, criaturas: Criaturas, suspiro: Suspiro, mergulho: Mergulho, descida: Descida,
  pressao: Pressao, vida: Vida, dentes: Dentes, biolum: Biolum, impressionante: Impressionante, milhares: Milhares, naopara: Naopara, fossa: Fossa,
  cientistas: Cientistas, coragem2: Coragem2, risada: Risada, subida: Subida, comente: Comente };
export { FPS, DUR };
// semLegenda: só para gerar o quadro de 3,00 s usado na passagem da abertura (o vídeo normal não usa)
export const Video = ({ semLegenda = false }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Defs />
    {SC.map(s => {
      const C = MAP[s.name]; const f0 = Math.round(s.t0 * FPS), f1 = Math.round(s.t1 * FPS);
      return <Sequence key={s.name} from={f0} durationInFrames={f1 - f0}><SceneCtx.Provider value={f0 / FPS}><C /></SceneCtx.Provider></Sequence>;
    })}
    <DepthHUD />
    {!semLegenda && <Captions />}
  </AbsoluteFill>
);
