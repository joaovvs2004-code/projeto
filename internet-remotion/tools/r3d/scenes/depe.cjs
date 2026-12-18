// 82,84–89,46 s: "O mundo continuaria de pé… mas muita coisa que parece simples poderia se tornar um enorme problema."
// A Terra de novo: cidades acesas, rede caída (traços vermelhos); em "simples"/"enorme problema" acendem alertas nas cidades.
module.exports = {
  frag: 'globo.glsl',
  images: { DAY: 'tex/terra_dia.jpg', NIGHT: 'tex/terra_noite.jpg', CLOUD: 'tex/terra_nuvens.jpg', OCEAN: 'tex/terra_oceano.jpg' },
  params(t, S) {
    const u = t / S.dur;
    const d = 4.9 - 0.9 * S.ease(u);
    const a = -0.35 + 0.5 * S.ease(u);
    const tpe = S.W('depe', 'pé'), ts = S.W('depe', 'simples'), te = S.W('depe', 'enorme');
    return {
      camPos: [d * Math.sin(a), 0.6 - 0.3 * u, d * Math.cos(a)], camTgt: [0, -0.32, 0], camRoll: -0.03 + 0.05 * u, focal: 1.7, shake: [0, 0],
      spin: -0.95 + 0.05 * t, tilt: -0.10, sunDir: norm([-1.0, 0.25, -1.1]),
      arcsOn: 0, grow: 1, kill: 1, dead: 0.55,
      cityGain: 1.0 + 0.35 * S.ease((t - tpe + 0.2) / 0.5) * (1 - 0.25 * S.ease((t - ts) / 0.6)),
      ping: 0.45 * S.ease((t - ts) / 0.5) + 0.55 * S.ease((t - te) / 0.4), atmoGain: 1.0,
      expo: 1.05, fade: S.eo(t / 0.2),
    };
  },
};
function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
