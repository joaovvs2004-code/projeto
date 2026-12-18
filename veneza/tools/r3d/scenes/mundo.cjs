// Para conferir quadros soltos: o tempo dado é o tempo GLOBAL do vídeo.
const { estado } = require('./estado.cjs');
module.exports = { frag: 'veneza.glsl', scene: 'terreno', images: { TER: 'tex/terreno.png' }, params(t) { const u = estado(t); u.T = t; return u; } };
