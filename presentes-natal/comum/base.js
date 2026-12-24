/* Peças comuns aos três presentes: contas, telas de desenho, borrão e som. */
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const sai = (x, n = 3) => 1 - Math.pow(1 - lim(x), n);
const sorte = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
function semente(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function novaTela(w, h) {                       // tela fora da página, em pixels reais
  const k = document.createElement('canvas'); k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h));
  k.c = k.getContext('2d'); return k;
}
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };   // aparelhos antigos
function forma(c, d, cor, dentro) {             // preenche um contorno SVG e, se pedido, pinta só dentro dele
  const p = new Path2D(d); c.fillStyle = cor; c.fill(p);
  if (dentro) { c.save(); c.clip(p); dentro(c); c.restore(); }
}
const linear = (c, x0, y0, x1, y1, ...k) => { const g = c.createLinearGradient(x0, y0, x1, y1); k.forEach(([t, cor]) => g.addColorStop(t, cor)); return g; };
const radial = (c, x, y, r0, r1, ...k) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); k.forEach(([t, cor]) => g.addColorStop(t, cor)); return g; };
function bola(c, x, y, r, cor) { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function halo(c, x, y, r, cor, f = 1) {         // brilho macio: cor 'r,g,b'
  c.fillStyle = radial(c, x, y, 0, r, [0, `rgba(${cor},${f})`], [.22, `rgba(${cor},${f * .52})`], [.52, `rgba(${cor},${f * .15})`], [1, `rgba(${cor},0)`]); c.fillRect(x - r, y - r, r * 2, r * 2);
}
function borrado(w, h, raio, pinta) {           // desenha pequeno e amplia em dobras: borrão que funciona em qualquer navegador
  const f = Math.max(1, raio / 1.6); let k = novaTela(w / f, h / f); k.c.scale(k.width / w, k.height / h); pinta(k.c);
  while (k.width * 2 < w) { const m = novaTela(k.width * 2, k.height * 2); m.c.imageSmoothingQuality = 'high'; m.c.drawImage(k, 0, 0, m.width, m.height); k = m; }
  const o = novaTela(w, h); o.c.imageSmoothingQuality = 'high'; o.c.drawImage(k, 0, 0, o.width, o.height); return o;
}

/* ---------- som: tudo sintetizado, só começa quando a pessoa liga ---------- */
const Som = (() => {
  let a = null, mestre, sala, sopro, ligado = false, ini = 0, prox = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // "Noite Feliz" (Franz Gruber, 1818, domínio público): [nota, duração em colcheias] e o acorde de cada compasso
  const MEL = [[67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6], [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 12]];
  const ACO = 'CCCCGGCCFFCCFFCCGGCCCGCC', TOM = { C: [48, 55, 60], F: [53, 57, 60], G: [43, 55, 59] }, COL = .30, PAUTA = [];
  let fim = 0; for (const [n, d] of MEL) { PAUTA.push([fim * COL, n + 12, .15, 2.2, .12]); fim += d; }
  [...ACO].forEach((k, i) => TOM[k].forEach((n, j) => PAUTA.push([(i * 6 + j * 2) * COL, n + 12, j ? .035 : .055, 1.9, j * .12 - .25])));
  PAUTA.sort((p, q) => p[0] - q[0]); fim = fim * COL + 2.4;

  function prepara() {
    a = new (window.AudioContext || window.webkitAudioContext)();
    const comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(a.destination);
    mestre = a.createGain(); mestre.gain.value = 0; mestre.connect(comp);
    const n = Math.floor(a.sampleRate * 2.6), ir = a.createBuffer(2, n, a.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * t); d[i] = y * Math.pow(1 - t, 3.2); } }
    const conv = a.createConvolver(); conv.buffer = ir; sala = a.createGain(); sala.gain.value = .55; sala.connect(conv); conv.connect(mestre);
    const r = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const f = a.createBufferSource(), bp = a.createBiquadFilter(); f.buffer = r; f.loop = true; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .7;
    sopro = { g: a.createGain(), f: bp }; sopro.g.gain.value = 0; f.connect(bp); bp.connect(sopro.g); sopro.g.connect(mestre); sopro.g.connect(sala); f.start();
  }
  function nota(n, espera = 0, v = .2, dura = 1.7, pan = 0) {        // lâmina de caixinha de música
    if (!ligado) return;
    const t = a.currentTime + Math.max(0, espera), f = hz(n), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
    if (p.pan) p.pan.value = pan; g.connect(p); p.connect(mestre); p.connect(sala);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(v * .0008, t + dura);
    for (const [m, k] of [[1, 1], [2.002, .34], [3.01, .13], [5.43, .07]]) { const o = a.createOscillator(), q = a.createGain(); o.frequency.value = f * m; q.gain.setValueAtTime(k, t); q.gain.exponentialRampToValueAtTime(k * .01, t + dura / (.6 + m * .4)); o.connect(q); q.connect(g); o.start(t); o.stop(t + dura + .05); }
  }
  return {
    alterna() {
      if (!a) prepara(); ligado = !ligado; a.resume();
      mestre.gain.cancelScheduledValues(a.currentTime); mestre.gain.setTargetAtTime(ligado ? 1.3 : 0, a.currentTime, ligado ? .25 : .08);
      ini = a.currentTime + .6; prox = 0; return ligado;
    },
    pausa(p) { if (ligado) p ? a.suspend() : a.resume(); },
    quadro(agito) {                                                   // a cada quadro: vento da neve e as próximas notas da música
      if (!ligado) return; const t = a.currentTime;
      sopro.g.gain.setTargetAtTime(.005 + agito * .11, t, .08); sopro.f.frequency.setTargetAtTime(520 + agito * 1400, t, .1);
      while (ini + PAUTA[prox][0] < t + .5) { const [q, ...n] = PAUTA[prox]; nota(n[0], ini + q - t, n[1], n[2], n[3]); if (++prox === PAUTA.length) { prox = 0; ini += fim; } }
    },
    nota,
    sino(ns, passo = .09, v = .2) { ns.forEach((n, i) => nota(n, i * passo, v, 2.4, i % 2 ? .3 : -.3)); },
    guizo(v = .06) { for (let i = 0; i < 3; i++) nota(98 + Math.random() * 5, i * .035, v * (.6 + Math.random() * .4), .28, Math.random() - .5); },
    fofo(v = .3) {                                                    // pisada na neve
      if (!ligado) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(58, t + .11);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(mestre); o.start(t); o.stop(t + .18);
    }
  };
})();
