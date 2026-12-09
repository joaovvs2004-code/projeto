// Projeção de pontos do mundo 3D na tela 1080x1920, com a mesma câmera do shader (src/cam.json, um registro por quadro:
// posição, alvo e focal). Mesma conta de camRay() em tools/r3d/common.glsl, invertida.
import CAM from './cam.json';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nz = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// devolve [x, y, profundidade]; profundidade <= 0: atrás da câmera
export const proj = (P, t) => {
  const c = CAM[Math.max(0, Math.min(CAM.length - 1, Math.round(t * 30)))];
  const pos = c.slice(0, 3), fo = c[6];
  const fw = nz(sub(c.slice(3, 6), pos)), rt = nz(cr(fw, [0, 1, 0])), up = cr(rt, fw);
  const d = sub(P, pos), z = dot(d, fw);
  return [540 + fo * dot(d, rt) / z * 1920, 960 - fo * dot(d, up) / z * 1920, z];
};

// o barco 5 do Grande Canal (mesma conta de boats() no shader): o rótulo BARCOS acompanha ele
const fract = x => x - Math.floor(x);
const hash11 = p => { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); };
const md = (a, n) => ((a % n) + n) % n;
const xgc = z => 12 * Math.sin(-(z - 3) * 0.05 + 0.6);
export const barco = (t, k = 5) => {
  const dir = md(k, 2) < 0.5 ? 1 : -1;
  const zk = 2 - md(t * (0.9 + 0.35 * hash11(k * 3.1)) * dir + k * 12.3, 104);
  const sl = -0.6 * Math.cos(-(zk - 3) * 0.05 + 0.6); const l = Math.hypot(sl, 1);
  const tg = [sl / l, 1 / l], nr = [tg[1], -tg[0]];
  return [xgc(zk) + nr[0] * 1.2 * dir, 0.35, zk + nr[1] * 1.2 * dir];
};
export const anchor = (P, t) => (P === 'barco' ? barco(t) : P);
