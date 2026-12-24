/* Cachorrinho dos três presentes: desenho original, todo em canvas.
   Unidades: sentado mede cerca de 100 de altura, chão em y = 0, frente para a pessoa.
   novo()          cria o estado (pose + molas das orelhas, do cachecol e do rabo)
   passo(s, dt)    respira, pisca e move o que balança sozinho
   desenha(c, s)   desenha no contexto já posicionado e escalado */
const Cao = (() => {
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const P = {
    pelo: '#f7e5c8', peloS: '#d6ae7f', peloC: '#fffaf1', mel: '#c98548', melS: '#915428', melC: '#e6ae72',
    nariz: '#2b1916', verm: '#d2222f', vermS: '#8a0d1d', vermC: '#f4615b', rosa: '#f3a39b', lingua: '#ee7d86', boca: '#6d1f24'
  };

  /* ---------- traços básicos ---------- */
  function curva(c, p) {                        // curva fechada e lisa por pontos [x, y]
    const n = p.length;
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], d = p[(i + 1) % n], e = p[(i + 2) % n];
      c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
    }
    c.closePath();
  }
  function pelos(c, cx, cy, rx, ry, n, amp, de = 0, ate = TAU) {   // elipse com mechas curtas no trecho de..ate
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (!i) { c.moveTo(x, y); continue; }
      const m = (i - .32) / n * TAU, j = m > de && m < ate ? amp * (.7 + .5 * Math.sin(i * 2.4)) : 0;
      const k = 1 / Math.cos(Math.PI / n * .9);
      c.quadraticCurveTo(cx + Math.cos(m) * (rx * k + j), cy + Math.sin(m) * (ry * k + j), x, y);
    }
    c.closePath();
  }
  const elipse = (c, x, y, rx, ry, g = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, .01), Math.max(ry, .01), g, 0, TAU); };
  function grad(c, x0, y0, r0, x1, y1, r1, ...k) { const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); k.forEach(([t, cor]) => g.addColorStop(t, cor)); return g; }
  function faixa(c, x0, y0, x1, y1, ...k) { const g = c.createLinearGradient(x0, y0, x1, y1); k.forEach(([t, cor]) => g.addColorStop(t, cor)); return g; }

  /* ---------- estado ---------- */
  function novo(o = {}) {
    return Object.assign({
      deit: 1, sono: 1, feliz: 0, boca: 0, lingua: 0, pisca: 0, neve: 1,        // 0..1
      gira: 0, inclina: 0, tomba: 0, olhoX: 0, olhoY: 0, altura: 0,             // cabeça e olhar
      pulo: 0, amassa: 0, corre: 0, passada: 0, treme: 0, pataE: 0, pataD: 0,   // corpo
      abana: 0, fase: 0, t: Math.random() * 9, prox: 2,
      orE: 0, vE: 0, orD: 0, vD: 0, cach: 0, vC: 0, empurra: 0, sobe: 0, rabo: .5
    }, o);
  }
  function passo(s, dt) {
    s.t += dt; s.fase += dt * (6 + 11 * s.abana);
    s.prox -= dt;                                   // pisca sozinho, às vezes duas vezes
    if (s.prox < 0) { s.prox = Math.random() < .22 ? .26 : 2 + Math.random() * 3.4; s.pz = .15; }
    s.pz = Math.max(0, (s.pz || 0) - dt); s.pisca = Math.sin(Math.min(1, s.pz / .15) * Math.PI);
    const mola = (x, v, alvo, k, a) => { v += ((alvo - x) * k - v * a) * dt; return [x + v * dt, v]; };
    const tr = s.treme * Math.sin(s.t * 46), alvo = tr * 1.25 + s.empurra;
    for (let i = 0; i < 2; i++) {                   // molas em meio passo: estáveis mesmo em aparelho lento
      dt /= 2;
      [s.orE, s.vE] = mola(s.orE, s.vE, lim(-alvo + s.sobe, -.35, 1.7), 190, 13);
      [s.orD, s.vD] = mola(s.orD, s.vD, lim(alvo + s.sobe, -.35, 1.7), 190, 13);
      [s.cach, s.vC] = mola(s.cach, s.vC, alvo * .9, 90, 7);
      dt *= 2;
    }
    const w = Math.sin(s.fase) * (.16 + .84 * s.abana);
    s.rabo += (w - s.rabo) * Math.min(1, dt * 26);
  }

  /* ---------- partes ---------- */
  function rabo(c, s, d) {
    const x = mix(0, 50, d), y = mix(-11, -9, d);
    const a = mix(s.rabo * 1.02 + .10, 1.78 + s.rabo * .08, d), L = mix(43, 36, d), dob = mix(s.rabo * .5 + .3, -1.55, d);
    const p = []; let px = x, py = y, g = a;
    for (let i = 0; i <= 8; i++) { p.push([px, py]); px += Math.sin(g) * L / 8; py -= Math.cos(g) * L / 8; g += dob / 8; }
    const w = i => (7.4 - Math.abs(i - 5) * .55) * (i > 7 ? .62 : 1), fora = [], dentro = [];
    for (let i = 0; i < 9; i++) {
      const q = p[Math.min(i + 1, 8)], r = p[Math.max(i - 1, 0)], n = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, nx = -(q[1] - r[1]) / n, ny = (q[0] - r[0]) / n;
      fora.push([p[i][0] + nx * w(i), p[i][1] + ny * w(i)]); dentro.unshift([p[i][0] - nx * w(i), p[i][1] - ny * w(i)]);
    }
    const f = p[8], e = p[7], u = Math.atan2(f[1] - e[1], f[0] - e[0]);
    const ponta = [[f[0] + Math.cos(u) * 8, f[1] + Math.sin(u) * 8]];
    curva(c, [...fora, ...ponta, ...dentro]); c.fillStyle = P.mel; c.fill();
    c.save(); c.clip();
    c.fillStyle = grad(c, f[0], f[1], 0, f[0], f[1], 17, [0, P.peloC], [.62, P.pelo], [1, 'rgba(247,229,200,0)']); c.fillRect(-90, -90, 200, 110);
    c.fillStyle = faixa(c, 0, y - 6, 0, y + 8, [0, 'rgba(110,58,24,0)'], [1, 'rgba(110,58,24,.5)']); c.fillRect(-90, -90, 200, 110);
    c.restore();
  }
  function corpo(c, s, d) {
    const r = Math.sin(s.t * mix(2.1, 1.45, d)) * mix(.7, 1.15, d);              // respiração
    // coxas
    const co = (x, y, rx, ry, k) => { if (k < .02) return; c.save(); c.globalAlpha *= k; pelos(c, x, y, rx, ry, 22, .8); c.fillStyle = grad(c, x - 4, y - 7, 1, x, y, rx * 1.15, [0, P.pelo], [.7, '#ecd0a6'], [1, P.peloS]); c.fill(); c.restore(); };
    const pe = (x, y, k = 1, e = 1) => { if (k < .02) return; c.save(); c.globalAlpha *= k; elipse(c, x, y, 8.8 * e, 5.1 * e); c.fillStyle = grad(c, x - 2, y - 4, 1, x, y, 10 * e, [0, P.peloC], [.65, P.pelo], [1, P.peloS]); c.fill(); c.strokeStyle = 'rgba(120,74,38,.55)'; c.lineWidth = .9; c.lineCap = 'round'; for (const q of [-2.7, 2.7]) { c.beginPath(); c.moveTo(x + q * e, y + .6); c.quadraticCurveTo(x + q * 1.15 * e, y + 2.6 * e, x + q * .95 * e, y + 4.2 * e); c.stroke(); } c.restore(); };
    if (d < .98) { co(mix(-17.5, 30, d), -11.5, 14, 12.4, 1 - d); co(mix(17.5, 44, d), mix(-11.5, -12, d), mix(14, 16, d), mix(12.4, 13, d), 1); } else co(44, -12, 16, 13, 1);
    pe(mix(-22, 24, d), -4.2, 1 - d); pe(mix(22, 41, d), -4.2, 1, mix(1, .92, d));
    // tronco
    const cx = mix(0, 21, d), top = mix(-56, -37 - r, d), bx = mix(21.5 + r * .5, 35 + r * .4, d), tx = mix(13.5, 26, d), ch = mix(-2, -1, d), my = mix(-22, -16, d);
    curva(c, [[cx, top], [cx + tx, mix(-50, -31 - r, d)], [cx + bx, my], [cx + bx * .74, ch - 2], [cx, ch], [cx - bx * .74, ch - 2], [cx - bx, my], [cx - tx, mix(-50, -31 - r, d)]]);
    c.fillStyle = grad(c, cx - 8, top + 8, 3, cx, my, mix(38, 42, d), [0, P.pelo], [.55, '#f1d9b3'], [1, P.peloS]); c.fill();
    c.save(); c.clip();
    if (d > .02) { c.globalAlpha = d; elipse(c, cx + 14, top + 3, 21, 13, .15); c.fillStyle = P.mel; c.fill(); c.globalAlpha = 1; }   // manta cor de mel nas costas
    c.fillStyle = faixa(c, 0, -9, 0, 0, [0, 'rgba(96,56,28,0)'], [1, 'rgba(96,56,28,.42)']); c.fillRect(-60, -9, 140, 10);
    c.restore();
    // peito mais claro, em mechas
    if (d < .9) {
      c.save(); c.globalAlpha *= 1 - d;
      c.beginPath(); c.moveTo(-12, -47);
      for (const [x, y] of [[-12.5, -36], [-9, -34], [-8, -25], [-4.5, -26], [0, -17], [4.5, -26], [8, -25], [9, -34], [12.5, -36], [12, -47]]) c.lineTo(x, y);
      c.closePath(); c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = P.peloC; c.lineWidth = 3; c.stroke(); c.fill(); c.restore();
    }
    // patas da frente: colunas quando sentado, almofadinhas à frente do queixo quando deitado
    const perna = (lado, ergue) => {
      if (ergue > .55) return;
      const k = s.corre, f = k ? Math.sin(s.passada + (lado < 0 ? 0 : Math.PI)) : 0;
      const x = mix(8.7 * lado, mix(-6, 10.5 * lado - 6, 1), d), y = -4.4 - k * Math.max(0, f) * 13;
      if (d < .75) {
        c.save(); c.globalAlpha *= lim(1 - d * 1.35, 0, 1);
        c.beginPath(); c.moveTo(x - 4.6, -40); c.quadraticCurveTo(x - 6.4, -17, x - 5.4, y); c.lineTo(x + 5.4, y); c.quadraticCurveTo(x + 6.4, -17, x + 4.6, -40); c.closePath();
        c.fillStyle = faixa(c, x - 6, 0, x + 6, 0, [0, P.peloC], [.55, P.pelo], [1, '#dfbd90']); c.fill(); c.restore();
      }
      pe(x, y, 1, 1 + k * Math.max(0, f) * .25);
    };
    perna(-1, s.pataE); perna(1, s.pataD);
  }
  function patinha(c, x, y, e, lado) {              // pata erguida, encostada no vidro: almofadinhas aparecendo
    c.save(); c.translate(x, y); c.rotate(lado * .12);
    c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(lado * -2, 9, lado * -7, 13); c.lineCap = 'round'; c.lineWidth = 12.5; c.strokeStyle = faixa(c, 0, 0, lado * -6, 16, [0, '#e9cda2'], [1, P.pelo]); c.stroke();
    pelos(c, 0, 0, 9.4 * e, 8.6 * e, 16, .7); c.fillStyle = grad(c, -2, -3, 1, 0, 0, 11, [0, P.peloC], [.7, P.pelo], [1, P.peloS]); c.fill();
    c.fillStyle = '#c98a83'; curva(c, [[0, -.4], [3.6, 2.2], [3.2, 5], [0, 4.3], [-3.2, 5], [-3.6, 2.2]]); c.fill();
    for (const [a, b] of [[-5.3, -.9], [-1.9, -4], [1.9, -4], [5.3, -.9]]) { elipse(c, a, b, 1.55, 1.95); c.fill(); }
    c.restore();
  }
  function cachecol(c, s, d) {
    const x = mix(0, 6, d), y = mix(-46, -19, d), w = mix(19.5, 21, d), g = mix(0, .42, d);
    c.save(); c.translate(x, y); c.rotate(g);
    const ponta = (px, py, L, larg, a) => {
      c.save(); c.translate(px, py); c.rotate(a);
      const k = s.cach * .25;
      c.strokeStyle = P.vermS; c.lineWidth = 1.5; c.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const q = -larg / 2 + .9 + i * (larg - 1.8) / 4; c.beginPath(); c.moveTo(q + k * L * .3, L - 1); c.lineTo(q + k * L * .42, L + 3.8); c.stroke(); }
      c.beginPath(); c.moveTo(-larg * .36, 0); c.quadraticCurveTo(-larg * .5 + k * 3, L * .5, -larg / 2 + k * L * .3, L); c.lineTo(larg / 2 + k * L * .3, L); c.quadraticCurveTo(larg * .5 + k * 3, L * .5, larg * .36, 0); c.closePath();
      c.fillStyle = faixa(c, -larg / 2, 0, larg / 2, 0, [0, P.vermC], [.35, P.verm], [1, P.vermS]); c.fill();
      c.save(); c.clip(); c.lineWidth = .7;
      for (let i = 0; i < L; i += 2.5) { c.strokeStyle = 'rgba(96,4,18,.42)'; c.beginPath(); c.moveTo(-larg, i); c.quadraticCurveTo(0, i + 2.2, larg, i); c.stroke(); }
      c.strokeStyle = 'rgba(255,240,225,.88)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-larg, L - 5.2); c.quadraticCurveTo(0, L - 3.6, larg, L - 5.2); c.stroke();
      c.restore(); c.restore();
    };
    const bal = s.cach;
    ponta(mix(-9.5, 13, d), 5, mix(20, 19, d), 8.4, mix(.16, -1.62, d) + bal * .55); ponta(mix(-11.5, 13, d), 5, mix(16, 14, d), 8, mix(.44, -1.18, d) + bal * .75);
    c.beginPath(); c.moveTo(-w, -5); c.quadraticCurveTo(0, 5.5, w, -5); c.quadraticCurveTo(w + 3.4, 1.5, w - .6, 6); c.quadraticCurveTo(0, 16.5, -w + .6, 6); c.quadraticCurveTo(-w - 3.4, 1.5, -w, -5); c.closePath();
    c.fillStyle = faixa(c, 0, -5, 0, 13, [0, '#a81424'], [.38, P.verm], [.62, '#e03a40'], [1, P.vermS]); c.fill();
    c.save(); c.clip(); c.lineWidth = .8;                                        // tricô
    for (let i = -9; i <= 9; i++) { const q = i * 2.35, b = 5.6 * (1 - (q / w) ** 2); c.strokeStyle = 'rgba(92,4,18,.5)'; c.beginPath(); c.moveTo(q - 1.2, -6 + b); c.quadraticCurveTo(q + 1.7, 1 + b, q - 1.2, 9 + b); c.stroke(); c.strokeStyle = 'rgba(255,150,140,.30)'; c.beginPath(); c.moveTo(q + .2, -6 + b); c.quadraticCurveTo(q + 3, 1 + b, q + .2, 9 + b); c.stroke(); }
    c.restore();
    const nx = mix(-10.5, 13, d); elipse(c, nx, 5.2, 6.1, 5.5, -.2); c.fillStyle = grad(c, nx - 2, 2.4, .5, nx, 5, 7, [0, P.vermC], [.5, P.verm], [1, P.vermS]); c.fill();
    c.strokeStyle = 'rgba(92,4,18,.45)'; c.lineWidth = .8; for (const q of [-2.4, 0, 2.4]) { c.beginPath(); c.moveTo(nx + q, .6); c.quadraticCurveTo(nx + q * 1.7, 5, nx + q, 10); c.stroke(); }
    c.restore();
  }
  function orelha(c, lado, a) {
    c.save(); c.scale(lado, 1); c.rotate(-.20 - a);
    const p = [[-6, -2.5], [1, -5.5], [9.5, -2], [14, 9], [14.6, 21], [10.6, 32], [4.4, 36], [-1.8, 31], [-4.6, 19], [-6.2, 7]];
    curva(c, p); c.fillStyle = faixa(c, 0, -5, 3, 37, [0, P.melC], [.28, P.mel], [1, P.melS]); c.fill();
    c.save(); c.clip();
    c.fillStyle = faixa(c, -8, 0, 5, 2, [0, 'rgba(84,42,16,.55)'], [1, 'rgba(84,42,16,0)']); c.fillRect(-10, -8, 30, 50);
    c.strokeStyle = 'rgba(94,48,20,.30)'; c.lineWidth = .8; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const x = -2 + i * 2.4; c.beginPath(); c.moveTo(x, 10 + (i % 3) * 4); c.quadraticCurveTo(x + 1, 20, x - .5, 28 + (i % 2) * 3); c.stroke(); }
    c.fillStyle = grad(c, 6, 1, 0, 6, 1, 13, [0, 'rgba(255,214,160,.55)'], [1, 'rgba(255,214,160,0)']); c.fillRect(-10, -10, 30, 26);
    c.restore(); c.restore();
  }
  function cabeca(c, s, d) {
    const t = s.t, resp = Math.sin(t * mix(2.1, 1.45, d)) * mix(.5, .55, d);
    const x0 = mix(0, -7, d), y0 = mix(-73, -26.5, d) - resp - s.altura;
    const psi = s.gira * .50, th = s.inclina * .5 - d * s.sono * .10, cp = Math.cos(psi), sp = Math.sin(psi), ct = Math.cos(th), st = Math.sin(th);
    const pr = (x, y, z) => { const x1 = x * cp + z * sp, z1 = -x * sp + z * cp; return [x1, y * ct - z1 * st, y * st + z1 * ct]; };
    c.save(); c.translate(x0, y0); c.translate(0, 22); c.rotate(s.tomba * .42 + s.treme * Math.sin(t * 46) * .34 + d * .05); c.translate(0, -22);
    // orelhas nascem no alto da cabeça e caem ao lado do rosto
    const cai = d * .42, ore = l => { const o = pr(22 * l, -17, -3), z = o[2], fora = Math.max(0, -z - 2) * .75 * l; c.save(); c.translate(o[0] + fora, o[1]); orelha(c, l, (l < 0 ? s.orE : s.orD) + cai + Math.max(0, -z - 2) * .012); c.restore(); };
    const tras = psi > .16 ? 1 : psi < -.16 ? -1 : 0; if (tras) ore(tras);
    // crânio e bochechas
    curva(c, [[0, -26.5], [13, -25], [24.5, -17.5], [30.5, -4], [30.5, 8.5], [24, 18.5], [12.5, 24], [0, 25.2], [-12.5, 24], [-24, 18.5], [-30.5, 8.5], [-30.5, -4], [-24.5, -17.5], [-13, -25]]);
    c.fillStyle = grad(c, -8, -14, 3, 0, -1, 37, [0, P.peloC], [.42, P.pelo], [.80, '#efd3aa'], [1, P.peloS]); c.fill();
    c.save(); c.clip();
    const man = pr(-14.5, -3, 19); pelos(c, man[0], man[1], 12.8 * lim(cp + sp * .5, .5, 1.1), 14.6, 20, 1.0); c.fillStyle = grad(c, man[0], man[1] - 5, 2, man[0], man[1], 16, [0, P.melC], [.6, P.mel], [1, '#b97238']); c.fill();   // mancha cor de mel no olho
    const tes = pr(0, -13, 22); c.save(); c.translate(tes[0], tes[1]); curva(c, [[0, -15], [4.2, -6], [4.6, 5], [0, 12], [-4.2, 5], [-3.6, -6]]); c.fillStyle = 'rgba(255,251,243,.92)'; c.fill(); c.restore();              // risca clara na testa
    c.fillStyle = faixa(c, 0, 12, 0, 27, [0, 'rgba(120,72,36,0)'], [1, 'rgba(120,72,36,.36)']); c.fillRect(-34, 10, 68, 18);
    c.restore();
    c.strokeStyle = 'rgba(176,124,72,.32)'; c.lineWidth = .8; c.lineCap = 'round';
    for (const [x, y, a] of [[-25, 12, .5], [-22, 16, .7], [-17.5, 19, 1], [25, 12, -.5], [22, 16, -.7], [17.5, 19, -1], [9, -19, .3], [14, -16, .45], [-20, -14, -.4]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + a * 1.4, y + 2, x + a * 4, y + 3.6); c.stroke(); }
    // focinho
    const f = pr(0, 11.5, 25), rx = 14.2, ry = 10.4;
    pelos(c, f[0], f[1], rx, ry, 24, .6, .2, Math.PI - .2); c.fillStyle = grad(c, f[0] - 3, f[1] - 6, 1, f[0], f[1], 17, [0, '#fffdf8'], [.62, P.peloC], [1, '#ecd2ab']); c.fill();
    // bochechas coradas
    for (const l of [-1, 1]) { const b = pr(21 * l, 10, 14); c.fillStyle = grad(c, b[0], b[1], 0, b[0], b[1], 7.5, [0, `rgba(240,140,128,${.30 + .22 * s.feliz})`], [1, 'rgba(240,140,128,0)']); c.fillRect(b[0] - 8, b[1] - 8, 16, 16); }
    // boca
    const m = pr(0, 13.6, 29), bo = lim(s.boca, 0, 1), sor = 1 + s.feliz * .35;
    if (bo > .04) {
      const h = 9.4 * bo; c.beginPath(); c.moveTo(m[0] - 6.4 * sor, m[1] + 1.2); c.quadraticCurveTo(m[0] - 3, m[1] + 3, m[0], m[1] + .8); c.quadraticCurveTo(m[0] + 3, m[1] + 3, m[0] + 6.4 * sor, m[1] + 1.2); c.bezierCurveTo(m[0] + 6, m[1] + h * 1.15, m[0] - 6, m[1] + h * 1.15, m[0] - 6.4 * sor, m[1] + 1.2); c.closePath(); c.fillStyle = P.boca; c.fill();
      c.save(); c.clip(); const ofe = 1 + .06 * Math.sin(t * 13) * bo; elipse(c, m[0], m[1] + h * .92 * ofe, 4.6, 5.2); c.fillStyle = P.lingua; c.fill(); c.strokeStyle = 'rgba(150,40,52,.5)'; c.lineWidth = .7; c.beginPath(); c.moveTo(m[0], m[1] + h * .45); c.lineTo(m[0], m[1] + h); c.stroke(); c.restore();
    }
    c.strokeStyle = '#6b4028'; c.lineWidth = 1.25; c.lineCap = 'round';
    c.beginPath(); c.moveTo(m[0], m[1] - 3.4); c.lineTo(m[0], m[1] + .8); c.stroke();
    c.beginPath(); c.moveTo(m[0] - 6.4 * sor, m[1] + .9 - 1.3 * s.feliz); c.quadraticCurveTo(m[0] - 3.2, m[1] + 4, m[0], m[1] + .8); c.quadraticCurveTo(m[0] + 3.2, m[1] + 4, m[0] + 6.4 * sor, m[1] + .9 - 1.3 * s.feliz); c.stroke();
    // nariz
    const n = pr(0, 6.4, 32); c.save(); c.translate(n[0], n[1]);
    curva(c, [[0, -3.5], [4.3, -2.9], [5.4, -.4], [2.9, 2.5], [0, 3.7], [-2.9, 2.5], [-5.4, -.4], [-4.3, -2.9]]); c.fillStyle = faixa(c, 0, -4, 0, 4, [0, '#4a2f29'], [.5, P.nariz], [1, '#160b0a']); c.fill();
    elipse(c, -1.3, -1.9, 2.1, .95, -.15); c.fillStyle = 'rgba(255,240,232,.62)'; c.fill(); c.restore();
    // olhos
    for (const l of [-1, 1]) {
      const e = pr(12.8 * l, .2, 23), k = lim(.72 + .28 * (e[2] / 23), .5, 1.05), fecha = lim(Math.max(s.pisca, s.sono, 0), 0, 1), ri = s.feliz > .72 ? lim((s.feliz - .72) / .22, 0, 1) : 0, ab = (1 - fecha) * (1 - ri);
      c.save(); c.translate(e[0], e[1]); c.scale(k, 1);
      if (ab > .12) {
        const RX = 6.5, RY = 7.5 * ab;
        elipse(c, 0, 0, RX + .55, RY + .55); c.fillStyle = 'rgba(92,50,24,.85)'; c.fill();
        elipse(c, 0, 0, RX, RY); c.fillStyle = '#fff6ea'; c.fill(); c.save(); c.clip();
        const ox = s.olhoX * 1.55, oy = s.olhoY * 1.5;
        elipse(c, ox, oy, 6.15, 7.15); c.fillStyle = grad(c, ox, oy + 5, .5, ox, oy, 8, [0, '#a5662f'], [.42, '#5a2e14'], [.8, '#1d0d06'], [1, '#140804']); c.fill();
        elipse(c, ox, oy - .4, 3.3, 4); c.fillStyle = 'rgba(12,5,3,.82)'; c.fill();
        elipse(c, ox - 2.1, oy - 2.7, 2.25, 2.45); c.fillStyle = '#fff'; c.fill();
        elipse(c, ox + 2.1, oy + 2.5, 1.05, 1.15); c.fillStyle = 'rgba(255,255,255,.88)'; c.fill();
        if (s.brilho) { elipse(c, ox + 1.9, oy - 2.2, .95, .95); c.fillStyle = s.brilho; c.fill(); }
        c.fillStyle = faixa(c, 0, -RY, 0, -RY + 4, [0, 'rgba(30,12,6,.55)'], [1, 'rgba(30,12,6,0)']); c.fillRect(-9, -RY, 18, 4);
        c.restore();
      } else {                                          // fechado: curva para baixo dormindo, para cima sorrindo
        c.strokeStyle = '#4a2a18'; c.lineWidth = 1.9; c.lineCap = 'round'; const cu = ri > .5 && s.sono < .5 ? -4.6 : 3.6;
        c.beginPath(); c.moveTo(-5.6, cu < 0 ? 1.6 : -.6); c.quadraticCurveTo(0, cu < 0 ? cu - 1.6 : cu + 1, 5.6, cu < 0 ? 1.6 : -.6); c.stroke();
      }
      c.restore();
      const b = pr(12.2 * l, -10.5 - s.feliz * 1.4 + s.sono * .8, 23); elipse(c, b[0], b[1], 3, 1.55, l * (.22 - s.feliz * .1)); c.fillStyle = l < 0 ? 'rgba(255,230,190,.75)' : 'rgba(190,120,64,.60)'; c.fill();
    }
    if (tras !== -1) ore(-1); if (tras !== 1) ore(1);
    // topete
    const tp = pr(0, -24, 7), ve = (s.orD - s.orE) * 2.2;
    for (const [a, b, w] of [[-6.2, -4.2, 3], [5.4, -3.6, 2.8], [-.6, -7.2, 3.8]]) {
      c.beginPath(); c.moveTo(tp[0] + a * .35 - w, tp[1] + 4); c.quadraticCurveTo(tp[0] + a * .6 - w * .7, tp[1] + b * .6, tp[0] + a + 2.2 + ve, tp[1] + b); c.quadraticCurveTo(tp[0] + a * .6 + w * .9, tp[1] + b * .25, tp[0] + a * .35 + w, tp[1] + 4); c.closePath();
      c.fillStyle = faixa(c, 0, tp[1] - 7, 0, tp[1] + 4, [0, '#f3ddb8'], [.55, P.peloC], [1, 'rgba(255,250,241,0)']); c.fill();
    }
    // neve pousada na cabeça
    if (s.neve > .03) {
      const q = s.neve; c.beginPath(); c.moveTo(-21 * q, -18); c.bezierCurveTo(-20, -23 - 3 * q, -14, -27 - 3 * q, -8, -27.5 - 4 * q); c.bezierCurveTo(-3, -31 - 5 * q, 6, -30 - 5 * q, 9, -27 - 4 * q); c.bezierCurveTo(15, -28 - 3 * q, 21, -22 - 3 * q, 22 * q, -16.5);
      c.bezierCurveTo(19.5, -15.5, 18.5, -20, 15, -19.5); c.bezierCurveTo(11.5, -19, 11.5, -15.6, 8, -16.2); c.bezierCurveTo(5, -16.8, 5.5, -22, 0, -21.4); c.bezierCurveTo(-5, -20.8, -4.5, -17.8, -8.5, -18.6); c.bezierCurveTo(-13, -19.5, -14, -22, -16.5, -20.5); c.bezierCurveTo(-18.5, -19.4, -19, -17, -21 * q, -18); c.closePath();
      c.save(); c.globalAlpha *= lim(q * 2, 0, 1); c.fillStyle = faixa(c, 0, -35, 0, -15, [0, '#ffffff'], [.6, '#eef5ff'], [1, '#c2d6f2']); c.fill(); c.restore();
    }
    c.restore();
  }
  function neveCostas(c, s, d) {
    const q = s.neve * d; if (q < .03) return;
    const r = Math.sin(s.t * 1.45) * 1.15;
    c.save(); c.globalAlpha *= lim(q * 2, 0, 1); c.beginPath(); c.moveTo(12, -33 - r); c.bezierCurveTo(17, -39 - 4 * q - r, 27, -41 - 4 * q - r, 34, -36 - 4 * q - r); c.bezierCurveTo(42, -36 - 3 * q - r, 50, -30 - 2 * q, 54, -20);
    c.bezierCurveTo(56, -16, 52, -13.5, 50, -17); c.bezierCurveTo(48, -20.5, 45, -19, 43, -22.5); c.bezierCurveTo(40.5, -27, 37, -22, 33.5, -25.5); c.bezierCurveTo(30, -29, 26, -24.5, 22, -28); c.bezierCurveTo(18, -31, 14, -28, 12, -33 - r); c.closePath();
    c.fillStyle = faixa(c, 0, -42, 0, -14, [0, '#ffffff'], [.55, '#eaf2ff'], [1, '#b9d0f0']); c.fill(); c.restore();
  }

  function desenha(c, s) {
    const d = lim(s.deit, 0, 1);
    c.save(); c.translate(0, -s.pulo);
    const a = s.amassa; c.scale(1 + a * .16, 1 - a * .18);
    if (s.treme) c.rotate(-s.treme * Math.sin(s.t * 46) * .07);
    rabo(c, s, d); corpo(c, s, d); neveCostas(c, s, d); cachecol(c, s, d);
    if (s.pataE > .02) patinha(c, mix(-9, -16, s.pataE), mix(-5, -37, s.pataE), .9 + .15 * s.pataE, -1);
    if (s.pataD > .02) patinha(c, mix(9, 16, s.pataD), mix(-5, -37, s.pataD), .9 + .15 * s.pataD, 1);
    cabeca(c, s, d);
    c.restore();
  }
  return { novo, passo, desenha };
})();
