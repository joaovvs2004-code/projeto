// Fábrica das cenas de "Construindo Veneza": todas usam o mesmo shader e o mesmo estado global (scenes/estado.cjs).
const { estado } = require('./estado.cjs');
module.exports = name => ({
  frag: 'veneza.glsl', scene: name, images: { TER: 'tex/terreno.png' },
  params(t, S) { const g = t + S.f0 / S.FPS; const u = estado(g); u.T = g; return u; },
});
