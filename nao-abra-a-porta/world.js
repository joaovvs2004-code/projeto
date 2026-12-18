// O quarto de Lucas: paredes verde-sálvia desbotadas, assoalho, porta ao norte, guarda-roupa a oeste,
// janela com persiana a leste (luar frio), rádio-relógio vermelho (a única cor saturada).
import * as THREE from 'three';
import { mulberry, clamp } from '/core/lib.js';

const X0 = -2.1, X1 = 1.7, Z0 = -2.0, Z1 = 2.2, HC = 2.55;
export const DOOR = { x: 0.9, w: 0.84, h: 2.04 };
export const WARD = { x: -1.45, z: 0.95, w: 1.24, h: 2.08, d: 0.62 };

function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function mottle(x, w, h, seed, n, a, col) { const r = mulberry(seed); for (let i = 0; i < n; i++) { x.fillStyle = col(r); x.globalAlpha = a * r(); x.beginPath(); x.arc(r() * w, r() * h, 4 + r() * 40, 0, 7); x.fill(); } x.globalAlpha = 1; }

const wallTex = () => cv(1024, 512, (x, w, h) => {
  x.fillStyle = '#8e9a84'; x.fillRect(0, 0, w, h);
  mottle(x, w, h, 3, 260, .08, r => r() < .5 ? '#6f7c68' : '#a7b09a');
  const g = x.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, 'rgba(110,96,60,.35)'); g.addColorStop(1, 'rgba(110,96,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 70);
  const r = mulberry(9); for (let i = 0; i < 5; i++) { const x0 = r() * w, ww = 60 + r() * 160; const g2 = x.createLinearGradient(0, h, 0, h - 60 - r() * 40); g2.addColorStop(0, 'rgba(70,64,44,.35)'); g2.addColorStop(1, 'rgba(70,64,44,0)'); x.fillStyle = g2; x.fillRect(x0, h - 110, ww, 110); }
});
const floorTex = () => cv(1024, 1024, (x, w, h) => {
  const r = mulberry(5); const pw = 1024 / 8;
  for (let i = 0; i < 8; i++) { let y = -r() * 400; while (y < h) { const L = 300 + r() * 500; const v = 80 + r() * 24; x.fillStyle = `rgb(${v + 22},${v + 4},${v - 22})`; x.fillRect(i * pw, y, pw, L); x.fillStyle = 'rgba(20,14,8,.7)'; x.fillRect(i * pw, y, pw, 3); y += L; } x.fillStyle = 'rgba(20,14,8,.8)'; x.fillRect(i * pw, 0, 3, h); }
  for (let k = 0; k < 3000; k++) { x.fillStyle = `rgba(30,20,10,${r() * .12})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 20 + r() * 80); }
});
const doorTex = () => cv(256, 512, (x, w, h) => {
  x.fillStyle = '#cfc8b4'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(60,54,40,.45)'; x.lineWidth = 5;
  x.strokeRect(34, 30, w - 68, 200); x.strokeRect(34, 270, w - 68, 210);
  mottle(x, w, h, 11, 60, .07, () => '#857c64');
  x.fillStyle = 'rgba(60,50,30,.25)'; x.fillRect(150, 230, 60, 50);   // marcas de mão perto da maçaneta
});
const woodTex = () => cv(256, 512, (x, w, h) => {
  x.fillStyle = '#5b4733'; x.fillRect(0, 0, w, h);
  const r = mulberry(21); for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(30,20,12,${r() * .3})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const xx = r() * w; x.moveTo(xx, 0); x.bezierCurveTo(xx + 10 * r(), h * .3, xx - 10 * r(), h * .6, xx + 6 * r(), h); x.stroke(); }
  x.strokeStyle = 'rgba(20,12,6,.6)'; x.lineWidth = 4; x.strokeRect(20, 20, w - 40, h - 40);
});

export const U = {};
export function buildRoom(scene) {
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...o });
  const wt = wallTex(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
  const wall = M({ map: wt, side: THREE.DoubleSide });
  const add = (geo, mat, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); scene.add(m); return m; };
  const W = X1 - X0, D = Z1 - Z0;
  // Paredes (a norte tem o vão da porta)
  const dl = DOOR.x - DOOR.w / 2 - X0, dr = X1 - (DOOR.x + DOOR.w / 2);
  add(new THREE.PlaneGeometry(dl, HC), wall, X0 + dl / 2, HC / 2, Z0);
  add(new THREE.PlaneGeometry(dr, HC), wall, X1 - dr / 2, HC / 2, Z0);
  add(new THREE.PlaneGeometry(DOOR.w, HC - DOOR.h), wall, DOOR.x, DOOR.h + (HC - DOOR.h) / 2, Z0);
  add(new THREE.PlaneGeometry(W, HC), wall, (X0 + X1) / 2, HC / 2, Z1, Math.PI);
  add(new THREE.PlaneGeometry(D, HC), wall, X0, HC / 2, (Z0 + Z1) / 2, Math.PI / 2);
  // Parede leste com janela
  const wz0 = -.55, wz1 = .55, wy0 = .95, wy1 = 2.0;
  add(new THREE.PlaneGeometry(wz0 - Z0, HC), wall, X1, HC / 2, (Z0 + wz0) / 2, -Math.PI / 2);
  add(new THREE.PlaneGeometry(Z1 - wz1, HC), wall, X1, HC / 2, (wz1 + Z1) / 2, -Math.PI / 2);
  add(new THREE.PlaneGeometry(wz1 - wz0, wy0), wall, X1, wy0 / 2, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(wz1 - wz0, HC - wy1), wall, X1, (wy1 + HC) / 2, 0, -Math.PI / 2);
  // Persiana iluminada pelo luar
  const blinds = cv(128, 256, (x, w, h) => { for (let y = 0; y < h; y += 16) { x.fillStyle = '#9fb6d6'; x.fillRect(0, y, w, 11); x.fillStyle = '#0b0f18'; x.fillRect(0, y + 11, w, 5); } x.fillStyle = '#0b0f18'; x.fillRect(60, 0, 6, h); });
  add(new THREE.PlaneGeometry(wz1 - wz0, wy1 - wy0), new THREE.MeshBasicMaterial({ map: blinds, color: new THREE.Color(.42, .48, .6) }), X1 + .01, (wy0 + wy1) / 2, 0, -Math.PI / 2);
  // Chão e teto
  const ft = floorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(2, 2);
  add(new THREE.PlaneGeometry(W, D), M({ map: ft, roughness: .75 }), (X0 + X1) / 2, 0, (Z0 + Z1) / 2, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(W, D), M({ color: '#bdb7a4' }), (X0 + X1) / 2, HC, (Z0 + Z1) / 2, 0, Math.PI / 2);
  // Rodapé
  const base = M({ color: '#3f4a40' });
  add(new THREE.BoxGeometry(W, .1, .02), base, (X0 + X1) / 2, .05, Z1 - .01);
  add(new THREE.BoxGeometry(.02, .1, D), base, X0 + .01, .05, (Z0 + Z1) / 2);
  add(new THREE.BoxGeometry(.02, .1, D), base, X1 - .01, .05, (Z0 + Z1) / 2);

  // —— Porta (norte) ——
  const frame = M({ color: '#b9b29e' });
  add(new THREE.BoxGeometry(.07, DOOR.h + .07, .12), frame, DOOR.x - DOOR.w / 2 - .035, (DOOR.h + .07) / 2, Z0);
  add(new THREE.BoxGeometry(.07, DOOR.h + .07, .12), frame, DOOR.x + DOOR.w / 2 + .035, (DOOR.h + .07) / 2, Z0);
  add(new THREE.BoxGeometry(DOOR.w + .14, .07, .12), frame, DOOR.x, DOOR.h + .035, Z0);
  const door = add(new THREE.BoxGeometry(DOOR.w, DOOR.h - .02, .04), M({ map: doorTex() }), DOOR.x, DOOR.h / 2 + .01, Z0 - .02);
  const brass = M({ color: '#8a7448', metalness: .7, roughness: .4 });
  add(new THREE.SphereGeometry(.03, 12, 8), brass, DOOR.x + DOOR.w / 2 - .08, 1.0, Z0 + .03);
  // olho mágico
  add(new THREE.CylinderGeometry(.012, .012, .02, 12), brass, DOOR.x, 1.58, Z0 + .01, 0, Math.PI / 2);
  add(new THREE.CircleGeometry(.006, 10), new THREE.MeshBasicMaterial({ color: '#05060a' }), DOOR.x, 1.58, Z0 + .021);
  // Fresta de luz do corredor sob a porta, com a sombra dos pés
  const gapC = document.createElement('canvas'); gapC.width = 256; gapC.height = 8;
  const gapT = new THREE.CanvasTexture(gapC); gapT.colorSpace = THREE.SRGBColorSpace;
  const gapM = new THREE.MeshBasicMaterial({ map: gapT, transparent: true, toneMapped: false });
  add(new THREE.PlaneGeometry(DOOR.w, .012), gapM, DOOR.x, .008, Z0 + .002);
  const spill = add(new THREE.PlaneGeometry(DOOR.w + .3, .5), new THREE.MeshBasicMaterial({ map: gapT, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false }), DOOR.x, .003, Z0 + .25, 0, -Math.PI / 2);
  const hall = new THREE.PointLight('#ffcf8a', 0, 2.2, 1.6); hall.position.set(DOOR.x, .04, Z0 + .12); scene.add(hall);

  // —— Guarda-roupa (oeste), frente voltada para +x ——
  const wood = M({ map: woodTex(), roughness: .7 });
  const wx = WARD.x - WARD.d / 2;
  const blk = new THREE.MeshBasicMaterial({ color: '#020203' });
  add(new THREE.BoxGeometry(WARD.d, WARD.h, WARD.w), [blk, wood, wood, wood, wood, wood], wx, WARD.h / 2, WARD.z);
  add(new THREE.BoxGeometry(.04, WARD.h, .04), wood, WARD.x + .015, WARD.h / 2, WARD.z - WARD.w / 2 + .02);
  add(new THREE.BoxGeometry(.04, .05, WARD.w), wood, WARD.x + .015, WARD.h - .025, WARD.z);
  // interior escuro (aparece quando a porta abre)
  const inner = add(new THREE.BoxGeometry(.02, WARD.h - .1, WARD.w / 2 - .04), new THREE.MeshBasicMaterial({ color: '#020203' }), WARD.x - .34, WARD.h / 2, WARD.z - WARD.w / 4);
  inner.visible = true;
  // porta norte do armário (dobradiça na ponta norte), abre para fora (+x)
  const hinge = new THREE.Group(); hinge.position.set(WARD.x + .02, 0, WARD.z - WARD.w / 2 + .01); scene.add(hinge);
  const wDoor = new THREE.Mesh(new THREE.BoxGeometry(.03, WARD.h - .06, WARD.w / 2 - .02), wood); wDoor.position.set(0, WARD.h / 2, (WARD.w / 2 - .02) / 2); hinge.add(wDoor);
  // porta sul (fixa)
  add(new THREE.BoxGeometry(.03, WARD.h - .06, WARD.w / 2 - .02), wood, WARD.x + .02, WARD.h / 2, WARD.z + WARD.w / 4);
  // puxadores tipo alavanca
  const lever = new THREE.Group(); lever.position.set(.03, 1.06, WARD.w / 2 - .09); wDoor.add(lever);
  const lv = new THREE.Mesh(new THREE.BoxGeometry(.03, .022, .12), brass); lv.position.set(.02, 0, -.045); lever.add(lv);
  lever.add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .03, 12).rotateZ(Math.PI / 2), brass));
  const l2 = new THREE.Group(); l2.position.set(WARD.x + .05, 1.06, WARD.z + .09); scene.add(l2);
  const lv2 = new THREE.Mesh(new THREE.BoxGeometry(.03, .022, .12), brass); lv2.position.set(.02, 0, .045); l2.add(lv2);
  // A mão: silhueta orgânica pálida, saindo do escuro na fresta
  const hc = document.createElement('canvas'); hc.width = 256; hc.height = 512; const hx = hc.getContext('2d');
  const handT = new THREE.CanvasTexture(hc); handT.colorSpace = THREE.SRGBColorSpace;
  drawHand(hx);
  const hand = new THREE.Mesh(new THREE.PlaneGeometry(.15, .3), new THREE.MeshBasicMaterial({ map: handT, transparent: true, color: new THREE.Color(.24, .25, .25), depthWrite: false }));
  hand.position.set(WARD.x + .006, 1.3, WARD.z - .06); hand.rotation.y = Math.PI / 2; hand.isPoints = true; hand.visible = false; scene.add(hand);

  // —— Cama (onde Lucas está sentado) ——
  add(new THREE.BoxGeometry(1.0, .42, 2.0), M({ color: '#3c4552', roughness: 1 }), 1.15, .21, 1.15);
  add(new THREE.BoxGeometry(1.02, .1, 2.02), M({ color: '#55606e', roughness: 1 }), 1.15, .47, 1.15);
  // —— Criado-mudo + rádio-relógio ——
  add(new THREE.BoxGeometry(.42, .55, .4), wood, 1.45, .275, .05);
  add(new THREE.BoxGeometry(.24, .09, .12), M({ color: '#151515', roughness: .5 }), 1.42, .6, .05, -.64);
  const clkC = document.createElement('canvas'); clkC.width = 128; clkC.height = 48;
  const clkT = new THREE.CanvasTexture(clkC); clkT.colorSpace = THREE.SRGBColorSpace;
  const clkM = new THREE.MeshBasicMaterial({ map: clkT, toneMapped: false, color: new THREE.Color(5, 5, 5) });
  add(new THREE.PlaneGeometry(.18, .065), clkM, 1.42 - .062 * .6, .6, .05 + .062 * .8, -.64);
  const red = new THREE.PointLight('#ff2a14', .05, .8, 2); red.position.set(1.3, .65, .02); scene.add(red);
  // —— Escrivaninha + cadeira (sul) ——
  add(new THREE.BoxGeometry(1.2, .05, .6), wood, -.2, .75, 1.88);
  for (const [a, b] of [[-.75, 1.62], [.35, 1.62], [-.75, 2.14], [.35, 2.14]]) add(new THREE.BoxGeometry(.05, .75, .05), wood, a, .375, b);
  add(new THREE.BoxGeometry(.42, .05, .42), M({ color: '#2b2b2e' }), -.2, .46, 1.35);
  add(new THREE.BoxGeometry(.42, .5, .04), M({ color: '#2b2b2e' }), -.2, .72, 1.15);
  add(new THREE.BoxGeometry(.32, .26, .24), M({ color: '#d6d0bd', roughness: .6 }), -.45, .91, 1.92);   // monitor velho, desligado
  add(new THREE.PlaneGeometry(.26, .2), M({ color: '#0d1110', roughness: .2 }), -.45, .92, 1.79, Math.PI);
  // calendário na parede sul
  const cal = cv(128, 180, (x, w, h) => { x.fillStyle = '#e6e0cc'; x.fillRect(0, 0, w, h); x.fillStyle = '#38404a'; x.fillRect(0, 0, w, 70); x.fillStyle = '#7b7564'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) x.fillRect(8 + c * 16, 82 + r * 18, 10, 8); });
  add(new THREE.PlaneGeometry(.3, .42), M({ map: cal }), .6, 1.55, Z1 - .01, Math.PI);

  // —— Luzes: luar frio, nada de sombras (a luz é chapada) ——
  scene.add(new THREE.HemisphereLight('#6a7894', '#2a2620', 1.1));
  const moon = new THREE.DirectionalLight('#a9bde4', 1.5); moon.position.set(3, 1.6, -.4); scene.add(moon);
  const fill = new THREE.PointLight('#8ea2c8', 1.1, 5, 1.4); fill.position.set(1.2, 1.6, 0); scene.add(fill);
  const phoneL = new THREE.PointLight('#cfe0ff', 0, 2.5, 1.5); scene.add(phoneL);

  Object.assign(U, { gapC, gapT, gapM, spill, hall, hinge, lever, hand, hx, handT, clkC, clkT, red, phoneL, inner });
}

function drawHand(x) {
  // Mão longa demais: dedos finos, quatro curvados sobre a borda, pulso que some no escuro
  x.clearRect(0, 0, 256, 512);
  const g = x.createLinearGradient(0, 512, 0, 120); g.addColorStop(0, 'rgba(210,214,206,0)'); g.addColorStop(.35, 'rgba(210,214,206,.85)'); g.addColorStop(1, 'rgba(232,234,226,1)');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(96, 512); x.bezierCurveTo(92, 400, 84, 300, 90, 230); x.bezierCurveTo(70, 210, 64, 180, 82, 168);
  x.lineTo(150, 170); x.bezierCurveTo(176, 200, 172, 300, 164, 400); x.lineTo(160, 512); x.closePath(); x.fill();
  const fingers = [[86, 168, 60, 18], [106, 166, 78, 16], [126, 168, 70, 16], [146, 172, 56, 14]];
  for (const [fx, fy, L, wd] of fingers) {
    x.beginPath(); x.lineCap = 'round'; x.lineWidth = wd; x.strokeStyle = 'rgba(234,236,228,1)';
    x.moveTo(fx, fy); x.bezierCurveTo(fx + 2, fy - L * .7, fx + 22, fy - L, fx + 36, fy - L * .82); x.lineTo(fx + 40, fy - L * .55); x.stroke();
    x.fillStyle = 'rgba(120,124,118,.8)'; x.beginPath(); x.ellipse(fx + 40, fy - L * .55, wd * .3, wd * .2, 0, 0, 7); x.fill();
  }
  x.beginPath(); x.lineWidth = 14; x.strokeStyle = 'rgba(228,230,222,1)'; x.moveTo(84, 250); x.bezierCurveTo(56, 230, 46, 200, 52, 176); x.stroke();
  x.fillStyle = 'rgba(90,96,92,.35)'; for (let k = 0; k < 6; k++) { x.fillRect(100 + k * 9, 260 + k * 22, 3, 60); }
}

// Chamada a cada quadro
export function updateRoom(t, s) {
  // fresta: s.gap 0..1 brilho, s.feet 0..1 (sombra de dois pés)
  const x = U.gapC.getContext('2d'); x.clearRect(0, 0, 256, 8);
  const b = s.gap;
  x.fillStyle = `rgba(255,208,140,${b})`; x.fillRect(0, 0, 256, 8);
  if (s.feet > 0) { x.fillStyle = `rgba(0,0,0,${s.feet})`; x.fillRect(70 + s.shift, 0, 46, 8); x.fillRect(140 + s.shift, 0, 46, 8); }
  U.gapT.needsUpdate = true; U.spill.material.opacity = .14 * b;
  U.hall.intensity = .45 * b * (1 - .5 * s.feet);
  U.hinge.rotation.y = -s.closet * 1.15;
  U.lever.rotation.x = s.lever;
  U.hand.visible = s.hand > 0; U.hand.material.opacity = s.hand;
  // rádio-relógio
  const c = U.clkC.getContext('2d'); c.fillStyle = '#060000'; c.fillRect(0, 0, 128, 48);
  c.fillStyle = '#ff2a14'; c.font = "bold 40px 'IBM Plex Mono'"; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(s.clock, 64, 26); U.clkT.needsUpdate = true;
  U.phoneL.intensity = s.phoneLight;
}
