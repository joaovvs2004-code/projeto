// 13,24–20,06 s: "Mas calma! Antes de imaginar aviões caindo e cidades entrando em colapso, você precisa saber de uma coisa…"
// A cena exagerada da imaginação: avenida à noite, céu vermelho, avião caindo, prédios desabando; em "você" a imagem congela.
module.exports = {
  frag: 'colapso.glsl',
  params(t, S) {
    const tIm = S.W('calma', 'imaginar'), tAv = S.W('calma', 'aviões'), tCid = S.W('calma', 'cidades'), tVoce = S.W('calma', 'você');
    const tt = Math.min(t, tVoce + 0.05);            // congela em "você"
    const u = tt / S.dur;
    // avião: entra no alto à esquerda em "aviões" e mergulha
    const tp = tt - (tAv - 0.35);
    const v = norm([0.55, -0.62, 0.05]); const sp = 10.5;
    const P = [-9 + v[0] * sp * tp, 25 + v[1] * sp * tp, -26 + v[2] * sp * tp];
    const yaw = Math.atan2(v[0], v[2]), pitch = Math.asin(-v[1]);
    return {
      T: tt,
      camPos: [1.6 - 0.8 * u, 2.6 + 0.6 * u, 11 - 2.5 * S.ease(u)], camTgt: [0, 9.5, -16], camRoll: -0.04 + 0.03 * u, focal: 1.55,
      shake: t > tCid && t < tVoce ? [0.03 * Math.sin(t * 61), 0.03 * Math.cos(t * 53)] : [0, 0],
      collapse: S.ease((tt - tCid + 0.1) / 1.6), plPos: P, plRot: [pitch, yaw, 0.5 + 0.3 * tp], plVel: v.map(x => x * 1.6), plOn: tp > 0 && P[1] > -2 ? 1 : 0,
      desat: 0.85 * S.ease((t - tVoce) / 0.35), fireI: 1.0,
      expo: 1.1, fade: S.ease((t - tIm + 0.5) / 0.6),
    };
  },
};
function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
