// Confere, a cada 0,1 s, onde cada rótulo de src/rotulos.json cai na tela: dentro da tela e fora da faixa das legendas.
// Mesma projeção de src/proj.js. Uso: node tools/checa_rotulos.cjs
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'proj.js'), 'utf8')
  .replace(/^import CAM from .*$/m, "const CAM = require('../src/cam.json');").replace(/^export /gm, '');
const m = { exports: {} }; new Function('require', 'module', src + '\nmodule.exports = { proj, anchor };')(p => require(path.join(__dirname, p)), m);
const { proj, anchor } = m.exports;
const R = require('../src/rotulos.json'), CAP = [1370, 1570];
let bad = 0;
for (const r of R) {
  let ax = [1e9, -1e9], ay = [1e9, -1e9], ty = [1e9, -1e9], tx = [1e9, -1e9], prob = new Set();
  for (let t = r.t0; t <= r.t1; t += 0.1) {
    const [x, y, z] = proj(anchor(r.P, t), t);
    const yy = y + (r.flat ? 0 : (r.dy ?? -150)), w = r.txt.length * (r.size || 62) * 0.66;
    ax = [Math.min(ax[0], x), Math.max(ax[1], x)]; ay = [Math.min(ay[0], y), Math.max(ay[1], y)];
    ty = [Math.min(ty[0], yy), Math.max(ty[1], yy)]; tx = [Math.min(tx[0], x - w / 2), Math.max(tx[1], x + w / 2)];
    if (z <= 0) prob.add('atrás');
    if (x < 20 || x > 1060 || y < 20 || y > 1900) prob.add('âncora fora');
    if (yy > CAP[0] - 60 && yy < CAP[1] + 40) prob.add('na legenda');
    if (yy < 90) prob.add('alto demais');
  }
  if (prob.size) bad++;
  console.log(`${r.txt.padEnd(28)} ${r.t0.toFixed(2)}–${r.t1.toFixed(2)}  âncora x ${ax.map(Math.round)} y ${ay.map(Math.round)}  texto y ${ty.map(Math.round)} larg ${tx.map(Math.round)} ${[...prob].join(', ')}`);
}
console.log(bad ? `${bad} rótulo(s) com problema` : 'todos os rótulos ok');
