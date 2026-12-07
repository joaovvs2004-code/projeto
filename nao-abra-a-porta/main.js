// A Casa que Respira — Ep. 1: Não Abra a Porta
// three.js (720×540, 4:3) → GTAO + profundidade de campo (autofoco caçando) + bloom → shader VHS → 1920×1080 com barras
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, seg, ss, lerp, hash, vnoise, env, eio } from '/core/lib.js';
import { DUR, T, LINES, POS0, YAW, PITCH, LEAN, FOV, FOCUS, APER, FEAR, clock, DATE } from './story.js';
import { buildRoom, updateRoom, U } from './world.js';
import { VHS } from './vhs.js';
import { drawOSD } from './osd.js';

const Q = new URLSearchParams(location.search);
const NOSUB = Q.has('nosub');
await document.fonts.load("600 30px 'IBM Plex Mono'");

const W = 1920, H = 1080, SW = 720, SH = 540;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0, 0, 0);
const camera = new THREE.PerspectiveCamera(40, 4 / 3, .02, 40); camera.rotation.order = 'YXZ'; scene.add(camera);
const post = makePost(renderer, scene, camera, SW, SH, { ssaa: 1, ao: true, aoRadius: .4, aoThickness: 1, aoScale: 1.4, aoAmt: .7 });
post.bloom.strength = .55; post.bloom.radius = .5; post.bloom.threshold = 1.05;
post.vig.uniforms.amt.value = 0; post.vig.uniforms.contrast.value = 0; post.vig.uniforms.sat.value = 1;
post.dof.maxCoc = 14;
const osdCv = document.createElement('canvas'); osdCv.width = SW; osdCv.height = SH;
const osdTex = new THREE.CanvasTexture(osdCv); osdTex.minFilter = osdTex.magFilter = THREE.LinearFilter; osdTex.generateMipmaps = false;
const vhs = new ShaderPass(VHS);
vhs.uniforms.tOSD.value = osdTex; vhs.uniforms.res.value = [W, H]; vhs.uniforms.src.value = [SW, SH];
post.composer.addPass(vhs);

buildRoom(scene);

// —— Celular na mão esquerda (preso à câmera) ——
const phC = document.createElement('canvas'); phC.width = 360; phC.height = 720;
const phT = new THREE.CanvasTexture(phC); phT.colorSpace = THREE.SRGBColorSpace; phT.anisotropy = 4;
const phone = new THREE.Group(); camera.add(phone);
const body = new THREE.Mesh(new THREE.BoxGeometry(.076, .155, .009), new THREE.MeshStandardMaterial({ color: '#111214', roughness: .4 })); phone.add(body);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(.069, .145), new THREE.MeshBasicMaterial({ map: phT, toneMapped: false, color: new THREE.Color(.95, .95, .95) })); screen.position.z = .0047; phone.add(screen);
// polegar
const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(.009, .045, 4, 8), new THREE.MeshStandardMaterial({ color: '#3a2e27', roughness: .8 }));
thumb.position.set(-.04, -.07, .008); thumb.rotation.z = -.9; thumb.scale.set(.8, .7, .8); phone.add(thumb);
const fingersM = new THREE.MeshStandardMaterial({ color: '#30261f', roughness: .8 });
for (let i = 0; i < 0; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.008, .02, 4, 8), fingersM); f.position.set(.042, -.01 - i * .028, .004); f.rotation.z = Math.PI / 2; phone.add(f); }

