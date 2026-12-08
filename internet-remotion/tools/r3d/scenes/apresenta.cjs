// 20,06–24,08 s: "O Sr. Sabe Tudo vai explicar o que realmente aconteceria!" — estúdio 3D com o telão.
module.exports = {
  frag: 'estudio.glsl',
  canvas: { w: 1050, h: 1000, draw: require('./estudio_tela.cjs') },
  params(t, S) {
    const u = t / S.dur; const tReal = S.W('apresenta', 'realmente');
    return {
      camPos: [0.7 - 1.1 * S.ease(u), 1.3, 7.9 - 0.8 * S.ease(u)], camTgt: [0, 1.75, -1.2], camRoll: 0, focal: 1.6, shake: [0, 0],
      wallGain: 1.25 * S.eo(t / 0.35) + 0.15, accent: [0.25, 0.6, 1.0], beams: 1.0, pulse: 0.5 + 0.5 * Math.sin(t * 5),
      expo: 1.0, fade: S.eo(t / 0.15),
      _cv: { modo: 'apresenta', t, tReal },
    };
  },
};
