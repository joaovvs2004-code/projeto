// Animação comum aos dois acabamentos: gestos, cabeça, sobrancelhas, piscadas e boca pela voz.
// Trecho: "...de uma coisa… O Sr. Sabe Tudo vai explicar o que realmente aconteceria!" (5,05 s)
const TL = require('../../../src/timeline.json');
const POSES = {
  aponta: { w: [-0.85, 0.80, 1.30], e: [-1.35, -0.05, 0.55], r: [-1.20, Math.PI, -0.35], i: 1 },    // aponta para a câmera, como na arte
  si:     { w: [-0.45, 0.25, 1.00], e: [-1.25, -0.25, 0.45], r: [0.60, 0.0, 1.05], i: 1 },          // aponta para si mesmo
  meio:   { w: [-0.95, 0.35, 0.75], e: [-1.30, -0.30, 0.30], r: [-0.70, 0.3, 0.30], i: 0.4 },              // mão aberta explicando
  ideia:  { w: [-1.40, 1.05, 0.70], e: [-1.55, 0.00, 0.35], r: [0.0, 0.25, 0.12], i: 1 },                  // indicador para cima
};
module.exports = function anim(t, S, clay) {
  const tc = clay ? Math.floor(t * 12) / 12 : t;
  const W = (c, w, n = 0) => S.W(c, w, n);
  const tCoisa = W('calma', 'coisa'), tSr = W('apresenta', 'Sr.'), tVai = W('apresenta', 'vai'), tReal = W('apresenta', 'realmente'), tAc = W('apresenta', 'aconteceria');
  const keys = [[0, 'aponta'], [tSr - 0.25, 'si'], [tVai + 0.05, 'meio'], [tReal - 0.25, 'ideia']];
  let P = POSES.aponta;
  const mix = (a, b, k) => ({ w: a.w.map((v, i) => v + (b.w[i] - v) * k), e: a.e.map((v, i) => v + (b.e[i] - v) * k), r: a.r.map((v, i) => v + (b.r[i] - v) * k), i: a.i + (b.i - a.i) * k });
  for (let j = 1; j < keys.length; j++) P = mix(P, POSES[keys[j][1]], S.ease((tc - keys[j][0]) / 0.38));
  const w = P.w.slice();
  const pump = Math.exp(-Math.pow((tc - tCoisa - 0.12) / 0.12, 2)); w[2] += 0.14 * pump;          // empurra o dedo no "coisa"
  const shake = tc > tAc ? 0.035 * Math.sin((tc - tAc) * 22) * Math.exp(-(tc - tAc) * 1.5) : 0; w[0] += shake;
  const fi = Math.min(TL.mouth.length - 1, Math.max(0, Math.round(tc * 30)));
  const m0 = TL.mouth[fi] || 0, m1 = TL.mouth[Math.max(0, fi - 1)] || 0;
  const mouth = clay ? m0 : 0.6 * m0 + 0.4 * m1;
  const bump = (a, d) => Math.exp(-Math.pow((tc - a) / d, 2));
  const brow = 0.15 + 0.8 * S.ease((tc - tCoisa + 0.05) / 0.2) * (1 - S.ease((tc - tCoisa - 0.6) / 0.3)) + 0.95 * S.ease((tc - tReal + 0.05) / 0.2) * (1 - S.ease((tc - 4.6) / 0.3));
  const blink = Math.max(bump(1.06, 0.05), bump(2.45, 0.05), bump(4.78, 0.05));
  const hr = [
    0.05 * Math.sin(tc * 2.1) + 0.05 * mouth + 0.08 * bump(tCoisa + 0.1, 0.18) - 0.06 * S.ease((tc - tReal) / 0.3),
    0.07 * Math.sin(tc * 1.3) - 0.10 * S.ease((tc - tSr + 0.2) / 0.3) * (1 - S.ease((tc - tVai) / 0.3)),
    0.03 * Math.sin(tc * 1.7) + 0.07 * S.ease((tc - tSr) / 0.3) * (1 - S.ease((tc - tVai) / 0.3)) - 0.06 * S.ease((tc - tReal) / 0.3),
  ];
  const u = t / S.dur;
  return {
    T: tc, mouthOpen: mouth, smile: 0.55 + 0.3 * S.ease((tc - tReal) / 0.4), blink: blink > 0.5 ? 1 : blink * 2, browUp: Math.min(1, brow),
    headRot: hr, wristR: w, elbowR: P.e, handRot: P.r, indexExt: P.i, gaze: [0, 0.12 * S.ease((tc - tReal) / 0.3)], breathe: Math.sin(tc * 2.0),
    boil: clay ? Math.floor(t * 12) * 1.37 : 0, clay: clay ? 1 : 0,
    camPos: [0.25 - 0.15 * S.ease(u), 1.75, 9.6 - 0.7 * S.ease(u)], camTgt: [-0.15, 1.2, 0], camRoll: 0, focal: 1.45, shake: [0, 0], expo: 1.1, fade: 1,
  };
};
