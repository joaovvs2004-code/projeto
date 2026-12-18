// 42,12–48,40 s: "Porém, comunicações, monitoramento e operações portuárias poderiam sofrer grandes interrupções."
// O porto à noite: navio atracado, guindastes parados, luzes vermelhas de alerta piscando.
module.exports = {
  frag: 'mar.glsl',
  params(t, S) {
    const u = t / S.dur; const tCom = S.W('portos', 'comunicações'), tInt = S.W('portos', 'interrupções');
    const a = -0.85 + 0.30 * S.ease(u);
    return {
      camPos: [-19 + 3 * S.ease(u), 13 - 2.5 * S.ease(u), 30 - 5 * S.ease(u)], camTgt: [6.0, 4.5, -3.0], camRoll: 0.0, focal: 1.6,
      shake: [0, 0], shipZ: 0.3, portOn: 1, warn: S.ease((t - tCom) / 0.4) * (1 + 0.6 * S.ease((t - tInt) / 0.3)), dusk: 0.15, radarOn: 1 - S.ease((t - tCom) / 1.5),
      expo: 1.1, fade: 1,
    };
  },
};
