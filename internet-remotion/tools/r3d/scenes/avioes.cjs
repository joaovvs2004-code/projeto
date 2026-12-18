// 24,08–33,38 s: "Primeiro: os aviões. Mesmo sem internet, eles possuem sistemas próprios de navegação e comunicação.
// Ou seja, não começariam a cair do céu." Avião em cruzeiro sobre as nuvens; a câmera chega perto e dá a volta.
module.exports = {
  frag: 'voo.glsl',
  params(t, S) {
    const u = t / S.dur;
    const tNao = S.W('avioes', 'não');
    const appr = S.eo(t / 2.2);
    const d = 30 - 14 * appr + 5 * S.ease((t - tNao + 0.6) / 2.2);
    const az = 0.30 + 0.75 * S.ease((t - 1.2) / 6.5);
    const el = 3.4 - 2.2 * appr + 1.6 * S.ease((t - tNao + 0.6) / 2.2);
    return {
      camPos: [d * Math.sin(az), el, d * Math.cos(az)], camTgt: [0, -0.9 - 0.6 * (1 - appr), 0.3 + 1.1 * S.ease((t - 1.2) / 6.5)], camRoll: 0.03 * Math.sin(t * 0.5), focal: 1.9,
      shake: [0.004 * Math.sin(t * 13.0), 0.004 * Math.cos(t * 11.0)],
      plPos: [0, 0.06 * Math.sin(t * 0.9), 0], plRot: [-0.02 + 0.01 * Math.sin(t * 0.7), 0.0, 0.07 * Math.sin(t * 0.45 + 0.4)],
      sunDir: norm([0.9, 0.20, -0.45]), cloudY: -7.5, speed: 7.0, sunWarm: 1.0, hazeRed: 0,
      expo: 1.0, fade: S.eo(t / 0.12),
    };
  },
};
function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
