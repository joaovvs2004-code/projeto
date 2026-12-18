// Amostra 1: Sr. SabeTudo em 3D cartoon liso.
const anim = require('./anim.cjs');
module.exports = { frag: 'sabetudo.glsl', scene: 'fala', params: (t, S) => anim(t, S, false) };
