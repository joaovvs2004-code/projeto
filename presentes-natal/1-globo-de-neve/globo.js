/* Presente 1: o globo. Aqui ficam o balanço, a neve, os toques, o cachorrinho e o final.
   Dentro do globo tudo se mede em unidades (raio 170, centro em 0, 0). */
const $ = id => document.getElementById(id);
const palco = $('palco'), tela = $('cena'), ctx = tela.getContext('2d'), dica = $('dica'), botaoDeNovo = $('denovo'), coisas = [...document.querySelectorAll('.coisa')];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vai = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));          // aproxima sem depender da velocidade do aparelho
const pulso = (t, a, b) => t > a && t < b ? Math.sin((t - a) / (b - a) * Math.PI) : 0;

const COISAS = [                                                             // o que acende: risco que o dedo pode tocar, nome e som
  { fala: 'A janela acendeu', pede: 'Toque na casinha', seg: [-98, 14, -78, 62], raio: 38, x: -87, y: 46, cor: '255,196,104', notas: [72, 76] },
  { fala: 'A chaminé acendeu', pede: 'Toque na chaminé', seg: [-23, -66, -23, -2], raio: 27, x: -23, y: -54, cor: '255,150,80', notas: [74, 79] },
  { fala: 'A árvore acendeu', pede: 'Toque na árvore', seg: [94, -44, 94, 72], raio: 40, x: 94, y: 18, cor: '255,214,140', notas: [76, 79, 84] },
  { fala: 'O poste acendeu', pede: 'Toque no poste', seg: [35, -34, 35, 74], raio: 24, x: 35, y: -18, cor: '255,214,140', notas: [77, 81] }
];
const SONO = { pede: 'Toque no cachorrinho', x: 16, y: 82 }, pedido = () => acesas > 1 && bicho.modo === 'dorme' ? SONO : COISAS[luz.findIndex(l => !l.on)];
const LINHAS = [['Feliz Natal.', 43, -95], ['Que o seu seja', 32, -61], ['tão bonito quanto', 32, -31.5], ['você deixa os dias.', 32, -2]];
const FRASE = LINHAS.map(l => l[0]).join(' ');

