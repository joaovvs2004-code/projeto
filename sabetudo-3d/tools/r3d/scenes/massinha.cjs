// Amostra 2: Sr. SabeTudo em massinha (12 poses por segundo, como stop-motion).
const anim = require('./anim.cjs');
module.exports = { frag: 'sabetudo.glsl', scene: 'fala', params: (t, S) => anim(t, S, true) };
