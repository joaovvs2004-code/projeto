// O vídeo inteiro do castelo (75 s) numa só passada: node render.cjs todo video <saída.mp4> W H [f0 f1]
const { estado, blurAt } = require('./estado.cjs');
module.exports = {
  frag: 'castelo.glsl', scene: '*', images: { TER: 'tex/terreno.png' },
  params(t) { const u = estado(t); u.T = t; return u; },
  blur(t) { return blurAt(t); },
};