/* ---------- brilhos prontos, para desenhar muitos sem pesar ---------- */
const guardados = {};
const ponto = cor => guardados[cor] ||= (() => { const k = novaTela(64, 64); halo(k.c, 32, 32, 32, cor); return k; })();
const flocoDe = cor => { const k = novaTela(32, 32); k.c.fillStyle = radial(k.c, 16, 16, 0, 16, [0, `rgba(${cor},1)`], [.42, `rgba(${cor},.96)`], [.72, `rgba(${cor},.42)`], [1, `rgba(${cor},0)`]); k.c.fillRect(0, 0, 32, 32); return k; };
const FRIO = flocoDe('246,250,255'), MORNO = flocoDe('255,226,170'), MACIO = ponto('236,243,255');
const SOMBRA = (() => { const k = novaTela(128, 128); k.c.fillStyle = radial(k.c, 64, 64, 0, 64, [0, 'rgba(8,18,60,.95)'], [.55, 'rgba(8,18,60,.62)'], [1, 'rgba(8,18,60,0)']); k.c.fillRect(0, 0, 128, 128); return k; })();
const ESTRELA = (() => { const k = novaTela(96, 96), c = k.c; halo(c, 48, 48, 20, '255,255,255', .9); for (const g of [0, Math.PI / 2]) { c.save(); c.translate(48, 48); c.rotate(g); c.fillStyle = linear(c, -46, 0, 46, 0, [0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']); c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(0, -2.6, 46, 0); c.quadraticCurveTo(0, 2.6, -46, 0); c.fill(); c.restore(); } return k; })();

/* ---------- estado ---------- */
let W, H, D = Math.min(2, window.devicePixelRatio || 1), R, u, esc, cx, cy, chao, G, madeira, morna, pronto, longe, letras, pontos, pele = novaTela(8, 8), recorte = novaTela(8, 8);
let T = 0, antes = 0, fila = [], fase, ultimo, acesas, luz, primeira = true;
let X = 0, Y = 0, ang = 0, vX = 0, vY = 0, vA = 0, aX = 0, aY = 0, mex = 0, giro = 0;      // globo: posição, inclinação, agitação da água e giro
let zoom = 1, perto = 0, nitida = 0, suja = true, inicioFrase = 0;
let flocos = [], fora = [], fumaca = [], po = [], aneis = [];
const dedo = { x: 0, y: 0, ux: 0, uy: 0, on: false, faz: '', visto: -9, mx: 0, my: 0, vx: 0, vy: 0 };
const cao = Cao.novo(), bicho = {};
const em = (s, f) => fila.push({ t: T + s, f });                             // "daqui a s segundos", no relógio da cena

/* ---------- medidas e camadas ---------- */
function monta() {
  W = palco.clientWidth; H = palco.clientHeight; R = Math.min(W * .445, H * .265, 260); u = R / RAIO; esc = u * D; cx = W / 2; cy = H * .43; chao = cy + 226 * u;
  for (const k of [$('fundo'), tela, $('moldura')]) { k.width = Math.round(W * D); k.height = Math.round(H * D); }
  $('fundo').getContext('2d').drawImage(pintaFora(W, H, D, { cx, cy, u, chao }), 0, 0); $('moldura').getContext('2d').drawImage(pintaMoldura(W, H, D), 0, 0);
  G = montaGlobo(esc); madeira = pintaMadeira(290 * esc, 124 * esc, esc, false); morna = pintaMadeira(290 * esc, 124 * esc, esc, true);
  pronto = novaTela(G.S, G.S); longe = null; suja = true; preparaFrase();
  const n = calmo ? 26 : Math.round(lim(W * H / 5600, 46, 110)); fora = Array.from({ length: n }, () => ({ x: sorte(W), y: sorte(H), z: Math.random(), f: sorte(TAU), w: sorte(.5, 1.5) }));
  dica.style.top = Math.min(chao + 34 * u + 14, H - 54) + 'px'; botaoDeNovo.style.top = Math.min(chao + 40 * u + 14, H - 66) + 'px';
  coisas.forEach((b, i) => { const o = COISAS[i] || (i === 4 ? { x: 14, y: 104 } : { x: 0, y: 176 }); b.style.left = cx + o.x * u + 'px'; b.style.top = cy + o.y * u + 'px'; });
}
function preparaFrase() {                                                    // letra nítida e os pontos onde cada floco vai parar
  const k = novaTela(340 * esc * 1.1, 340 * esc * 1.1), m = novaTela(680, 680), escreve = (c, e) => { c.setTransform(e, 0, 0, e, c.canvas.width / 2, c.canvas.height / 2); c.textAlign = 'center'; for (const [t, tam, y] of LINHAS) { c.font = `700 ${tam}px Caveat`; c.fillText(t, 0, y); } };
  const c = k.c; c.fillStyle = '#fff'; c.shadowColor = 'rgba(6,14,52,.9)'; c.shadowBlur = 7 * esc; escreve(c, esc * 1.1); c.shadowColor = 'rgba(150,190,255,.75)'; c.shadowBlur = 4 * esc; escreve(c, esc * 1.1);
  c.shadowColor = 'transparent'; c.globalCompositeOperation = 'source-atop'; c.setTransform(esc * 1.1, 0, 0, esc * 1.1, k.width / 2, k.height / 2);
  const r = semente(8); for (let i = 0; i < 1500; i++) { c.fillStyle = i % 3 ? 'rgba(176,204,250,.34)' : 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(-130 + r() * 260, -128 + r() * 134, .35 + r() * .75, 0, TAU); c.fill(); }   // grãos de neve nas letras
  letras = k;
  escreve(m.c, 2); const d = m.c.getImageData(0, 0, 680, 680).data; pontos = []; const g = 2.3;
  for (let y = -132; y < 14; y += g) for (let x = -140; x < 140; x += g) { const a = x + (r() - .5) * 1.1, b = y + (r() - .5) * 1.1; if (d[(Math.round((b + 170) * 2) * 680 + Math.round((a + 170) * 2)) * 4 + 3] > 110) pontos.push([a, b]); }
}

/* ---------- começo e recomeço ---------- */
function floco(noAr) {
  const a = sorte(TAU), r = Math.sqrt(Math.random()) * 158, z = Math.random(), ch = 69 + 70 * Math.pow(z, 1.2) + sorte(-3, 3), lado = Math.sqrt(160 * 160 - ch * ch);
  return { x: noAr ? Math.cos(a) * r : sorte(-lado, lado), y: noAr ? Math.min(ch - 8, Math.sin(a) * r) : ch, vx: 0, vy: 0, z, ch, r: mix(.8, 1.75, z) * sorte(.8, 1.25), vt: sorte(14, 31), f: sorte(TAU), w: sorte(1.2, 3.4), leve: sorte(.5, 1.6), obj: Math.random() < .26, pous: noAr ? 0 : 1, al: 1, alvo: null, espera: 0, forma: 0, sempre: false };
}
function zera() {
  fila = []; fase = 'livre'; ultimo = T; acesas = 0; luz = COISAS.map(() => ({ on: false, t: 0, v: 0, p: 0 })); fumaca = []; po = []; aneis = []; longe = null; suja = true;
  X = Y = ang = vX = vY = vA = giro = perto = nitida = 0; zoom = 1; mex = .12;
  flocos = Array.from({ length: calmo ? 420 : 740 }, (_, i) => floco(i < 300)); flocos.slice(0, 46).forEach(p => p.sempre = true);
  Object.assign(cao, Cao.novo()); Object.assign(bicho, { modo: 'dorme', t: 0, x: 6, y: 114, e: .62, carinho: 0, salto: -9, alegre: -9, pata: -9, olha: null, ate: 0, vira: 4, tomba: 0, pousou: 0 });
  tela.setAttribute('aria-label', 'Globo de neve com uma casinha, uma árvore, um poste e um cachorrinho de cachecol vermelho dormindo na neve'); $('fala').textContent = '';
}
function mostra(texto) { if (texto) dica.textContent = texto; dica.classList.toggle('ver', !!texto); }

/* ---------- o dedo ---------- */
function paraGlobo(px, py) {                                                 // da tela para as medidas do globo
  const x = (px - cx) / zoom - X, y = (py - cy) / zoom - Y - 226 * u, c = Math.cos(ang), s = Math.sin(ang); return [(x * c + y * s) / u, (y * c - x * s + 226 * u) / u];
}
function paraTela(x, y) { const a = x * u, b = (y - 226) * u, c = Math.cos(ang), s = Math.sin(ang); return [cx + zoom * (a * c - b * s + X), cy + zoom * (a * s + b * c + Y + 226 * u)]; }
function noCao(x, y, folga = 0) {
  const b = bicho, d = cao.deit, w = mix(33, 62, d) * b.e + 10 + folga, h = mix(52, 26, d) * b.e + 9 + folga; return Math.abs(x - b.x - 22 * d * b.e) < w && Math.abs(y - b.y + mix(50, 20, d) * b.e) < h;
}
function lugar(e) { const r = palco.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
palco.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.target.closest('button')) return;
  const [x, y] = lugar(e); palco.setPointerCapture(e.pointerId); Object.assign(dedo, { on: true, faz: '', x, y, x0: x, y0: y, mx: 0, my: 0, visto: T }); [dedo.ux, dedo.uy] = paraGlobo(x, y); dedo.a = [dedo.ux, dedo.uy];
  aneis.push({ x, y, t: 0 }); if (primeira) { primeira = false; mostra(''); ultimo = T; }
});
palco.addEventListener('pointermove', e => {
  if (!e.isPrimary) return;
  const [x, y] = lugar(e); dedo.mx += x - dedo.x; dedo.my += y - dedo.y; dedo.x = x; dedo.y = y; [dedo.ux, dedo.uy] = paraGlobo(x, y); dedo.visto = T;
  if (!dedo.on) return;
  if (!dedo.faz && Math.hypot(x - dedo.x0, y - dedo.y0) > 10) { dedo.faz = noCao(...dedo.a) ? 'carinho' : 'globo'; dedo.x0 = x; dedo.y0 = y; if (dedo.faz === 'carinho') acorda(); }
  if (dedo.faz === 'carinho' && !noCao(dedo.ux, dedo.uy, 24)) { dedo.faz = 'globo'; dedo.x0 = x; dedo.y0 = y; }
  palco.classList.toggle('pega', dedo.faz === 'globo');
});
for (const fim of ['pointerup', 'pointercancel']) palco.addEventListener(fim, e => {
  if (!e.isPrimary || !dedo.on) return;
  if (!dedo.faz && fim === 'pointerup') toque(...dedo.a);
  dedo.on = false; dedo.faz = ''; dedo.visto = T; palco.classList.remove('pega');
});
palco.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && acordado()) bicho.pata = T + 2; });     // o mouse saiu: ele pede para ficar