function drawPhone(t) {
  const x = phC.getContext('2d'), w = 360, h = 720;
  x.fillStyle = '#0c0e12'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#d9dde4'; x.font = "600 22px 'IBM Plex Mono'"; x.textAlign = 'left'; x.textBaseline = 'top';
  x.fillText(t < 30 ? '03:17' : '03:18', 22, 16); x.textAlign = 'right'; x.fillText('▮▮▮ 12%', w - 18, 16);
  x.textAlign = 'center';
  if (t < T.phoneDown1[1] + .2) {
    // chamada para "Mãe"
    x.fillStyle = '#2b3240'; x.beginPath(); x.arc(w / 2, 210, 70, 0, 7); x.fill();
    x.fillStyle = '#c9ced8'; x.font = "600 70px 'IBM Plex Mono'"; x.fillText('M', w / 2, 170);
    x.font = "600 44px 'IBM Plex Mono'"; x.fillStyle = '#f2f4f8'; x.fillText('Mãe', w / 2, 310);
    x.font = "600 24px 'IBM Plex Mono'"; x.fillStyle = '#9aa3b2';
    const on = t >= T.answer; const s = Math.max(0, Math.floor(t - T.answer));
    x.fillText(on ? `00:0${Math.min(9, s)}` : 'chamando' + '...'.slice(0, 1 + Math.floor(t * 2) % 3), w / 2, 372);
    x.fillStyle = '#b8322a'; x.beginPath(); x.arc(w / 2, 600, 38, 0, 7); x.fill();
  } else {
    // mensagens de número desconhecido
    x.fillStyle = '#f2f4f8'; x.font = "600 26px 'IBM Plex Mono'"; x.fillText('+55 00 00000-0000', w / 2, 70);
    x.fillStyle = '#7d8696'; x.font = "600 18px 'IBM Plex Mono'"; x.fillText('número desconhecido', w / 2, 106);
    const bubble = (y, lines) => {
      x.fillStyle = '#e9ebef'; const bh = 26 + lines.length * 40; x.beginPath(); x.roundRect(20, y, w - 40, bh, 18); x.fill();
      x.fillStyle = '#0c0e12'; x.font = "600 30px 'IBM Plex Mono'"; x.textAlign = 'left';
      lines.forEach((l, i) => x.fillText(l, 38, y + 16 + i * 40)); x.textAlign = 'center';
    };
    if (t >= T.msg1) bubble(170, ['NÃO OLHE PELO', 'OLHO MÁGICO.']);
    if (t >= T.msg2) bubble(330, ['ELA ESTÁ', 'ATRÁS DE VOCÊ.']);
  }
  phT.needsUpdate = true;
}
const phoneUp = t => Math.max(ss(seg(t, ...T.phoneUp1)) * (1 - ss(seg(t, ...T.phoneDown1))), ss(seg(t, ...T.phoneUp2)) * (1 - ss(seg(t, ...T.phoneDown2))));

// —— Câmera na mão ——
const nz = (t, f, s) => vnoise(t * f + s * 17.3) - .5;
const HUSH = t => 1 - env(t, T.hush[0] - .1, T.hush[1] + .2, .1, .3);
function camPose(t) {
  let yaw = YAW(t), pitch = PITCH(t), roll = .01;
  const fear = FEAR(t), hold = HUSH(t), br = Math.sin(t * Math.PI * 2 * (.25 + .2 * fear));
  pitch += (nz(t, 1.1, 1) * .014 + nz(t, 3.7, 2) * .005 * (1 + 2.5 * fear) + nz(t, 9.5, 3) * .003 * fear + br * .007) * hold;
  yaw += (nz(t, .9, 4) * .016 + nz(t, 3.3, 5) * .005 * (1 + 2.5 * fear)) * hold;
  roll += (nz(t, .6, 6) * .03 + nz(t, 7, 7) * .004 * fear) * hold;
  const lean = LEAN(t), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  return { x: POS0[0] + fx * lean, y: POS0[1] + br * .005 * hold - .04 * seg(t, T.sob[0], T.sob[1]) * (1 - seg(t, 44, 46)), z: POS0[2] + fz * lean, yaw, pitch, roll };
}
function feet(t) {
  // sombra dos pés sob a porta: presente enquanto "a mãe" está lá, some quando ela muda de lugar
  const on = seg(t, 2.7, 3.0) * (1 - seg(t, 26.5, 27.6));
  return { feet: .9 * on, shift: 6 * Math.sin(t * .7) + (t > 19 && t < 21 ? -8 * seg(t, 19, 20.5) : 0) };
}

