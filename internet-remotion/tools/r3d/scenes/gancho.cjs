// 0–3,96 s: "E se a internet do mundo inteiro parasse por 24 horas?"
// A câmera avança sobre a Terra à noite, com a rede de dados pulsando; em "parasse" os arcos caem em onda a partir do Brasil.
module.exports = {
  frag: 'globo.glsl',
  images: { DAY: 'tex/terra_dia.jpg', NIGHT: 'tex/terra_noite.jpg', CLOUD: 'tex/terra_nuvens.jpg', OCEAN: 'tex/terra_oceano.jpg' },
  params(t, S) {
    const tp = S.W('gancho', 'parasse'), t24 = S.W('gancho', '24');
    const push = S.ease(t / S.dur);
    const d = 7.4 - 2.9 * push;
    const a = 0.25 - 0.18 * push;
    const kick = Math.exp(-Math.max(0, t - tp) * 6) * (t > tp ? 1 : 0);
    return {
      camPos: [d * Math.sin(a), 0.35 - 0.2 * push, d * Math.cos(a)], camTgt: [0, -0.38 + 0.12 * push, 0], camRoll: 0.04 - 0.05 * push,
      focal: 1.7, shake: [0.012 * kick * Math.sin(t * 90), 0.012 * kick * Math.cos(t * 77)],
      spin: -0.80 + 0.06 * t, tilt: -0.14, sunDir: norm([-1.0, 0.30, -1.25]),
      arcsOn: 1, grow: S.eo(t / 0.9), kill: S.ease((t - tp - 0.05) / 0.95), dead: 0.7 * S.ease((t - tp - 0.6) / 0.6),
      cityGain: 1.0, ping: 0, atmoGain: 1.0,
      expo: 1.05 + 0.15 * Math.exp(-Math.max(0, t - t24) * 4) * (t > t24 ? 1 : 0), fade: 0.35 + 0.65 * S.eo(t / 0.25),
    };
  },
};
function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