function toque(x, y) {
  const desce = 24 * perto; let melhor = -1, d = 1.3;
  if (noCao(x, y)) return tocaCao();
  COISAS.forEach((o, i) => { const [a, b, c, e] = o.seg, q = lim(((x - a) * (c - a) + (y - desce - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)), n = Math.hypot(x - mix(a, c, q), y - desce - mix(b, e, q)) / o.raio; if (n < d) { d = n; melhor = i; } });
  if (melhor >= 0) return acende(melhor);
  if (Math.hypot(x, y) < RAIO) { Som.nota(91 + Math.floor(sorte(3)) * 2, 0, .10, .7); for (const p of flocos) { const a = p.x - x, b = p.y - y, n = Math.hypot(a, b); if (n < 62) { p.pous = 0; const f = (1 - n / 62) * 130; p.vx += a / (n + 1) * f; p.vy += b / (n + 1) * f - f * .4; } } return; }   // vidro
  if (y > 128) { Som.fofo(.2); sopra(...paraTela(x, y), 14, 1); }                                                     // madeira ou neve de fora
}
function sopra(px, py, n, forca, cor) {                                      // punhado de neve (ou de faíscas, se tiver cor)
  for (let i = 0; i < n; i++) { const a = cor ? sorte(TAU) : -sorte(.25, Math.PI - .25), v = sorte(24, 105) * forca; po.push({ x: px + sorte(-7, 7), y: py + sorte(-3, 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: cor ? 26 : 190, t: 0, dur: cor ? sorte(.6, 1.5) : sorte(.4, .9), r: cor ? sorte(2.4, 6) : sorte(1.4, 3.2), k: cor ? ponto(cor) : FRIO, brilha: !!cor }); }
}

/* ---------- acender ---------- */
function acende(i) {
  const o = COISAS[i], l = luz[i], p = paraTela(o.x, o.y + 24 * perto); ultimo = T; mostra('');
  if (l.on) { l.p = 1; sopra(...p, 7, .7, o.cor); Som.sino([o.notas[0] + 12], 0, .14); if (i === 1) for (let k = 0; k < 4; k++) solta(1.5); return; }
  l.on = true; l.t = 0; acesas++; $('fala').textContent = o.fala; sopra(...p, calmo ? 8 : 26, 1, o.cor); Som.sino([...o.notas, o.notas[0] + 12].slice(0, 1 + acesas), .085, .2);
  if (acordado()) { olha(o.x, o.y, 1.7); pula(.12); bicho.alegre = T + 1.8; } else cao.vD += 9;                       // dormindo, só mexe a orelha
  if (acesas === 4) { fase = 'indo'; em(.8, acorda); em(1.5, corre); }
}
function corre() { if (!acordado()) return em(.3, corre); bicho.modo = 'corre'; bicho.t = 0; ultimo = T; }
function forca(i, l) {                                                       // cada lâmpada acende do seu jeito
  const t = l.t; if (!l.on) return 0;
  if (i === 0) return suave(0, .7, t) * (1 - .10 * pulso(t, .25, .5));
  if (i === 1) return suave(0, 1.1, t);
  if (i === 2) return 1;
  return t < .07 ? .8 : t < .15 ? .12 : t < .24 ? .7 : t < .33 ? .2 : suave(.30, .8, t) * .8 + .2;
}
function compoe() {                                                          // cena com as luzes de agora: só refaz quando alguma muda
  const c = pronto.c, S = G.S; c.globalAlpha = 1; c.clearRect(0, 0, S, S); c.drawImage(G.meio, 0, 0);
  luz.forEach((l, i) => { if (l.v < .002) return; c.save(); c.globalAlpha = lim(l.v); if (i === 2 && l.t < 1.2) { const y = S / 2 + mix(140, -100, l.t / 1.1) * esc; c.beginPath(); c.rect(0, y, S, S); c.clip(); } c.drawImage(G.luz[i], 0, 0); c.restore(); });
}
const solta = (e = 1) => fumaca.push({ x: -23 + sorte(-1.5, 1.5), y: -56, vx: sorte(-2, 3), vy: -sorte(9, 14) * e, r: sorte(2.6, 4) * e, t: 0, dur: sorte(3.6, 5.2) });

/* ---------- balanço do globo ---------- */
function balanca(dt) {
  const pega = dedo.on && dedo.faz === 'globo', dx = dedo.x - dedo.x0, dy = dedo.y - dedo.y0, convite = primeira && T > 1.6 && !calmo ? Math.sin((T - 1.6) * 2.1) * 4 : 0;
  const lim1 = Math.min(38, W * .5 - R + 14), tx = pega ? lim1 * Math.tanh(dx / 110) : convite, ty = pega ? -10 - 30 * Math.tanh(Math.max(0, -dy) / 130) : 0, ta = pega ? .16 * Math.tanh(dx / 150) : convite * .0022;
  aX = aY = 0;
  for (let i = 0; i < 2; i++) {
    const h = dt / 2, ax = (tx - X) * 210 - vX * 12, ay = (ty - Y) * 210 - vY * 15; vX += ax * h; vY += ay * h; X += vX * h; Y += vY * h; aX += ax / 2; aY += ay / 2;
    if (Y > 0) { if (vY > 60) { Som.fofo(.35); for (const s of [-1, 1]) sopra(cx + X + s * 118 * u, chao, 7, .8); } Y = 0; vY *= -.18; }                       // encosta de volta na neve
    vA += ((ta - ang) * 150 - vA * 9) * h; ang += vA * h;
  }
  const vx = dedo.mx / dt, vy = dedo.my / dt; dedo.mx = dedo.my = 0; dedo.vx = vai(dedo.vx, vx, 18, dt); dedo.vy = vai(dedo.vy, vy, 18, dt);
  if (pega) {
    mex = Math.min(1.35, mex + (Math.abs(aX) + Math.abs(aY)) * dt * 4.2e-4 + Math.hypot(vx, vy) * dt * 1.7e-3);
    giro = lim(giro + ((dedo.x - cx) * vy - (dedo.y - cy) * vx) / (R * R) * dt * 1.5, -3.2, 3.2);                                                             // dedo em círculo faz a neve rodar
    ultimo = T;
  }
}

/* ---------- neve do globo ---------- */
const ONDAS = [[.021, .034, .7], [-.043, .027, -1.1], [.062, -.055, 1.6], [.10, .07, -2.2]].map(([a, b, w]) => { const n = Math.hypot(a, b); return [a, b, w, b / n, -a / n]; });
function neva(dt) {
  mex *= Math.exp(-dt * .60); giro *= Math.exp(-dt * .40);
  const caiX = -Math.sin(ang), caiY = Math.cos(ang), agito = 5 + mex * 105, mexendo = dedo.on && dedo.faz === 'globo'; let juntos = 0, total = 0;
  for (const p of flocos) {
    p.f += p.w * dt;
    if (p.alvo) {
      total++; if (mex > .34 && p.forma > 0) { p.forma = 0; p.espera = sorte(.3, 1.9); }                                                                      // sacudiu: as letras se soltam e depois voltam
      if (p.espera > 0) { if (mex < .30) p.espera -= dt; }
      else {
        const a = p.alvo[0] - p.x, b = p.alvo[1] - p.y, n = Math.hypot(a, b) + 1e-6, v = Math.min(n * 3.6, 84 * p.forma), l = Math.min(1, n / 70) * .75 * Math.sin(p.f * .35 + p.z * 6); p.pous = 0; p.forma = Math.min(1, p.forma + dt / 1.9); p.al = Math.min(1, p.al + dt);
        p.vx = vai(p.vx, (a - b * l) / n * v, 6, dt); p.vy = vai(p.vy, (b + a * l) / n * v, 6, dt); p.x += p.vx * dt; p.y += p.vy * dt; if (n < 2.6) juntos++; continue;
      }
    }
    const dx = p.x - dedo.ux, dy = p.y - dedo.uy, junto = mexendo ? lim(1 - Math.hypot(dx, dy) / 58) : 0;
    if (p.pous) {
      p.pous += dt; if (p.sempre && p.pous > 2.5) { p.al -= dt * .8; if (p.al <= 0) { const n = floco(true); Object.assign(p, { x: n.x * .8, y: -sorte(120, 160), z: n.z, ch: n.ch, r: n.r, pous: 0, vx: 0, vy: 10 }); } }
      if (Math.random() < (Math.max(0, mex - .05) * 8 + junto * 9) * p.leve * dt) { p.pous = 0; const q = Math.min(1, mex + junto); p.vy = -sorte(30, 190) * q; p.vx = sorte(-90, 90) * q - aX * .012; } else continue;
    }
    p.al = Math.min(1, p.al + dt * 1.4);
    let ux = 0, uy = 0, i = 0; for (const [a, b, w, c, s] of ONDAS) { const q = Math.cos(p.x * a + p.y * b + T * w + p.leve * 6 * i++); ux += c * q; uy += s * q; }
    const r = Math.hypot(p.x, p.y), roda = giro * (1 - Math.pow(Math.min(1, r / 168), 5)), vt = p.vt * (1 + .22 * Math.sin(p.f)), y0 = p.y;
    ux = ux * agito - p.y * roda + caiX * vt + Math.cos(p.f) * 6 + dedo.vx * junto * .5; uy = uy * agito + p.x * roda + caiY * vt + dedo.vy * junto * .5;
    p.vx += (ux - p.vx) * Math.min(1, 4.6 * dt) - aX * dt * .20; p.vy += (uy - p.vy) * Math.min(1, 4.6 * dt) - aY * dt * .20;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const n = Math.hypot(p.x, p.y); if (n > 165) { const a = p.x / n, b = p.y / n, f = Math.max(0, p.vx * a + p.vy * b); p.x = a * 165; p.y = b * 165; p.vx -= f * a * 1.2; p.vy -= f * b * 1.2; }     // parede de vidro
    if (p.obj && mex < .55) { const t = G.topo[Math.round(p.x) + 170]; if (t < 60 && y0 <= t + 1 && p.y >= t) { p.y = t; p.pous = 1; continue; } }                                                       // telhado, galhos, lanterna
    if (p.y >= p.ch) { p.y = p.ch; if (mex < .55 || Math.random() < .3) p.pous = 1; else p.vy = -Math.abs(p.vy) * .3; }
  }
  if (inicioFrase) nitida = vai(nitida, juntos > total * .94 ? 1 : 0, juntos > total * .94 ? 1.5 : 7, dt);
}
function formaFrase() {                                                      // a neve do chão sobe devagar, linha por linha, da esquerda para a direita
  fase = 'frase'; inicioFrase = T; const livres = flocos.filter(p => !p.sempre), alvos = pontos.map(a => ({ a, k: Math.random() })).sort((a, b) => a.k - b.k);
  while (livres.length < alvos.length) { const p = floco(false); p.al = 0; flocos.push(p); livres.push(p); }
  alvos.forEach(({ a }, i) => { const l = LINHAS.findIndex(q => a[1] < q[2] + 8), p = livres[i]; p.alvo = a; p.forma = 0; p.espera = .2 + l * 1.05 + (a[0] + 110) / 220 * .9 + sorte(.7); if (calmo) Object.assign(p, { x: a[0], y: a[1], al: 0, espera: 0 }); });
  Som.sino([60, 64, 67, 72, 76, 79, 84, 88], .55, .13);
}

/* ---------- cachorrinho ---------- */
const acordado = () => bicho.modo !== 'dorme' && bicho.modo !== 'acorda';
const olha = (x, y, s) => { bicho.olha = [x, y]; bicho.ate = T + s; };
const pula = (s = 0) => { bicho.salto = T + s; bicho.pousou = 0; };
function acorda() { if (bicho.modo === 'dorme') { bicho.modo = 'acorda'; bicho.t = 0; ultimo = T; Som.sino([79, 84], .12, .12); tela.setAttribute('aria-label', 'O cachorrinho acordou e abana o rabo dentro do globo de neve'); } }
function tocaCao() {
  if (bicho.modo === 'dorme') return acorda();
  if (bicho.modo === 'acorda' || bicho.modo === 'corre') return;
  pula(); bicho.alegre = T + 2.4; bicho.carinho = 1; ultimo = T; Som.guizo(.07); Som.nota(84 + Math.floor(sorte(3)) * 2, .05, .12, 1); if (bicho.modo === 'frente') bicho.pata = T + 1.6;
}
function cachorro(dt) {
  const b = bicho, s = cao; b.t += dt; s.empurra = 0; let treme = 0, sobe = 0, amassa = 0, pulo = 0;
  if (dedo.on && dedo.faz === 'carinho' && Math.hypot(dedo.vx, dedo.vy) > 12) { b.carinho = Math.min(1, b.carinho + dt * 3); ultimo = T; if (Math.random() < dt * 5) Som.guizo(.03); } else b.carinho = Math.max(0, b.carinho - dt * .55);

  if (b.modo === 'dorme') {
    s.sono = 1; s.deit = 1; const d = Math.hypot(dedo.ux - b.x, dedo.uy - b.y + 12); if (T - dedo.visto < .3 && d < 60 && Math.random() < dt * 2.2) s.vE -= 8;                   // sente a mão chegando
    if (mex > .25) s.empurra = Math.sin(T * 21) * mex * .16; s.neve = Math.min(1, s.neve + dt * .01);
  } else if (b.modo === 'acorda') {
    const t = b.t; if (t < .3) s.empurra = Math.sin(t * 44) * .3;
    s.sono = lim(1 - suave(.22, .5, t) + .9 * pulso(t, .56, .72)); s.deit = 1 - suave(.86, 1.26, t); pulo = 13 * pulso(t, .84, 1.28); amassa = .55 * pulso(t, .66, .88) + .8 * pulso(t, 1.24, 1.5); sobe = .8 * pulso(t, .95, 1.4); treme = t > 1.62 && t < 2.55 ? 1 : 0;
    if (t > .88 && t - dt <= .88) sopra(...paraTela(b.x + 10, b.y), 10, .7); if (t > 1.27 && t - dt <= 1.27) Som.fofo(.25);
    if (treme) { s.neve = Math.max(0, s.neve - dt * 1.5); if (Math.random() < dt * 60) sopra(...paraTela(b.x + sorte(-16, 16), b.y - sorte(26, 62)), 2, 1.1); if (Math.random() < dt * 9) Som.guizo(.06); }
    if (t > 2.7) { b.modo = 'senta'; b.t = 0; s.neve = 0; b.alegre = T + 3; pula(.1); ultimo = Math.max(ultimo, T - 4); }
  } else if (b.modo === 'corre') {                                           // vem correndo, dá uma volta e chega ao vidro
    const q = lim(b.t / 2.5), x0 = b.x; b.x = mix(6, 0, q) + 46 * Math.sin(q * TAU) * (1 - q * .3); b.y = 114 + 22 * Math.pow(q, 1.3); b.e = .62 + .60 * Math.pow(q, 1.5);
    s.corre = 1; s.passada += dt * 15; const w = Math.abs(Math.sin(s.passada / 2)); pulo = 11 * w; amassa = .4 * (1 - w); sobe = .55 * w; s.gira = vai(s.gira, lim((b.x - x0) / dt / 150, -.62, .62), 9, dt); b.alegre = T + 1;
    if (w < .16 && !b.pousou) { b.pousou = 1; Som.fofo(.22); sopra(...paraTela(b.x, b.y), 5, .6 + q * .4); } else if (w > .5) b.pousou = 0;
    if (q >= 1) { b.modo = 'frente'; b.t = 0; s.corre = 0; b.chegou = T; b.alegre = T + 5; sopra(...paraTela(0, b.y), 16, 1); tela.setAttribute('aria-label', 'O cachorrinho está sentado na frente do vidro, olhando para você'); em(.7, () => b.pata = T + 2.2); em(1.7, formaFrase); }
  }
  if (b.modo === 'frente') amassa += .8 * pulso(b.t, 0, .3);
  // pulinho de alegria
  const q = (T - b.salto) / .44; if (q > -.25 && q < 1.4 && b.modo !== 'corre') { pulo += 12 * pulso(q, 0, 1); amassa += .5 * pulso(q, -.25, .06) + .7 * pulso(q, .95, 1.4); sobe += .8 * pulso(q, .15, 1.1); if (q > 1 && !b.pousou) { b.pousou = 1; Som.fofo(.2); sopra(...paraTela(b.x, b.y), 4, .5); } }

  if (acordado() && b.modo !== 'corre') {
    // para onde ele olha: dedo, luz, frase subindo ou a pessoa
    const px = b.x, py = b.y - 72 * b.e; let g = 0, i = 0, ox = 0, oy = 0, tomba = 0; const segue = dedo.on || T - dedo.visto < 1.6, subindo = fase === 'frase' && nitida < .4;
    const alvo = segue ? [dedo.ux, dedo.uy] : subindo ? [Math.sin(T * .9) * 60, -95] : T < b.ate ? b.olha : null;
    if (alvo) { const a = (alvo[0] - px) / 95, c = (alvo[1] - py) / 95, n = Math.max(1, Math.hypot(a, c)); g = a / n * .60; i = c / n * .62; ox = a / n; oy = c / n; }
    else { b.vira -= dt; if (b.vira < 0) { b.vira = sorte(2.6, 5); b.tomba = Math.random() < .45 ? sorte(.35, .75) * (Math.random() < .5 ? -1 : 1) : 0; const k = luz.findIndex(l => !l.on); if (fase === 'livre' && k >= 0 && Math.random() < .6) olha(COISAS[k].x, COISAS[k].y, 1.5); } tomba = b.tomba; }
    if (b.carinho > .3) { tomba = lim((dedo.ux - px) / 40, -1, 1) * .5; g *= .5; i *= .4; }
    s.gira = vai(s.gira, g, 8, dt); s.inclina = vai(s.inclina, i, 8, dt); s.olhoX = vai(s.olhoX, ox, 14, dt); s.olhoY = vai(s.olhoY, oy, 14, dt); s.tomba = vai(s.tomba, tomba, 5, dt);
    const alegre = Math.max(b.carinho, T < b.alegre ? .8 : 0, nitida); s.abana = vai(s.abana, Math.max(.22, alegre), 5, dt); s.feliz = vai(s.feliz, b.carinho > .35 ? 1 : .3 + .35 * alegre, 7, dt); s.boca = vai(s.boca, .18 + .62 * alegre, 7, dt);
    if (b.modo === 'frente' && fase === 'fim' && T - Math.max(dedo.visto, b.pata) > 7) { b.pata = T + 2.6; b.tomba = .6; b.vira = 2.6; }                                          // não quer que a pessoa vá embora
    const antesP = s.pataD; s.pataD = vai(s.pataD, T < b.pata ? 1 : 0, 9, dt); if (antesP < .85 && s.pataD >= .85) { const [x, y] = paraTela(b.x + 16 * b.e, b.y - 37 * b.e); aneis.push({ x, y, t: 0 }); Som.nota(76, 0, .16, .16); Som.nota(76, .16, .13, .16); }
  } else if (b.modo === 'corre') { s.abana = vai(s.abana, 1, 6, dt); s.feliz = vai(s.feliz, .6, 6, dt); s.boca = vai(s.boca, .85, 6, dt); s.olhoX = vai(s.olhoX, 0, 8, dt); s.olhoY = vai(s.olhoY, 0, 8, dt); s.inclina = vai(s.inclina, 0, 8, dt); }
  else if (b.modo === 'acorda') { s.abana = vai(s.abana, b.t > 1.3 ? .8 : .1, 5, dt); s.boca = vai(s.boca, b.t > 2.4 ? .7 : 0, 6, dt); }
  if (mex > .3 && b.modo !== 'dorme') s.empurra += Math.sin(T * 17) * mex * .35;
  s.treme = vai(s.treme, treme, 14, dt); s.pulo = pulo; s.amassa = amassa; s.sobe = sobe; Cao.passo(s, dt);
}

/* ---------- desenho de cada quadro ---------- */
function noGlobo(c) { c.setTransform(D, 0, 0, D, 0, 0); c.translate(cx, cy); c.scale(zoom, zoom); c.translate(X, Y + 226 * u); c.rotate(ang); c.translate(0, -226 * u); c.scale(u, u); }
const camada = (c, k) => { const m = k.width / esc; c.drawImage(k, -m / 2, -m / 2, m, m); };
function desenhaCao(c, claro) {
  const b = bicho, k = pele, pinta = () => c.drawImage(k, 0, 0, k.w, k.h, b.x - 94 * b.e, b.y - 140 * b.e, 204 * b.e, 158 * b.e);
  c.globalAlpha = .62; c.drawImage(SOMBRA, b.x + mix(4, 24, cao.deit) * b.e - mix(44, 66, cao.deit) * b.e, b.y - 8.5 * b.e, mix(88, 132, cao.deit) * b.e, 15 * b.e); c.globalAlpha = 1;
  if (k.w && ++k.vez % (b.modo === 'dorme' ? 3 : 2)) return pinta();              // a pose é refeita em quadros alternados: metade do peso
  const e = b.e * esc * zoom, w = k.w = Math.ceil(204 * e), h = k.h = Math.ceil(158 * e); k.vez = 0;
  if (k.width < w || k.height < h) { k.width = recorte.width = w + 8; k.height = recorte.height = h + 8; }
  const p = k.c, m = recorte.c; p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, k.width, k.height); p.setTransform(e, 0, 0, e, 94 * e, 140 * e); Cao.desenha(p, cao); p.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'copy'; m.drawImage(k, 0, 0);                  // a luz multiplica a cor do pelo: azul da noite de um lado, dourado do poste do outro
  const luzDe = (a, b) => `rgb(${a.map((n, i) => Math.round(mix(n, b[i], claro))).join()})`, dia = [255, 250, 242];
  p.globalCompositeOperation = 'multiply'; p.fillStyle = linear(p, w * .1, 0, w * .8, 0, [0, luzDe([116, 142, 218], dia)], [1, luzDe([98, 122, 200], [255, mix(250, 226, luz[3].v), mix(242, 178, luz[3].v)])]); p.fillRect(0, 0, w, h);
  p.globalCompositeOperation = 'destination-in'; p.drawImage(recorte, 0, 0); p.globalCompositeOperation = 'source-over';
  pinta();
}
function desenhaFlocos(c, frente) {
  const quente = luz[3].v > .5;
  for (const p of flocos) {
    if (p.alvo ? frente : p.z > .56 !== frente) continue;
    const a = p.al * (p.alvo && p.forma > .5 ? 1 - .72 * nitida : p.pous ? mix(.92, .20, lim((p.pous - 1) / 2.2)) : .92); if (a < .02) continue; const r = p.r * 1.5 * (p.alvo ? mix(1, .86, p.forma) : 1), y = p.pous && p.z < .8 ? p.y + 24 * perto : p.y;
    c.globalAlpha = a; c.drawImage(quente && !p.alvo && (p.x - 35) ** 2 + (p.y + 14) ** 2 < 2600 ? MORNO : FRIO, p.x - r, y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
}
function desenha() {
  const c = ctx, v = luz.map(l => l.v), total = v[0] * .3 + v[1] * .15 + v[2] * .25 + v[3] * .3, treme = .5 + .5 * Math.sin(T * 7.3) * Math.sin(T * 3.1);
  c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
  // sombra na neve e luz morna em volta
  const alto = lim(-Y / 40), sw = 200 * u * (1 + alto * .12) * zoom, base = cy + zoom * 226 * u; c.globalAlpha = .60 * (1 - .45 * alto); c.drawImage(SOMBRA, cx + X * .9 - sw + 8 * u, base - 24 * u, sw * 2, 50 * u);
  if (total > .01) { c.globalCompositeOperation = 'lighter'; const k = ponto('255,170,84'); c.globalAlpha = total * (.30 + .03 * treme); c.drawImage(k, cx - 300 * u, base - 46 * u, 600 * u, 116 * u); c.globalAlpha = total * .13; c.drawImage(k, cx + X - R * 1.7, cy + Y - R * 1.7, R * 3.4, R * 3.4); c.globalCompositeOperation = 'source-over'; }
  desenhaFora(c, false);

  noGlobo(c); c.save(); c.beginPath(); c.arc(0, 0, RAIO - .4, 0, TAU); c.clip();
  if (perto < 1) { c.save(); c.translate(-X * .06, -Y * .05); c.scale(1.05, 1.05); camada(c, G.ceu); c.restore(); }
  c.save(); c.translate(X * .02, 24 * perto); c.scale(1 + .05 * perto, 1 + .05 * perto);
  camada(c, pronto); if (longe) { c.globalAlpha = perto; camada(c, longe); c.globalAlpha = 1; }
  c.globalCompositeOperation = 'lighter';                                    // o que treme: vela, lampião, brasa e luzinhas
  for (const [i, x, y, r, a] of [[0, -87, 46, 46, .16], [1, -23, -57, 22, .42], [3, 35, -19, 58, .13]]) { const f = v[i] * a * treme + luz[i].p * .75; if (f > .01) { c.globalAlpha = f; c.drawImage(ponto(COISAS[i].cor), x - r, y - r, r * 2, r * 2); } }
  if (v[2]) for (const l of LUZES) { const f = lim(luz[2].t * 1.1 - (ARV.base - l.y) / 130) * (.18 + .72 * Math.pow(.5 + .5 * Math.sin(T * l.v + l.f), 2)) + luz[2].p * .6 * Math.max(0, Math.sin(T * 14 + l.y * .1)); if (f > .02) { const r = 8.5 + 3 * perto; c.globalAlpha = lim(f); c.drawImage(ponto(l.cor), l.x - r, l.y - r, r * 2, r * 2); } }
  c.globalCompositeOperation = 'source-over';
  for (const p of fumaca) { const q = p.t / p.dur; c.globalAlpha = .34 * Math.sin(Math.PI * Math.pow(q, .55)); const r = p.r + q * 15; c.drawImage(q < .16 ? ponto('255,206,160') : MACIO, p.x - r, p.y - r, r * 2, r * 2); } c.globalAlpha = 1;
  if (fase === 'livre' && convida) { const o = pedido(), f = pulso(T - ultimo, .1, 1.5); if (f > 0) { const r = 13 + 9 * f; c.globalAlpha = f * .95; c.drawImage(ESTRELA, o.x - r, o.y - r, r * 2, r * 2); c.globalAlpha = 1; } }
  c.restore();
  if (perto > .01) { c.fillStyle = linear(c, 0, -170, 0, 120, [0, `rgba(7,16,54,${.42 * perto})`], [.45, `rgba(7,16,54,${.64 * perto})`], [1, `rgba(7,16,54,${.30 * perto})`]); c.fillRect(-172, -172, 344, 344); }

  desenhaFlocos(c, false);
  if (nitida > .01) {
    c.globalAlpha = nitida; const m = letras.width / esc / 1.1; c.drawImage(letras, -m / 2, -m / 2, m, m);
    for (let i = 0; i < 9; i++) { const n = T * .55 + i * .37, p = pontos[Math.floor(Math.abs(Math.sin((Math.floor(n) + 1) * (i * 7.13 + 3.7))) * pontos.length) % pontos.length], f = pulso(n % 1, .1, .9), r = 9 * f; c.globalAlpha = nitida * f; c.drawImage(ESTRELA, p[0] - r, p[1] - r, r * 2, r * 2); } c.globalAlpha = 1;
  }
  desenhaCao(c, lim(.16 + .16 * v[0] + .06 * v[1] + .20 * v[2] + .36 * v[3] + .1 * perto)); camada(c, G.frente); desenhaFlocos(c, true); c.restore();
  camada(c, G.vidro); { const w = madeira.width / esc, h = madeira.height / esc; c.drawImage(madeira, -w / 2, 118, w, h); if (total > .01) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = total * .9; c.drawImage(morna, -w / 2, 118, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }

  c.setTransform(D, 0, 0, D, 0, 0);
  for (const p of po) { const q = p.t / p.dur; c.globalAlpha = p.brilha ? (1 - q) * .95 : 1 - q * q; if (p.brilha) c.globalCompositeOperation = 'lighter'; c.drawImage(p.k, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); if (p.brilha) c.globalCompositeOperation = 'source-over'; }
  for (const a of aneis) { const q = a.t / .7, r = 9 + 46 * sai(q); c.globalAlpha = (1 - q) * .55; c.strokeStyle = '#eaf2ff'; c.lineWidth = 2.2 * (1 - q) + .3; c.beginPath(); c.arc(a.x, a.y, r, 0, TAU); c.stroke(); c.globalAlpha = (1 - q) * .5; c.drawImage(MACIO, a.x - 24, a.y - 24, 48, 48); }
  c.globalAlpha = 1; desenhaFora(c, true);
  if (primeira && T > 1.6) convite(c);
}
function desenhaFora(c, frente) {
  for (const p of fora) { if (p.z > .74 !== frente) continue; const r = p.z > .74 ? mix(3, 6.5, (p.z - .74) / .26) : mix(1, 2.7, p.z); c.globalAlpha = p.z > .74 ? .42 : mix(.45, .85, p.z); c.drawImage(p.z > .74 ? MACIO : FRIO, p.x - r, p.y - r, r * 2, r * 2); } c.globalAlpha = 1;
}
function convite(c) {                                                        // dedo de luz que vai e vem, só até o primeiro toque
  const t = T - 1.6, f = suave(0, .8, t) * .9, onde = s => [cx + Math.sin(s * 2.1) * 74 * u, cy - 92 * u + Math.cos(s * 4.2) * 5 * u];
  for (let i = 16; i >= 0; i--) { const [x, y] = onde(t - i * .028), r = mix(15, 5, i / 16); c.globalAlpha = f * (1 - i / 17) * .30; c.drawImage(MACIO, x - r, y - r, r * 2, r * 2); }
  const [x, y] = onde(t); c.globalAlpha = f * .9; c.strokeStyle = '#f4f8ff'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke(); c.globalAlpha = f * .35; c.fillStyle = '#f4f8ff'; c.fill(); c.globalAlpha = 1;
}

/* ---------- relógio ---------- */
let convida = false, avisou = false, media = 16;
function quadro(agora) {
  requestAnimationFrame(quadro); const passou = agora - antes, dt = lim(passou / 1000, .001, .034); antes = agora; T += dt;
  if (passou < 400) media += (passou - media) * .02; if (media > 38 && D > 1 && !dedo.on && fase !== 'frase') { D = Math.max(1, D - .5); media = 20; monta(); antes = performance.now(); }   // abaixo de 26 quadros por segundo, desenha com menos pontos
  const ja = fila.filter(a => a.t <= T); if (ja.length) { fila = fila.filter(a => a.t > T); ja.forEach(a => a.f()); }
  balanca(dt); neva(dt); cachorro(dt); Som.quadro(Math.min(1, mex));
  luz.forEach((l, i) => { if (l.on) l.t += dt; l.p = Math.max(0, l.p - dt * 1.6); const v = forca(i, l); if (Math.abs(v - l.v) > .001 || (i === 2 && l.on && l.t < 1.25)) { l.v = v; suja = true; } });
  if (suja) { suja = false; compoe(); if (longe) longe = null; }
  if (luz[1].on && Math.random() < dt * 3.4) solta(); for (const p of fumaca) { p.t += dt; p.x += (p.vx + Math.sin(T * .8 + p.t) * 4 - giro * p.y * .3 - vX * .05) * dt; p.y += p.vy * dt * (1 - p.t / p.dur * .5); } fumaca = fumaca.filter(p => p.t < p.dur);
  for (const p of po) { p.t += dt; p.vy += p.g * dt; p.vx *= 1 - dt * 1.6; p.x += p.vx * dt; p.y += p.vy * dt; } po = po.filter(p => p.t < p.dur); for (const a of aneis) a.t += dt; aneis = aneis.filter(a => a.t < .7);
  for (const p of fora) { p.f += p.w * dt; p.y += mix(15, 62, p.z) * dt; p.x += (Math.sin(p.f) * 9 + 5) * mix(.5, 1.6, p.z) * dt; if (p.y > H + 8) { p.y = -8; p.x = sorte(W); } if (p.x > W + 8) p.x = -8; }
  // final: aproxima e desfoca o fundo para a frase aparecer
  if (bicho.modo === 'frente' && T - bicho.chegou > 1) { if (!longe) longe = borrado(G.S, G.S, 2.4 * esc, c => { c.drawImage(G.ceu, 0, 0); c.drawImage(pronto, 0, 0); }); perto = calmo ? 1 : suave(0, 2.8, T - bicho.chegou - 1); zoom = 1 + Math.min(.10, Math.max(0, W / 2 / R - 1.02)) * (calmo ? 0 : perto); }
  if (fase === 'frase' && (nitida > .6 || T - inicioFrase > 15)) { fase = 'fim'; bicho.alegre = T + 6; bicho.carinho = Math.max(bicho.carinho, .6); $('fala').textContent = FRASE; em(1.1, () => botaoDeNovo.classList.add('ver')); }
  // dicas: a primeira some no primeiro toque; depois, só se a pessoa ficar parada
  if (primeira) { if (T > 1.2 && !avisou) { avisou = true; mostra('Arraste para balançar o globo'); } }
  else if (fase === 'livre' && !dedo.on && T - ultimo > (acesas ? 9 : 5.5)) { const o = pedido(); ultimo = T; convida = true; mostra(o.pede); if (acordado()) olha(o.x, o.y, 2.5); em(4.6, () => { if (dica.textContent === o.pede) mostra(''); }); }
  desenha();
}

/* ---------- botões, volta à página e tamanho da tela ---------- */
$('som').addEventListener('click', e => e.currentTarget.setAttribute('aria-pressed', Som.alterna()));
botaoDeNovo.addEventListener('click', () => {
  botaoDeNovo.classList.remove('ver'); pula(); Som.guizo(.08); setTimeout(() => palco.classList.add('apaga'), 380);
  setTimeout(() => { inicioFrase = 0; convida = false; zera(); palco.classList.remove('apaga'); }, 900);
});
coisas.forEach((b, i) => b.addEventListener('click', () => { primeira = false; mostra(''); if (i < 4) acende(i); else if (i === 4) tocaCao(); else { mex = 1; vX += 700; ultimo = T; } }));   // teclado e leitor de tela
document.addEventListener('visibilitychange', () => {
  Som.pausa(document.hidden); if (document.hidden) return; antes = performance.now();
  if (acordado() && bicho.modo !== 'corre') { pula(.25); bicho.alegre = T + 3.5; } else { cao.vE -= 8; cao.vD += 8; }                                                             // festa quando a pessoa volta
});
let espera; addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { if (palco.clientWidth !== W || palco.clientHeight !== H) monta(); }, 180); });

document.fonts.load('700 40px Caveat', FRASE).catch(() => {}).then(() => { zera(); monta(); antes = performance.now(); requestAnimationFrame(quadro); palco.classList.add('pronto'); });
