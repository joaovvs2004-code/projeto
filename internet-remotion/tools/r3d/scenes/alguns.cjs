// 69,84–75,34 s: "Alguns serviços poderiam continuar normalmente, enquanto outros enfrentariam dificuldades."
// A mesma cidade vista do alto: marcadores verdes acendem em "continuar"; vermelhos piscam em "outros/dificuldades".
module.exports = {
  frag: 'cidade.glsl',
  params(t, S) {
    const tCont = S.W('alguns', 'continuar'), tOut = S.W('alguns', 'outros'), tEnf = S.W('alguns', 'enfrentariam');
    const a = 0.62 - 0.30 * S.ease(t / S.dur); const d = 21.0 - 2.5 * S.ease(t / S.dur);
    return {
      camPos: [d * Math.sin(a), 14.0 - 1.5 * S.ease(t / S.dur), -7.0 + d * Math.cos(a)], camTgt: [0.0, 0.8, -7.0], camRoll: 0.0, focal: 1.6, shake: [0, 0],
      netOn: 1, netGrow: 1, netRed: 0, netTrouble: S.cl((t - tEnf) / 0.3),
      statG: S.eo((t - tCont + 0.1) / 0.35), statR: S.eo((t - tOut + 0.05) / 0.35), trainX: -2.0 + 4.0 * t, pulse: 0, cityGain: 1.0, arcGain: 1 - 0.45 * S.cl((t - tCont + 0.2) / 0.5), pylonOn: 0, expo: 1.25, fade: 1,
    };
  },
};
