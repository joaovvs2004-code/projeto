// Instantes de cada acontecimento do mundo 3D (mesmas fórmulas de scenes/estado.cjs e veneza.glsl), para os efeitos
// sonoros (tools/sfx.py) e o contador de estacas da composição. Saída: src/eventos.json. Uso: node tools/eventos.cjs
const fs = require('fs'), path = require('path');
const { estado, T_, impacts, TL } = require('./r3d/scenes/estado.cjs');
const fr = x => x - Math.floor(x);
function hash12(x, y) {  // hash12 de common.glsl
  let p = [fr(x * .1031), fr(y * .1031), fr(x * .1031)];
  const d = p[0] * (p[1] + 33.33) + p[1] * (p[2] + 33.33) + p[2] * (p[0] + 33.33);
  p = p.map(v => v + d); return fr((p[0] + p[1]) * p[2]);
}
const r3 = v => Math.round(v * 1000) / 1000;
// estacas: a do apresentador entra com as 3 marretadas; as outras caem em onda a partir de T_.stkWave
const estacas = [impacts[2]];
for (let i = 0; i <= 12; i++) for (let j = 0; j <= 13; j++) {
  if (i === 0 && j === 1) continue;
  estacas.push(T_.stkWave + 0.13 * Math.hypot(i, j - 1) + 0.25 * hash12(i * 1.37, j * 1.37) + 0.45);
}
estacas.sort((a, b) => a - b);
// vigas e tábuas da plataforma (pousam quando k chega a 1)
const vigas = [];
for (let j = 0; j <= 13; j++) vigas.push([T_.platL1 + (13 - j) * 0.075 + 0.3, 1]);
for (let i = 0; i <= 12; i++) vigas.push([T_.platL2 + i * 0.08 + 0.3, 2]);
for (let j = 0; j <= 13; j++) vigas.push([T_.platL3 + (13 - j) * 0.07 + 0.3, 3]);
vigas.sort((a, b) => a[0] - b[0]);
// pedras: 1ª fiada e as 3 fiadas da base; tijolos: duas subidas das paredes
const pedras = [T_.stone0 + 0.25]; for (let k = 0; k < 3; k++) pedras.push(T_.base0 + (k + 0.15) * (T_.base1 - T_.base0) / 3);
const tijolos = [];
for (let k = 0; k < 12; k++) tijolos.push(T_.brick0 + 0.1 + k * 0.12);
for (let k = 0; k < 9; k++) tijolos.push(T_.walls1 - 1.15 + k * 0.13);
// casas da cidade: cada célula ergue suas casas quando o crescimento passa de ~0,19
const CS = 4.8, special = (i, j) => (i === 0 && j === 0) || (i === 1 && j === 0) || ((i === 4 || i === 5) && j <= 2);
const inCity = (cx, cz) => { let qx = cx / 34, qz = (cz + 45) / 50; qx *= qx; qz *= qz; return qx * qx + qz * qz < 1 - 0.18 * hash12(cx * 0.13, cz * 0.13); };
const G = []; for (let f = 0; f <= Math.round(TL.dur * 100); f++) G.push(estado(f / 100).cityG);
const casas = [];
for (let i = -9; i <= 9; i++) for (let j = 0; j <= 24; j++) {
  if (special(i, j)) continue; const cx = i * CS, cz = 0.4 - j * CS; if (!inCity(cx, cz)) continue;
  const need = Math.hypot(cx, cz - 0.4) + 5 * hash12(i * 0.71 + 0.3, j * 0.71 + 0.3) + 0.77;
  const f = G.findIndex(g => g > need); if (f >= 0) casas.push(r3(f / 100));
}
casas.sort((a, b) => a - b);
const out = { T: Object.fromEntries(Object.entries(T_).map(([k, v]) => [k, r3(v)])), marretadas: impacts.map(r3), estacas: estacas.map(r3), vigas: vigas.map(v => [r3(v[0]), v[1]]), pedras: pedras.map(r3), tijolos: tijolos.map(r3), casas };
fs.writeFileSync(path.join(__dirname, '..', 'src', 'eventos.json'), JSON.stringify(out));
console.log('estacas', estacas.length, r3(estacas[0]), '→', r3(estacas[estacas.length - 1]), '| vigas', vigas.length, '| casas', casas.length, casas[0], '→', casas[casas.length - 1]);
console.log('marretadas', out.marretadas.join(' '));
