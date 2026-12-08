import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { FPS, Captions, cl01 } from './lib';

// Abertura de 3 s (só o trecho 0–3 s do vídeo final; a narração não muda).
// public/monstro.mp4 é a criatura abissal renderizada em 3D por tools/monstro (shader próprio, sem IA):
// surge do escuro iluminada pela isca, abre os olhos, a boca acende por dentro e ela avança contra a câmera.
// Aqui entram o brilho (bloom), as legendas e, no fim, o quadro original de 3,00 s, para a passagem ser contínua.

export const Gancho = () => {
  const t = useCurrentFrame() / FPS;
  const back = cl01((t - 2.66) / 0.30);
  const full = { position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <OffthreadVideo src={staticFile('monstro.mp4')} muted style={full} />
      <OffthreadVideo src={staticFile('monstro.mp4')} muted style={{ ...full, filter: 'blur(18px) brightness(1.1) contrast(2.4) saturate(1.3)', mixBlendMode: 'screen', opacity: 0.55 }} />
      <Img src={staticFile('still30_sem_legenda.png')} style={{ ...full, opacity: back }} />
      <Captions />
    </AbsoluteFill>);
};
