// Instantes de cada acontecimento do mundo 3D do castelo (as mesmas contas de scenes/estado.cjs), para os efeitos
// sonoros (tools/sfx.py). Saída: src/eventos.json. Uso: node tools/eventos.cjs
const fs = require('fs'), path = require('path');
const { estado, T_, TL } = require('./r3d/scenes/estado.cjs');
const r3 = v => Math.round(v * 1000) / 1000;
// varre o estado a 100 Hz e marca quando cada grandeza passa por degraus (fiadas, telhados, etc.)
const DT = 0.01, N = Math.round(TL.dur / DT);
const S = []; for (let i = 0; i <= N; i++) S.push(estado(i * DT));
function steps(get, step, from = 0) {   // instantes em que floor(get/step) aumenta
  const out = []; let last = Math.floor((get(S[0]) - from) / step + 1e-6);
  for (let i = 1; i <= N; i++) { const k = Math.floor((get(S[i]) - from) / step + 1e-6); if (k > last) { out.push(r3(i * DT)); } last = k; }
  return out;
}
function cross(get, th) { const out = []; for (let i = 1; i <= N; i++) if (get(S[i - 1]) < th && get(S[i]) >= th) out.push(r3(i * DT)); return out; }
const ev = {
  T: Object.fromEntries(Object.entries(T_).map(([k, v]) => [k, r3(v)])),
  muralha: steps(s => s.wallW, 1.16 / 14),                               // a onda de fiadas da muralha externa
  torres: [0, 1, 2, 3].map(j => steps(s => Math.min(s.towK[j], 1), 1 / 8)).flat().sort((a, b) => a - b),
  telhados: [0, 1, 2, 3].map(j => cross(s => s.towK[j], 1.06)).flat(),
  estandartes: cross(s => s.towBan, 0.2).concat(cross(s => s.keepK[2], 0.2)),
  fosso: steps(s => Math.min(s.moatDig, 1), 1 / 24),
  internas: steps(s => s.innK[0], 1 / 10).concat(steps(s => Math.min(s.innK[1], 1), 1 / 6), steps(s => Math.min(s.innK[2], 1), 1 / 6)).sort((a, b) => a - b),
  fortaleza: steps(s => s.keepK[0], 1 / 30),
  portaria: steps(s => s.gateK[3], 1 / 12),
  ponte: steps(s => s.dbK[0], 1 / 8),
  catraca: steps(s => s.crankA, Math.PI / 3),                           // dentes do sarilho
  rastrilhoDesce: cross(s => -s.gateK[2], -0.05),
  rastrilhoSobe: cross(s => s.gateK[2], 0.15),
  ponteSobe: cross(s => s.dbK[1], 0.05), ponteFecha: cross(s => s.dbK[1], 0.98), ponteDesce: cross(s => -s.dbK[1], -0.95),
};
fs.writeFileSync(path.join(__dirname, '..', 'src', 'eventos.json'), JSON.stringify(ev));
for (const [k, v] of Object.entries(ev)) if (k !== 'T') console.log(k, v.length, v.slice(0, 6).join(' '), v.length > 6 ? '…' : '');
