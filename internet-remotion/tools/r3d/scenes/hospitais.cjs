// 63,68–69,84 s: "E os hospitais, transportes e empresas? Muitos dependem de sistemas conectados para funcionar."
// Cidade à noite: a câmera passa pelo hospital, pelo trem e pelos escritórios; depois sobe e os arcos de dados ligam tudo à torre.
module.exports = {
  frag: 'cidade.glsl',
  params(t, S) {
    const tTr = S.W('hospitais', 'transportes'), tEmp = S.W('hospitais', 'empresas'), tMui = S.W('hospitais', 'Muitos'), tCon = S.W('hospitais', 'conectados');
    const lerp = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
    const K = [
      { t: 0.0, p: [-1.6, 4.6, 6.8], g: [-4.2, 1.6, -2.0] },
      { t: tTr - 0.15, p: [2.2, 2.6, 8.4], g: [-0.8, 1.3, 1.0] },
      { t: tEmp - 0.1, p: [8.8, 5.2, 5.0], g: [4.0, 2.6, -4.0] },
      { t: tMui + 0.2, p: [11.0, 15.0, 17.0], g: [0.0, 1.0, -7.0] },
    ];
    let p = K[0].p, g = K[0].g;
    for (let i = 1; i < K.length; i++) { const k = S.ease(S.cl((t - K[i].t + 0.55) / 0.85)); p = lerp(p, K[i].p, k); g = lerp(g, K[i].g, k); }
    const rise = S.ease(S.cl((t - tMui - 0.3) / 3.0));
    p = lerp(p, [12.5, 18.0, 19.5], rise * 0.6);
    return {
      camPos: p, camTgt: g, camRoll: 0.0, focal: 1.6, shake: [0, 0],
      netOn: t > tMui ? 1 : 0, netGrow: S.ease(S.cl((t - tMui) / (tCon - tMui + 0.2))), netRed: 0, netTrouble: 0,
      statG: 0, statR: 0, trainX: -8.0 + 4.0 * t, pulse: 0, cityGain: 1.0, arcGain: 1, pylonOn: 0, expo: 1.25, fade: 1,
    };
  },
};
