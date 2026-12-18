// 89,46–94,40 s: "Agora me responde: você conseguiria passar 24 horas sem internet?" — estúdio em vermelho, contagem de 24 h.
module.exports = {
  frag: 'estudio.glsl',
  canvas: { w: 1050, h: 1000, draw: require('./estudio_tela.cjs') },
  params(t, S) {
    const u = t / S.dur; const t24 = S.W('pergunta', '24'), tNet = S.W('pergunta', 'internet');
    return {
      camPos: [-0.6 + 1.0 * S.ease(u), 1.3, 7.8 - 0.8 * S.ease(u)], camTgt: [0, 1.75, -1.2], camRoll: 0, focal: 1.6, shake: [0, 0],
      wallGain: 1.3, accent: [1.0, 0.22, 0.28], beams: 1.0, pulse: 0.5 + 0.5 * Math.sin(t * 6),
      expo: 1.0, fade: 1,
      _cv: { modo: 'pergunta', t, t24, tNet },
    };
  },
};