// —— Legendas CEA-608 ——
const L = Object.fromEntries(LINES.map(l => [l.id, l.t]));
let DURS = {}; try { const r = await fetch('voices/dur.json'); if (r.ok) DURS = await r.json(); } catch {}
const end = (id, pad = .65) => L[id] + Math.max(1.9, (DURS[id] || 2.5) + pad);
const CAPS = [
  { t0: T.knocks[0] - .05, t1: 5.2, text: '[TRÊS BATIDAS NA PORTA]' },
  { t0: L.m1, t1: end('m1', .7), text: '[ATRÁS DA PORTA, SUSSURRANDO] Lucas... filho... abre a porta. Sou eu.' },
  { t0: T.rings1[0], t1: T.answer + .1, text: '[CHAMANDO]' },
  { t0: L.l1, t1: end('l1'), text: 'Mãe? Você está aqui em casa?', it: true },
  { t0: L.m2, t1: end('m2', .5), text: '[MÃE, AO TELEFONE] Lucas? São 3 da manhã! Estou em casa, filho. Por quê?' },
  { t0: L.m3, t1: end('m3', .8), text: '[ATRÁS DA PORTA] Não acredita nela, filho...' },
  { t0: T.hush[0], t1: T.hush[1] + .05, text: '[SILÊNCIO]' },
  { t0: T.breath, t1: T.breath + 2.4, text: '[RESPIRAÇÃO PESADA NO ARMÁRIO]' },
  { t0: T.knob[0], t1: L.m4, text: '[A MAÇANETA GIRA]' },
  { t0: L.m4, t1: end('m4', .6), text: '[DENTRO DO ARMÁRIO] Lucas... está escuro aqui. Abre para mim...' },
  { t0: T.sob[0], t1: T.rings2[0], text: '[LUCAS CHORA]' },
  { t0: T.rings2[0], t1: L.m5, text: '[O CELULAR TOCA]' },
  { t0: L.m5, t1: L.m5 + 1.75, text: '[MÃE, GRITANDO] LUCAS! NÃO ABRA O ARMÁRIO!' },
  { t0: L.m5 + 1.75, t1: end('m5', .5), text: 'EU ACABEI DE RECEBER UMA LIGAÇÃO SUA!' },
  { t0: end('m5', .5), t1: T.tear[0], text: '[A PORTA DO ARMÁRIO RANGE]' },
  { t0: L.x1, t1: end('x1', .8), text: '[SUSSURRO] Finalmente encontrei você.' },
];
CAPS.sort((a, b) => a.t0 - b.t0);
for (let k = 0; k < CAPS.length - 1; k++) CAPS[k].t1 = Math.min(CAPS[k].t1, CAPS[k + 1].t0);
const wrap = s => { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length > 32 && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; };
CAPS.forEach(c => c.rows = wrap(c.text));
function drawCaps(x, t) {
  const c = CAPS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const fs = 42, cw = fs * .6, rh = 54, cx = 960; x.font = `600 ${fs}px 'IBM Plex Mono'`; x.textBaseline = 'middle';
  const n = c.rows.length, yb = 1080 - 222;
  c.rows.forEach((r, i) => {
    const y = yb - (n - 1 - i) * rh, w = (r.length + 2) * cw, x0 = Math.round(cx - w / 2);
    x.fillStyle = '#000'; x.fillRect(x0, y - rh / 2, w, rh); x.fillStyle = '#f2f2f2'; x.save();
    if (c.it) { x.translate(x0 + cw, y); x.transform(1, 0, -.2, 1, 0, 0); x.fillText(r, 0, 2); } else x.fillText(r, x0 + cw, y + 2);
    x.restore();
  });
}

const ov = document.getElementById('ov'), ox = ov.getContext('2d');
function render(t) {
  const tv = Math.min(t, T.recOff + .02);
  const cp = camPose(tv);
  camera.position.set(cp.x, cp.y, cp.z); camera.rotation.set(cp.pitch, cp.yaw, cp.roll);
  const hf = FOV(tv) * Math.PI / 180; camera.fov = 2 * Math.atan(Math.tan(hf / 2) / (4 / 3)) * 180 / Math.PI; camera.updateProjectionMatrix();
  // celular
  const pu = phoneUp(tv);
  phone.visible = pu > .01;
  phone.position.set(-.012, lerp(-.3, -.006, eio(pu)), -.3); phone.rotation.set(lerp(-.6, 0, pu), .03, .03);
  if (phone.visible) drawPhone(tv);
  U.phoneL.position.copy(camera.position);
  // quarto
  const f = feet(tv);
  const knobA = env(tv, T.knob[0], T.knob[1] + .3, .5, .4) * .9 + .25 * env(tv, 39.2, 40.4, .3, .4);
  const op = ss(seg(tv, T.closet[0], T.closet[1])) * .55 + .03 * ss(seg(tv, T.closet[0] - .6, T.closet[0]));
  updateRoom(tv, {
    gap: (.85 + .1 * Math.sin(tv * 1.3)) * (1 - .3 * seg(tv, 31.9, 32.0)), feet: f.feet, shift: f.shift,
    closet: op, lever: -knobA, hand: .85 * ss(seg(tv, T.closet[0] + 1.6, T.closet[1])),
    clock: tv < 30 ? '3:17' : '3:18', phoneLight: .5 * pu + .25 * ss(seg(tv, T.rings2[0], T.rings2[0] + .3)),
  });
  post.dof.focus = FOCUS(tv); post.dof.aper = APER(tv);
  // VHS
  const u = vhs.uniforms; u.frame.value = Math.floor(t * 30);
  const awb = ss(seg(t, T.rollIn, T.rollIn + 1.8));
  u.tint.value = [lerp(.8, .96, awb), lerp(.92, 1.0, awb), lerp(1.4, 1.05, awb) * (1 + .04 * Math.sin(t * .31))];
  u.expo.value = 1.45 + .15 * pu + .1 * Math.sin(t * .4);
  u.gain.value = .07 + .03 * FEAR(tv) + .02 * seg(FOV(tv), 54, 34);
  let track = 0, roll = 0;
  if (t < T.rollIn + .5) { const k = 1 - seg(t, T.rollIn, T.rollIn + .5); track = k; roll = k * k * .4; }
  track = Math.max(track, env(t, T.tear[0] - .1, T.tear[1], .08, .05));
  if (t > T.tear[0] - .1 && t < T.recOff + .1) roll = (hash(Math.floor(t * 30) * .7) - .5) * .25;
  u.track.value = track; u.roll.value = roll;
  u.off.value = t < T.rollIn || t > T.recOff + .1 ? 1 : 0;
  drawOSD(osdCv, {
    hide: t < T.rollIn || t > T.recOff, t, rec: t >= T.rollIn && t < T.recOff, clock: clock(t), date: DATE, bat: 1, batBlink: t > 40,
    title: t >= T.title[0] && t < T.title[1] ? ['A CASA QUE RESPIRA', 'EP.1', 'NÃO ABRA A PORTA'] : null, titleS: 5, titleN: Math.floor((t - T.title[0]) * 18),
  });
  osdTex.needsUpdate = true;
  post.composer.render();
  ox.clearRect(0, 0, W, H);
  if (t > T.recOff + .1) { ox.fillStyle = '#000'; ox.fillRect(0, 0, W, H); }
  if (!NOSUB) drawCaps(ox, t);
}

