// Exporta, quadro a quadro, a câmera do mundo 3D (mesma de scenes/estado.cjs) para src/cam.json:
// a composição projeta pontos 3D na tela com ela (rótulos presos aos objetos). Uso: node tools/camtrack.cjs
const fs = require('fs'), path = require('path');
const { estado } = require('./r3d/scenes/estado.cjs');
const TL = require('../src/timeline.json');
const n = Math.round(TL.dur * TL.fps) + 1, r = v => Math.round(v * 1e4) / 1e4, cam = [];
for (let f = 0; f < n; f++) { const u = estado(f / TL.fps); cam.push([...u.camPos, ...u.camTgt, u.focal].map(r)); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'cam.json'), JSON.stringify(cam));
console.log('cam.json', cam.length, 'quadros');
