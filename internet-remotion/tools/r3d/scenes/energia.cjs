// 75,34–82,84 s: "E aqui está o detalhe mais surpreendente: a internet parar não significa que a energia elétrica também vai acabar."
// Torres de transmissão chegando à cidade. Os arcos de dados ficam vermelhos e apagam em "internet parar";
// a cidade continua acesa e a energia corre pelos cabos em "energia elétrica".
module.exports = {
  frag: 'cidade.glsl',
  params(t, S) {
    const tInt = S.W('energia', 'internet'), tPar = S.W('energia', 'parar'), tNao = S.W('energia', 'não'), tEn = S.W('energia', 'energia'), tEl = S.W('energia', 'elétrica');
    const u = S.ease(t / S.dur);
    const red = S.cl((t - tInt - 0.1) / 0.25);
    const die = S.cl((t - tPar) / 0.7);
    const lerp = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
    const cp = lerp([-1.2, 1.3, 27.0], [-1.7, 1.9, 24.3], u);
    const ct = lerp([-2.0, 2.7, 0.0], [-1.8, 2.4, -4.0], u);
    return {
      camPos: cp, camTgt: ct, camRoll: -0.02, focal: 1.55, shake: [0, 0],
      netOn: 1 - die, netGrow: 1, netRed: red, netTrouble: 0,
      statG: 0, statR: 0, trainX: -9.0 + 4.0 * t, pulse: 0.15 + 0.85 * S.ease(S.cl((t - tEn + 0.1) / 0.6)),
      cityGain: 1.0 + 0.12 * S.cl((t - tEl) / 0.4), arcGain: 1, pylonOn: 1, expo: 1.25, fade: 1,
    };
  },
};
