// Quadros de teste do castelo completo (sem linha do tempo): node render.cjs teste stills <pasta> W H t...
// O "tempo" escolhe a câmera de uma lista fixa.
const n = v => v.map(x => x / Math.hypot(...v));
const CAMS = [
  [[-60, 45, 110], [0, 6, 10], 1.0],
  [[-48, 9, 92], [-5, 6, 40], 1.1],
  [[20, 22, 70], [0, 6, 30], 1.2],
  [[0, 160, 30], [0, 0, 0], 1.0],
  [[-52, 6.2, 84], [-55, 5.6, 79], 1.6],
  [[60, 10, 20], [33, 4, 0], 1.1],
];
const z4 = k => ({ v4: Array(4 * k).fill(0) });
module.exports = {
  frag: 'castelo.glsl', scene: 'c01', images: { TER: 'tex/terreno.png' },
  params(t) {
    const c = CAMS[Math.round(t) % CAMS.length];
    return {
      T: 10 + t, camPos: c[0], camTgt: c[1], focal: c[2], camRoll: 0, shake: [0, 0], expo: 1.0, fade: 1,
      sunDir: n([0.55, 0.62, 0.55]), sunCol: [1.75, 1.62, 1.42], skyTop: [0.18, 0.45, 0.92], skyHor: [0.66, 0.82, 0.97], ambCol: [0.48, 0.58, 0.78],
      nightK: 0, wallW: 1.3, towK: [1.2, 1.2, 1.2, 1.2], towBan: 1, moatDig: 1.2, moatFill: 1.2, sluiceK: 1, plankK: [0, 0, 0, 0],
      dbK: [1, 0, 1, 0], crankA: 0, gateK: [0, 1, 0, 1], innK: [1, 1, 1, 0], keepK: [1, 1, 1, 1], craneK: [0, 0, 0, 0],
      errK: [0, 0, 0, 0], layK: [0, 0, 0, 0], flare: 0, dustK: 0, fogK: 0, pileK: 1,
      wN: 16, vN: 24, wB: [0, 2, 10, 30], vB: [0, 2, 60, 16], wP: { v4: [].concat(...Array.from({length: 16}, (_, i) => [-12 + (i % 4) * 7, 1, -4 + Math.floor(i / 4) * 6, i])) }, wA: { v4: [].concat(...Array.from({length: 16}, (_, i) => [i % 2, i, 0.99, (i % 3) + 0.0])) }, vP: { v4: [].concat(...Array.from({length: 24}, (_, i) => [-10 + (i % 6) * 4, 0.6, 54 + Math.floor(i / 6) * 3, Math.PI])) }, vA: { v4: [].concat(...Array.from({length: 24}, (_, i) => [2, i, 0.99, 3])) },
      ldP: z4(3), ldR: z4(3), rftP: [0, 0, 0, 0], rftR: [0, 0, 0, 0], ramP: [0, 0, 0, 0], ramK: [0, 0, 0, 0], cartP: [0, 0, 0, 0], cartK: [0, 0, 0, 0],
      pkP: z4(2), pkR: z4(2), penP: [0, 0, 0, 0], birdT: -1,
      hP: [-55, 4.4, 79], hYaw: Math.atan2(55, -79 + 30) , hScale: 1, legs: [0, 0, 0, 0], lean: 0, armR: [1.3, 0.3, 0.3], armL: [0.05, 0.12, 0.15], headR: [0, 0, 0],
      mouth: 0, browUp: 0.4, blink: 0, smileK: 0.9, tool: 0, hOn: 1,
    };
  },
};
