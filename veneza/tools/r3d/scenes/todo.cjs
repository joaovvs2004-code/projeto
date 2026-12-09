// "Construindo Veneza" num plano contínuo: a linha do tempo inteira (tempo global), para renderizar em faixas paralelas.
const { estado } = require('./estado.cjs');
module.exports = { frag: 'veneza.glsl', scene: '*', images: { TER: 'tex/terreno.png' }, params(t) { const u = estado(t); u.T = t; return u; } };
