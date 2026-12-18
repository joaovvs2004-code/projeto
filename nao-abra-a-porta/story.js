// Linha do tempo: fonte única. Câmera, falas, foco, eventos de fita e legendas leem daqui.
// Coordenadas em metros: x leste, z sul (-z = norte, onde fica a porta). yaw 0 = olhando a porta (norte),
// yaw +π/2 = oeste (armário), yaw −π/2 = leste (janela, rádio-relógio), yaw −π = sul (escrivaninha).
import { monotone } from '/core/lib.js';
const PI = Math.PI;

export const DUR = 55.0;
export const T = {
  rollIn: .5, title: [1.0, 5.2],
  knocks: [3.0, 3.5, 4.0], whip: [4.15, 4.75],
  phoneUp1: [8.5, 9.1], rings1: [9.2, 10.2], answer: 10.9, phoneDown1: [16.9, 17.5],
  push: [17.3, 20.4],
  buzz: [21.3, 24.9], phoneUp2: [21.5, 22.0], msg1: 21.9, msg2: 24.95, phoneDown2: [28.9, 29.4],
  pan: [29.4, 31.8], hush: [31.95, 33.15], breath: 33.15, turn: [33.7, 35.3],
  zoom: [35.3, 36.3], knob: [36.5, 37.9], sob: [41.2, 42.6],
  rings2: [42.5, 43.4], answer2: 43.75,
  closet: [46.4, 49.2], afHand: [49.15, 49.6], tear: [50.25, 50.6], recOff: 50.55,
};
export const LINES = [
  { id: 'm1', t: 5.3, who: 'DOOR' }, { id: 'l1', t: 11.1, who: 'ME' }, { id: 'm2', t: 13.4, who: 'PHONE' },
  { id: 'm3', t: 18.45, who: 'DOOR' }, { id: 'm4', t: 38.05, who: 'CLOSET' }, { id: 'm5', t: 43.95, who: 'PHONE' },
  { id: 'x1', t: 51.6, who: 'NEAR' },
];

// Câmera: Lucas sentado na beira da cama
export const POS0 = [0.75, 1.12, 0.95];
export const YAW = monotone([
  [0, -0.64], [4.15, -0.64], [4.75, 0.02], [17.3, 0.02], [29.4, 0.0],
  [31.8, -PI], [33.7, -PI], [35.3, -1.5 * PI], [55, -1.5 * PI],
]);
export const PITCH = monotone([
  [0, -0.3], [4.15, -0.29], [4.75, 0.02], [8.5, 0.02], [9.1, -0.06], [16.9, -0.06], [17.5, 0.03],
  [21.5, 0.03], [22.0, -0.07], [28.9, -0.07], [29.4, 0.0], [31.8, -0.04], [33.7, -0.04], [35.3, 0.02],
  [36.3, -0.01], [46.4, -0.01], [49.2, 0.02], [55, 0.02],
]);
// Inclinação para frente no push (metros)
export const LEAN = monotone([[0, 0], [17.3, 0], [20.4, 0.32], [29.4, 0.32], [31.8, 0.0], [55, 0]]);
export const FOV = monotone([[0, 54], [17.3, 54], [20.4, 40], [29.4, 40], [31.8, 54], [35.3, 54], [36.3, 44], [55, 44]]);
// Autofoco (metros): caça = vai e volta
export const FOCUS = monotone([
  [0, .3], [0.7, .4], [1.2, 2.2], [1.6, 0.9], [1.9, 1.12], [4.15, 1.12], [4.75, .6], [5.2, 4.5], [5.5, 2.6], [8.5, 2.6],
  [9.0, .8], [9.3, .22], [9.6, .3], [16.9, .3], [17.5, 1.2], [17.9, 3.2], [18.2, 2.6], [21.5, 2.4],
  [21.9, .5], [22.2, .25], [22.5, .3], [28.9, .3], [29.4, 1.5], [33.7, 2.0], [35.3, 2.4],
  [35.6, .7], [35.9, 6], [36.15, 1.9], [36.3, 2.25], [46.4, 2.25], [48.7, 2.4], [48.95, .6], [49.15, 2.35], [49.6, 2.4], [55, 2.4],
]);
export const APER = monotone([[0, 3], [17.3, 3], [20.4, 6], [29.4, 6], [31.8, 3], [35.3, 3], [36.3, 6], [55, 6]]);
export const FEAR = monotone([
  [0, .15], [3.0, .2], [5.3, .55], [11, .45], [18, .6], [22, .6], [25, .85], [31.9, .9], [33.2, .8],
  [36.5, .9], [41.2, 1.0], [43, .9], [46.4, .8], [50.5, .8], [55, .8],
]);
export const clock = t => t < 30.0 ? 'AM  3:17' : 'AM  3:18';
export const DATE = 'JAN. 1.2000';   // camcorder velha: o relógio interno nunca foi acertado