// —— Eventos para o mix ——
const EV = [];
LINES.forEach(l => EV.push({ t: l.t, type: 'line', id: l.id, who: l.who }));
T.knocks.forEach(k => EV.push({ t: k, type: 'knock' }));
EV.push({ t: T.rollIn - .25, type: 'recOn' }, { t: T.recOff, type: 'recOff' }, { t: T.tear[0] - .1, type: 'tear', d: T.tear[1] - T.tear[0] + .1 });
EV.push({ t: T.whip[0], type: 'rustle', v: 1 }, { t: T.pan[0], type: 'rustle', v: .7 }, { t: T.turn[0], type: 'rustle', v: .6 }, { t: T.phoneUp1[0], type: 'rustle', v: .4 }, { t: T.phoneUp2[0], type: 'rustle', v: .4 });
for (let r = T.rings1[0]; r < T.answer - .3; r += 1.0) EV.push({ t: r, type: 'ringback' });
EV.push({ t: T.answer, type: 'pickup' });
[T.buzz[0], T.buzz[1]].forEach(b => EV.push({ t: b, type: 'buzz' }));
EV.push({ t: T.hush[0], type: 'hush', d: T.hush[1] - T.hush[0] }, { t: T.breath, type: 'breath', d: 3.0 });
EV.push({ t: T.push[0], type: 'zoom', d: T.push[1] - T.push[0] }, { t: T.zoom[0], type: 'zoom', d: 1.0 });
for (const a of [1.2, 5.2, 9.3, 17.9, 22.2, 35.6, 35.9, 36.15, 48.95, 49.15]) EV.push({ t: a, type: 'af' });
EV.push({ t: T.knob[0], type: 'knob', d: T.knob[1] - T.knob[0] }, { t: 39.2, type: 'knob', d: 1.0 });
EV.push({ t: T.sob[0], type: 'sob', d: T.sob[1] - T.sob[0] });
for (let r = T.rings2[0]; r < T.answer2; r += .9) EV.push({ t: r, type: 'ring' });
EV.push({ t: T.closet[0], type: 'creak', d: T.closet[1] - T.closet[0] });
CAPS.forEach(c => EV.push({ t: c.t0, type: 'cap', t1: c.t1, text: c.text }));
EV.sort((a, b) => a.t - b.t);

window.TEXTS = t => {
  const out = []; const pu = phoneUp(t);
  if (pu > .95 && t >= T.msg1 && t < T.phoneDown2[0]) { out.push({ id: 'msg1', text: 'NÃO OLHE PELO OLHO MÁGICO.', x0: 700, y0: 500, x1: 1100, y1: 600 }); if (t >= T.msg2) out.push({ id: 'msg2', text: 'ELA ESTÁ ATRÁS DE VOCÊ.', x0: 700, y0: 620, x1: 1100, y1: 720 }); }
  if (t >= T.title[0] + 2.4 && t < T.title[1]) out.push({ id: 'title', text: 'A CASA QUE RESPIRA EP.1 - NÃO ABRA A PORTA', x0: 400, y0: 300, x1: 1500, y1: 520 });
  return out;
};
window.DUR = DUR; window.EV = EV; window.render = render; window.CAPS = CAPS;
render(0);
window.READY = true;
