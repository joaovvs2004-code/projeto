import React from 'react';
import { AbsoluteFill, OffthreadVideo, staticFile } from 'remotion';
import { FPS, DUR, Captions } from './lib';

// Vídeo inteiro: o mundo 3D do castelo (tools/r3d, shader scenes/castelo.glsl, estado em scenes/estado.cjs),
// renderizado em public/clips/castelo3d_1080.mp4. Por cima: só um brilho leve e as legendas da narração.
export { FPS, DUR };
const full = { position: 'absolute', left: 0, top: 0, width: 1080, height: 1920 };

export const Video = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <OffthreadVideo src={staticFile('clips/castelo3d_1080.mp4')} muted style={full} />
    <OffthreadVideo src={staticFile('clips/castelo3d_1080.mp4')} muted style={{ ...full, filter: 'blur(14px) brightness(1.05) contrast(1.6) saturate(1.2)', mixBlendMode: 'screen', opacity: 0.18 }} />
    <Captions />
  </AbsoluteFill>);
