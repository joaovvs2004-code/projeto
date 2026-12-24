/* Pintura do globo. Medidas em unidades: o vidro tem raio 170 e centro em (0, 0); y cresce para baixo.
   Tudo é pintado uma vez, em cores de dia, e depois multiplicado pela luz da noite e pela luz de cada lâmpada.
   Assim, acender uma lâmpada é só somar a camada dela por cima. */
const RAIO = 170;
const NEVE = '#f4f8ff';

/* ---------- objetos ---------- */
function pintaCeu(c) {
  c.fillStyle = linear(c, 0, -175, 0, 80, [0, '#0e2257'], [.45, '#22458f'], [.8, '#4a76c4'], [1, '#86aee6']); c.fillRect(-180, -180, 360, 360);
  const r = semente(7);
  for (let i = 0; i < 46; i++) { const x = -165 + r() * 330, y = -165 + r() * 150; c.globalAlpha = .25 + r() * .6; bola(c, x, y, .35 + r() * .55, '#eaf2ff'); }
  c.globalAlpha = 1;
  const serra = (y, a, cor, s, pinhos) => {
    const q = semente(s); c.fillStyle = cor; c.beginPath(); c.moveTo(-185, 120); const alt = x => y + Math.sin(x * .021 + s) * a + Math.sin(x * .052 + s * 2) * a * .4;
    for (let x = -185; x <= 185; x += 6) c.lineTo(x, alt(x)); c.lineTo(185, 120); c.fill();
    for (let i = 0; i < pinhos; i++) { const x = -175 + q() * 350, h = 9 + q() * 13, b = alt(x) + 3; c.beginPath(); for (let k = 0; k < 4; k++) { const v = b - h * (k / 4), w = h * .30 * (1 - k / 4.6); c.moveTo(x - w, v); c.lineTo(x, v - h * .46); c.lineTo(x + w, v); } c.fill(); }
  };
  serra(26, 9, '#5f8bd0', 2, 0); serra(40, 6, '#4672ba', 5, 30); serra(51, 4, '#345da3', 9, 22);
  c.fillStyle = linear(c, 0, 20, 0, 70, [0, 'rgba(190,214,250,0)'], [1, 'rgba(190,214,250,.55)']); c.fillRect(-180, 20, 360, 50);
}

function pintaChao(c) {
  forma(c, 'M-185 62 C-150 50 -122 60 -84 63 C-34 67 8 54 58 58 C104 61 142 48 185 54 L185 185 L-185 185 Z', NEVE, c => {
    const dobra = (d, y0, y1, a) => { c.fillStyle = linear(c, 0, y0, 0, y1, [0, `rgba(150,172,214,${a})`], [1, 'rgba(150,172,214,0)']); c.fill(new Path2D(d)); };
    dobra('M-185 92 C-130 78 -60 92 -6 88 C48 84 96 96 185 80 L185 140 L-185 140 Z', 80, 122, .30);
    dobra('M-185 118 C-120 126 -70 108 -10 116 C60 125 110 108 185 116 L185 170 L-185 170 Z', 108, 150, .34);
    c.fillStyle = radial(c, -78, 78, 4, 60, [0, 'rgba(120,142,190,.42)'], [1, 'rgba(120,142,190,0)']); c.fillRect(-150, 60, 150, 40);
    c.fillStyle = radial(c, 92, 82, 4, 44, [0, 'rgba(120,142,190,.45)'], [1, 'rgba(120,142,190,0)']); c.fillRect(40, 60, 110, 40);
    // pegadas: ele saiu da casinha e foi esperar perto do poste
    const t = [[-30, 77], [-26, 81], [-31, 86], [-25, 90.5], [-28, 96], [-20, 99.5], [-20, 105.5], [-11, 107], [-8, 113]];
    t.forEach(([x, y], i) => { const e = .72 + i * .06; c.fillStyle = 'rgba(112,138,192,.78)'; c.beginPath(); c.ellipse(x, y, 2.2 * e, 1.5 * e, 0, 0, TAU); c.fill(); for (const [a, b] of [[-1.9, -1.7], [0, -2.4], [1.9, -1.7]]) { c.beginPath(); c.ellipse(x + a * e, y + b * e, .72 * e, .6 * e, 0, 0, TAU); c.fill(); } });
  });
}

function pintaCasa(c) {
  const toras = (x0, x1, y0, y1, passo, incl, esc) => { for (let y = y0; y < y1; y += passo) { c.lineWidth = 1; c.strokeStyle = `rgba(52,24,12,${esc})`; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y + incl * (y - y0) / (y1 - y0)); c.stroke(); c.lineWidth = .9; c.strokeStyle = 'rgba(255,206,150,.26)'; c.beginPath(); c.moveTo(x0, y + 1.5); c.lineTo(x1, y + 1.5 + incl * (y - y0) / (y1 - y0)); c.stroke(); } };
  // parede do lado e porta
  forma(c, 'M-57 76 L-57 20 L-5 18 L-5 69 Z', '#96552e', c => {
    toras(-5, -57, 21, 74, 6.1, 4, .5); c.fillStyle = linear(c, 0, 18, 0, 42, [0, 'rgba(36,14,6,.62)'], [1, 'rgba(36,14,6,0)']); c.fillRect(-60, 16, 60, 28); c.fillStyle = linear(c, -57, 0, -5, 0, [0, 'rgba(36,14,6,.05)'], [1, 'rgba(36,14,6,.34)']); c.fillRect(-60, 16, 60, 64);
  });
  forma(c, 'M-44 74.4 L-44 45 Q-44 33.4 -32 33.4 Q-20.4 33.4 -20.4 44 L-20.4 72 Z', '#efe1c6');
  forma(c, 'M-41.4 74 L-41.4 45.4 Q-41.4 36 -32 36 Q-23 36 -23 44.6 L-23 72.4 Z', '#2f6a55', c => {
    c.strokeStyle = 'rgba(10,36,28,.55)'; c.lineWidth = .8; for (const x of [-37.4, -32.2, -27.2]) { c.beginPath(); c.moveTo(x, 34); c.lineTo(x, 76); c.stroke(); }
    c.fillStyle = linear(c, -42, 0, -23, 0, [0, 'rgba(180,240,214,.22)'], [1, 'rgba(6,26,20,.35)']); c.fillRect(-42, 34, 20, 42);
  });
  c.lineWidth = 2.7; c.strokeStyle = '#3f8156'; c.beginPath(); c.arc(-32.2, 50.6, 4.7, 0, TAU); c.stroke(); c.lineWidth = .9; c.strokeStyle = '#8cc98d'; c.setLineDash([1.1, 1.7]); c.beginPath(); c.arc(-32.2, 50.6, 5.3, 0, TAU); c.stroke(); c.setLineDash([]);
  forma(c, 'M-32.2 55 C-35.4 52.4 -37 55 -35.8 57 C-34.6 58.2 -33 57 -32.2 55.8 C-31.4 57 -29.8 58.2 -28.6 57 C-27.4 55 -29 52.4 -32.2 55 Z', '#d9303a'); bola(c, -25.4, 58.4, .95, '#f4cf7c');
  // fachada
  forma(c, 'M-117 71 L-117 22 L-87 -17 L-57 20 L-57 76 Z', '#b9713f', c => {
    toras(-117, -57, -14, 74, 6.1, 4.2, .42); c.fillStyle = linear(c, -117, 0, -57, 0, [0, 'rgba(255,210,150,.12)'], [1, 'rgba(40,16,8,.12)']); c.fillRect(-120, -20, 66, 100);
    c.lineWidth = 15; c.strokeStyle = 'rgba(40,16,8,.26)'; c.beginPath(); c.moveTo(-121, 26); c.lineTo(-87, -18); c.lineTo(-54, 24); c.stroke();
  });
  c.fillStyle = '#8a4d2a'; c.fillRect(-59.4, 20, 4.4, 56); c.fillStyle = 'rgba(255,206,150,.35)'; c.fillRect(-59.4, 20, 1, 56);
  // janela redonda do sótão e janela grande
  bola(c, -87, 6, 7.6, '#efe1c6'); bola(c, -87, 6, 5.7, '#26407a'); c.strokeStyle = '#efe1c6'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-87, 0); c.lineTo(-87, 12); c.moveTo(-93, 6); c.lineTo(-81, 6); c.stroke();
  for (const x of [-113.4, -69.6]) { forma(c, `M${x} 28.5 h9 v32 h-9 Z`, '#3d7360', c => { c.strokeStyle = 'rgba(8,34,26,.5)'; c.lineWidth = .8; for (let y = 31; y < 60; y += 3.4) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 9, y); c.stroke(); } }); }
  forma(c, 'M-105.4 27 h36.8 v36 h-36.8 Z', '#f1e4ca'); c.fillStyle = 'rgba(80,44,20,.25)'; c.fillRect(-105.4, 27, 36.8, 1.4);
  for (const [x, y] of VIDROS) forma(c, `M${x} ${y} h14.6 v13.6 h-14.6 Z`, linear(c, x, y, x + 14, y + 14, [0, '#4c6fb4'], [.5, '#27437f'], [1, '#1c3266']));
  forma(c, 'M-108.4 61.4 h42.8 v4.4 h-42.8 Z', '#dcc9a6');
  forma(c, 'M-109.4 62.4 C-109.8 57.4 -104 56.6 -99 58 C-94 56.2 -90 58.6 -86 57.4 C-81 56 -77 58.2 -73 57 C-68 56 -64.2 57.6 -64.6 62.4 C-70 64.6 -78 62.6 -86 63.8 C-94 65 -102 62.6 -109.4 62.4 Z', NEVE, sombraNeve(56, 65));
  // telhado do lado, com neve gorda
  forma(c, 'M-87 -21 L-37 -22 L4 25 L-52 29 Z', '#6b3b26');
  c.lineCap = 'round'; c.lineWidth = 5.4; c.strokeStyle = '#70402a'; c.beginPath(); c.moveTo(-122, 28); c.lineTo(-87, -18.6); c.lineTo(-51.6, 27); c.stroke(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,206,150,.32)'; c.beginPath(); c.moveTo(-121, 30); c.lineTo(-87, -15.4); c.lineTo(-52, 29.6); c.stroke(); c.lineCap = 'butt';
  pintaPingentes(c, [[-46, 30, 6], [-39, 31.5, 9], [-31, 31, 5.5], [-22, 27, 8], [-14, 28, 5], [-5, 25, 6.5], [-117, 33, 6], [-111, 24, 5]]);
  forma(c, 'M-91 -26 C-85 -32.6 -74 -31.4 -62 -31.8 C-50 -32.4 -42 -31.8 -34 -30.6 C-24 -23 -3 4 7 19 C10.4 25 6.6 28.6 2 26.6 C-2.4 24.6 -5 30.6 -11 29.6 C-16.6 28.6 -16.6 25 -22 26.6 C-28 28.4 -28.6 34 -35 32.8 C-41 31.6 -40.4 28 -46 29.6 C-51 31 -55.4 31 -55.4 26.6 C-60 14 -76 -9 -91 -26 Z', NEVE, c => {
    c.fillStyle = linear(c, -60, -30, -26, 34, [0, 'rgba(150,176,222,0)'], [.62, 'rgba(150,176,222,.10)'], [1, 'rgba(112,142,200,.70)']); c.fillRect(-100, -40, 120, 80);
    c.fillStyle = linear(c, -91, 0, -66, -10, [0, 'rgba(118,146,204,.38)'], [1, 'rgba(118,146,204,0)']); c.fillRect(-100, -40, 60, 80);
    c.fillStyle = 'rgba(134,160,212,.34)'; for (const [x, y, rx] of [[-52, -6, 9], [-32, 6, 7], [-18, 14, 6]]) { c.beginPath(); c.ellipse(x, y, rx, 1.5, .1, 0, TAU); c.fill(); }
  });
  forma(c, 'M-86 -33 C-93 -33.4 -98 -25 -104 -16.6 C-114 -3 -123 12 -129.6 23 C-133 30 -127 35 -121 31.4 C-117 29 -117 24 -111 16 C-104 6 -96 -5 -88.6 -14.6 C-83.6 -21 -79.6 -32.6 -86 -33 Z', NEVE, c => { c.fillStyle = linear(c, -118, -10, -102, 6, [0, 'rgba(112,142,200,0)'], [.55, 'rgba(112,142,200,.12)'], [1, 'rgba(112,142,200,.68)']); c.fillRect(-140, -40, 70, 80); });
  // chaminé de pedra
  forma(c, 'M-33 4 L-33 -40 L-13 -40 L-13 12 Z', '#a39c94', c => {
    const r = semente(3); for (let l = 0, y = -40; y < 14; y += 5.6, l++) for (let x = -36 - (l % 2) * 3.6; x < -10; x += 7.4) { c.fillStyle = ['#b0a89e', '#978f88', '#a79a8a', '#8c8785'][Math.floor(r() * 4)]; c.beginPath(); c.roundRect(x + .5, y + .5, 6.5, 4.7, 1.3); c.fill(); }
    c.fillStyle = linear(c, -33, 0, -13, 0, [0, 'rgba(255,255,255,.18)'], [.4, 'rgba(30,26,40,0)'], [1, 'rgba(30,26,40,.52)']); c.fillRect(-34, -41, 22, 56);
  });
  forma(c, 'M-35.6 -44.6 h25.2 v5.6 h-25.2 Z', '#b9b1a6'); c.fillStyle = 'rgba(30,26,40,.32)'; c.fillRect(-35.6, -40.4, 25.2, 1.5);
  forma(c, 'M-28.6 -44 L-27.4 -54 L-18.6 -54 L-17.4 -44 Z', '#bf6b43', c => { c.fillStyle = linear(c, -28, 0, -18, 0, [0, 'rgba(255,220,190,.35)'], [1, 'rgba(50,16,8,.5)']); c.fillRect(-30, -56, 14, 14); });
  c.fillStyle = '#2a1512'; c.beginPath(); c.ellipse(-23, -54, 4.4, 1.4, 0, 0, TAU); c.fill();
  forma(c, 'M-36.6 -42.6 C-37.4 -48.6 -32 -49.4 -28.4 -47.4 C-26 -46 -20 -46 -17.6 -47.4 C-13.6 -49.2 -8.8 -48 -9.4 -42.6 C-13 -41 -18 -42.8 -23 -41.8 C-28 -41 -32 -42.6 -36.6 -42.6 Z', NEVE, sombraNeve(-49, -41));
  forma(c, 'M-37 2 C-33 -4 -27 1 -22 4 C-17 7 -11 7 -8.6 13 C-13 18 -22 15 -28 11 C-33 8 -38 7 -37 2 Z', NEVE, sombraNeve(-3, 17));
  // neve encostada na casa
  forma(c, 'M-124 74 C-122 66 -112 68 -104 70 C-94 72.6 -86 69 -76 72.4 C-68 75 -62 73 -56 77 C-50 74 -47 74.6 -44 77 C-40 82 -60 84 -80 82 C-100 81 -122 80 -124 74 Z', NEVE, sombraNeve(68, 84));
  forma(c, 'M-21 73 C-18 67 -10 67 -4 66.6 C2 66.6 5 70 4 73 C0 77 -16 78 -21 73 Z', NEVE, sombraNeve(66, 78));
}
const VIDROS = [[-102.6, 29.6], [-86, 29.6], [-102.6, 45.4], [-86, 45.4]];
const sombraNeve = (y0, y1) => c => { c.fillStyle = linear(c, 0, y0, 0, y1, [0, 'rgba(120,148,204,0)'], [.45, 'rgba(120,148,204,.10)'], [1, 'rgba(104,134,196,.62)']); c.fillRect(-200, y0 - 6, 400, y1 - y0 + 12); };
function pintaPingentes(c, L) { for (const [x, y, h] of L) forma(c, `M${x - 1.5} ${y} L${x + 1.5} ${y} L${x + .1} ${y + h} Z`, linear(c, 0, y, 0, y + h, [0, '#e6f0ff'], [1, 'rgba(190,214,255,.7)'])); }

/* árvore: saias de galhos, neve nas pontas e fio de luzinhas */
const ARV = { x: 94, base: 79, alt: 132 }, LUZES = [];
(() => { const r = semente(21), cor = ['255,214,130', '255,120,92', '120,220,190', '255,182,92', '150,196,255', '255,150,170'];
  for (let k = 0, n = 0; k < 6; k++) { const y = ARV.base - 17 - k * 18.6, w = 40 * (1 - k / 6.7), q = Math.max(2, Math.round(w / 6.6)); for (let i = 0; i <= q; i++) { const u = i / q * 2 - 1; LUZES.push({ x: ARV.x + u * w * .86, y: y + (1 - u * u) * 6.4 - Math.abs(u) * 1.5 + (r() - .5) * 1.6, cor: cor[n++ % cor.length], f: r() * TAU, v: 1.4 + r() * 1.6, r: 1.55 + r() * .35 }); } } })();
function pintaArvore(c) {
  const r = semente(5), { x, base } = ARV;
  forma(c, `M${x - 5} ${base + 3} L${x - 3.6} ${base - 14} L${x + 3.6} ${base - 14} L${x + 5} ${base + 3} Z`, linear(c, x - 5, 0, x + 5, 0, [0, '#8a5a38'], [1, '#4a2b1a']));
  for (let k = 0; k < 7; k++) {
    const y = base - 6 - k * 17.4, w = 46 * (1 - k / 7.5), h = 34 - k * 1.7, n = Math.max(3, Math.round(w / 5.4)), p = [], pt = [];
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, q = x + u * w, v = y - Math.abs(u) * 3 - (1 - u * u) * 1.2 + r() * 2; pt.push([q, v]); }
    p.push(`M${x} ${y - h}`); p.push(`C${x - w * .18} ${y - h * .62} ${x - w * .62} ${y - h * .26} ${pt[0][0]} ${pt[0][1]}`);
    for (let i = 1; i <= n; i++) { const [a, b] = pt[i - 1], [d, e] = pt[i]; p.push(`Q${a + (d - a) * .34} ${Math.min(b, e) - 1.6} ${(a + d) / 2} ${Math.min(b, e) - 3.6} Q${a + (d - a) * .8} ${Math.min(b, e) - 1} ${d} ${e}`); }
    p.push(`C${x + w * .62} ${y - h * .26} ${x + w * .18} ${y - h * .62} ${x} ${y - h} Z`);
    forma(c, p.join(' '), linear(c, x - w, y - h * .4, x + w, y, [0, '#5fa678'], [.42, '#37795a'], [1, '#1d4c3d']), c => {
      c.fillStyle = linear(c, 0, y - h, 0, y, [0, 'rgba(6,30,24,.58)'], [.42, 'rgba(6,30,24,0)'], [.8, 'rgba(6,30,24,0)'], [1, 'rgba(6,30,24,.38)']); c.fillRect(x - 60, y - h, 120, h + 6);
      c.lineWidth = .8; for (let i = 0; i < w * 1.5; i++) { const u = r() * 2 - 1, v = r(), q = x + u * w * (.2 + v * .8), z = y - h * (1 - v) * .8; c.strokeStyle = r() < .5 ? 'rgba(160,220,176,.32)' : 'rgba(8,38,30,.38)'; c.beginPath(); c.moveTo(q, z); c.lineTo(q + u * 3.4, z + 3.6); c.stroke(); }
    });
    pt.forEach(([a, b], i) => { if (i % 2 && r() < .35) return; const e = (1.9 + r() * 1.9) * (1 - k * .06), u = (a - x) / w; c.save(); c.translate(a - u * 4.4, b - 4.6 - Math.abs(u) * .6); c.rotate(u * .42); c.beginPath(); c.ellipse(0, 0, e * 2.1, e * .98, 0, 0, TAU); c.fillStyle = linear(c, 0, -e, 0, e, [0, '#ffffff'], [.55, NEVE], [1, '#a6bde8']); c.fill(); c.restore(); });
  }
  forma(c, `M${x - 3.4} ${base - 128} C${x - 3} ${base - 137} ${x + 3} ${base - 137} ${x + 3.4} ${base - 128} C${x + 1} ${base - 125.6} ${x - 1} ${base - 126.6} ${x - 3.4} ${base - 128} Z`, NEVE);
  for (let k = 0, i = 0; k < 6; k++) { const w = 40 * (1 - k / 6.7), q = Math.max(2, Math.round(w / 6.6)); c.strokeStyle = 'rgba(12,28,30,.8)'; c.lineWidth = .7; c.beginPath(); for (let j = 0; j <= q; j++, i++) j ? c.lineTo(LUZES[i].x, LUZES[i].y - 1.3) : c.moveTo(LUZES[i].x, LUZES[i].y - 1.3); c.stroke(); }
  for (const l of LUZES) { bola(c, l.x, l.y, l.r, `rgb(${l.cor.split(',').map(v => Math.round(v * .55 + 40)).join()})`); bola(c, l.x - .5, l.y - .5, .5, 'rgba(255,255,255,.75)'); }
  forma(c, `M${x - 24} ${base + 3} C${x - 18} ${base - 3} ${x - 8} ${base - 3.4} ${x} ${base - 2} C${x + 10} ${base - 4} ${x + 20} ${base - 1} ${x + 25} ${base + 3} C${x + 16} ${base + 8} ${x - 14} ${base + 8} ${x - 24} ${base + 3} Z`, NEVE, sombraNeve(base - 4, base + 9));
}

const POSTE = { x: 35, base: 90, topo: -4 };
function pintaPoste(c) {
  const { x, base, topo } = POSTE, ferro = (a, b) => linear(c, a, 0, b, 0, [0, '#5f6b84'], [.28, '#aab6cf'], [.5, '#4a546c'], [1, '#232a3c']);
  forma(c, `M${x - 2.1} ${topo - 4} h4.2 V${base} h-4.2 Z`, ferro(x - 2.1, x + 2.1));
  for (const [y, w, h] of [[topo + 1, 4.4, 2.6], [topo + 7, 3.4, 1.8], [40, 3.4, 2.2], [66, 4, 2.4]]) { c.fillStyle = ferro(x - w, x + w); c.beginPath(); c.roundRect(x - w, y, w * 2, h, 1); c.fill(); }
  forma(c, `M${x - 7.4} ${base + 1} L${x - 5} ${base - 11} L${x + 5} ${base - 11} L${x + 7.4} ${base + 1} Z`, ferro(x - 7, x + 7));
  // lanterna
  forma(c, `M${x - 7.6} ${topo - 4} L${x - 10.6} ${topo - 28} L${x + 10.6} ${topo - 28} L${x + 7.6} ${topo - 4} Z`, linear(c, x - 10, topo - 28, x + 8, topo - 4, [0, '#5d7fc0'], [.5, '#2c4a87'], [1, '#1e3569']));
  c.strokeStyle = '#2b344a'; c.lineWidth = 1.7; c.stroke(new Path2D(`M${x - 7.6} ${topo - 4} L${x - 10.6} ${topo - 28} M${x + 7.6} ${topo - 4} L${x + 10.6} ${topo - 28} M${x} ${topo - 4} V${topo - 28}`));
  forma(c, `M${x - 9.4} ${topo - 5} h18.8 v3 h-18.8 Z`, ferro(x - 9, x + 9));
  forma(c, `M${x - 13.4} ${topo - 27.4} L${x - 4} ${topo - 38} h8 L${x + 13.4} ${topo - 27.4} Z`, ferro(x - 13, x + 13)); bola(c, x, topo - 41, 2.2, '#8793ad');
  forma(c, `M${x - 13.8} ${topo - 28} C${x - 13} ${topo - 34} ${x - 7} ${topo - 41} ${x} ${topo - 41} C${x + 7} ${topo - 41} ${x + 13} ${topo - 34} ${x + 13.8} ${topo - 28} C${x + 9} ${topo - 26.6} ${x + 7} ${topo - 31} ${x + 2} ${topo - 29.4} C${x - 3} ${topo - 28} ${x - 6} ${topo - 32} ${x - 13.8} ${topo - 28} Z`, NEVE, sombraNeve(topo - 41, topo - 27));
  // laço de fita
  forma(c, `M${x} ${topo + 14} C${x - 9} ${topo + 6} ${x - 15} ${topo + 12} ${x - 11} ${topo + 18} C${x - 8} ${topo + 21} ${x - 3} ${topo + 18} ${x} ${topo + 15} C${x + 3} ${topo + 18} ${x + 8} ${topo + 21} ${x + 11} ${topo + 18} C${x + 15} ${topo + 12} ${x + 9} ${topo + 6} ${x} ${topo + 14} Z`, linear(c, 0, topo + 7, 0, topo + 21, [0, '#f05a58'], [1, '#a5162a']));
  forma(c, `M${x - .5} ${topo + 15} L${x - 7} ${topo + 32} L${x - 3.6} ${topo + 30.4} L${x - 2} ${topo + 33.4} L${x + 1} ${topo + 16} L${x + 3} ${topo + 32} L${x + 5.6} ${topo + 29.6} L${x + 8} ${topo + 31} L${x + 1.6} ${topo + 15} Z`, '#bd1f31'); bola(c, x, topo + 15, 2.5, '#e2383f');
  forma(c, `M${x - 15} ${base + 2} C${x - 11} ${base - 5} ${x - 5} ${base - 4} ${x} ${base - 3.4} C${x + 6} ${base - 5} ${x + 12} ${base - 3} ${x + 15} ${base + 2} C${x + 8} ${base + 6} ${x - 9} ${base + 6} ${x - 15} ${base + 2} Z`, NEVE, sombraNeve(base - 5, base + 7));
}
function pintaFrente(c) {
  forma(c, 'M-185 118 C-150 112 -122 128 -88 131 C-50 135 -24 131 10 134 C52 137 84 128 118 127 C146 126 166 112 185 116 L185 185 L-185 185 Z', NEVE, c => {
    c.fillStyle = linear(c, 0, 118, 0, 168, [0, 'rgba(120,148,204,0)'], [1, 'rgba(84,112,178,.78)']); c.fillRect(-185, 110, 370, 75);
  });
}

/* ---------- vidro e madeira, calculados ponto a ponto ---------- */
function pintaVidro(S, esc) {
  const k = novaTela(S, S), im = k.c.createImageData(k.width, k.height), d = im.data, m = S / 2, raio = RAIO * esc, gr = Math.PI / 180;
  const arco = (r, a, r0, larg, a0, meia) => { let u = a - a0 * gr; u -= TAU * Math.round(u / TAU); const f = 1 - Math.abs(u) / (meia * gr); return f <= 0 ? 0 : suave(1, .25, Math.abs(r - r0) / (larg * Math.sqrt(f))) * suave(0, .5, f); };
  for (let j = 0, q = 0; j < k.height; j++) for (let i = 0; i < k.width; i++, q += 4) {
    const x = (i + .5 - m) / raio, y = (j + .5 - m) / raio, r2 = x * x + y * y; if (r2 > 1.03) continue;
    const r = Math.sqrt(r2), z = Math.sqrt(Math.max(0, 1 - r2)), borda = lim((1 - r) * raio + .5), a = Math.atan2(y, x), fr = Math.pow(1 - z, 4);
    const lat = Math.asin(lim(y, -1, 1)), lon = Math.atan2(x, z);
    // janela refletida: retângulo na esfera, com quatro vidros
    const p = lon + 1.00 + (lat + .36) * .12, v = lat + .34, dentro = suave(.170, .146, Math.abs(p)) * suave(.150, .130, Math.abs(v)) * suave(.004, .016, Math.abs(p)) * suave(.004, .014, Math.abs(v)), jan = dentro * (.30 + .30 * suave(.15, -.15, v));
    const alto = arco(r, a, .905, .034, 232, 46) * .52, fio = arco(r, a, .955, .010, 212, 78) * .34, baixo = arco(r, a, .925, .026, 40, 34) * .24, chao = suave(.45, 1, y) * fr * .55;
    const luar = fr * (.16 + .26 * suave(.4, -1.2, x + y));
    const L = jan + alto + fio, R = L * .93 + luar * .62 + baixo * .80 + chao * .58, G = L * .97 + luar * .80 + baixo * .90 + chao * .74, B = L + luar + baixo + chao * .98;
    const escuro = suave(.72, 1, r) * .34 + suave(.93, 1, r) * .40, al = lim(escuro + Math.max(R, G, B) * (1 - escuro)), ce = escuro / Math.max(al, 1e-4), n = Math.max(al, 1e-4);
    d[q] = lim(R / n + .018 * ce) * 255; d[q + 1] = lim(G / n + .045 * ce) * 255; d[q + 2] = lim(B / n + .140 * ce) * 255; d[q + 3] = al * borda * 255;
  }
  k.c.putImageData(im, 0, 0); return k;
}
const PERFIL = [[126, 111], [131, 114.5], [137, 115.5], [142, 114], [144, 110], [150, 110.5], [156, 115], [166, 121], [178, 126], [190, 130], [197, 131], [200, 127], [204, 128], [208, 135], [215, 138.5], [222, 138], [227, 134]];
function pintaMadeira(w, h, esc, quente) {      // torneada; quente = só a luz que desce do globo
  const k = novaTela(w, h), im = k.c.createImageData(k.width, k.height), d = im.data, y0 = 118, r = semente(12), B = 11;
  const T = 64, ru = new Float32Array(T * T).map(() => r()), v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = t => t * t * (3 - 2 * t), g = (a, b) => ru[((a % T + T) % T) + ((b % T + T) % T) * T]; return mix(mix(g(xi, yi), g(xi + 1, yi), s(fx)), mix(g(xi, yi + 1), g(xi + 1, yi + 1), s(fx)), s(fy)); };
  const raio = y => { if (y <= PERFIL[0][0]) return PERFIL[0][1]; for (let i = 1; i < PERFIL.length; i++) if (y < PERFIL[i][0]) { const [a, b] = PERFIL[i - 1], [c, e] = PERFIL[i], t = (y - a) / (c - a); return mix(b, e, t * t * (3 - 2 * t)); } return PERFIL[PERFIL.length - 1][1]; };
  for (let j = 0, q = 0; j < k.height; j++) for (let i = 0; i < k.width; i++, q += 4) {
    const x = (i + .5 - k.width / 2) / esc, y = (j + .5) / esc + y0; let s = y;
    for (let n = 0; n < 4; n++) { const u = x / raio(s); s = y - B * Math.sqrt(Math.max(0, 1 - u * u)); }
    if (s < 126 || s > 227) continue;
    const R = raio(s), u = x / R; if (Math.abs(u) >= 1) continue;
    const a = lim((1 - Math.abs(u)) * R * esc) * lim((227 - s) * esc) * lim((s - 126) * esc), dr = (raio(s + .8) - raio(s - .8)) / 1.6, nz0 = Math.sqrt(1 - u * u), L = Math.hypot(1, dr), nx = u / L, ny = -dr / L, nz = nz0 / L;
    const an = Math.asin(u), metal = s < 143.5;
    if (quente) {                               // luz quente: topo dos frisos e parte de cima
      const g = Math.max(0, -ny) * 1.0 + suave(160, 128, s) * .22, f = (metal ? .95 : .50) * g * (.35 + .65 * nz0); d[q] = lim(f * 1.0) * 255; d[q + 1] = lim(f * .62) * 255; d[q + 2] = lim(f * .24) * 255; d[q + 3] = a * 255; continue;
    }
    const dif = lim(-nx * .46 - ny * .52 + nz * .56), rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
    const fri = suave(.55, .0, Math.abs(rx + .52)) * suave(.62, .05, Math.abs(ry + .05)), oc = 1 - .62 * Math.exp(-((s - 145.5) ** 2) / 9) - .52 * Math.exp(-((s - 200.6) ** 2) / 6) - .25 * suave(214, 227, s);
    let cr, cg, cb;
    if (metal) {                                // aro de latão
      const e = .20 + .95 * suave(.35, -.75, rx) * suave(-.9, .3, rz) + .85 * Math.exp(-((rx + .60) ** 2) / .012) + .35 * Math.exp(-((rx - .66) ** 2) / .02); cr = .92 * e; cg = .72 * e; cb = .40 * e;
    } else {                                    // nogueira encerada
      const g = v(an * 5 + 3, s * .55) * .55 + v(an * 11, s * 1.7 + 9) * .30 + v(an * 26, s * 4.2) * .15, veio = Math.pow(Math.abs(Math.sin((s * .20 + g * 4.6 + an * .5) * 3.1)), .6);
      const t = .38 + .62 * veio * (.65 + .5 * g); cr = mix(.19, .60, t); cg = mix(.082, .315, t); cb = mix(.045, .155, t); const f = (.26 + 1.0 * dif) * oc; cr = cr * f + fri * .20; cg = cg * f + fri * .24; cb = cb * f + fri * .34;
      const ponto = Math.abs(s - 185) < 3.2 ? suave(1.5, .9, Math.hypot(((an * R + 400) % 13) - 6.5, s - 185)) : 0; cr = mix(cr, .84 * f + .06, ponto * .8); cg = mix(cg, .66 * f + .05, ponto * .8); cb = mix(cb, .36 * f + .05, ponto * .8);  // tachinhas de latão
    }
    const N = [.70, .80, 1.12]; d[q] = lim(cr * N[0] * 1.15) * 255; d[q + 1] = lim(cg * N[1] * 1.15) * 255; d[q + 2] = lim(cb * N[2] * 1.15) * 255; d[q + 3] = a * 255;
  }
  k.c.putImageData(im, 0, 0); return k;
}

/* ---------- monta todas as camadas do globo ---------- */
function montaGlobo(esc) {                      // esc = pixels reais por unidade
  const S = Math.ceil((RAIO * 2 + 4) * esc), nova = () => { const k = novaTela(S, S); k.c.setTransform(esc, 0, 0, esc, S / 2, S / 2); return k; };
  const so = (k, modo, f) => { k.c.save(); k.c.globalCompositeOperation = modo; f(k.c); k.c.restore(); }, tudo = (c, k) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(k, 0, 0); c.restore(); };
  const macio = (f, raio = 9) => borrado(S, S, raio * esc, c => { c.translate(S / 2, S / 2); c.scale(esc, esc); f(c); });
  const ceu = nova(); pintaCeu(ceu.c);
  const cor = nova(); pintaChao(cor.c); pintaCasa(cor.c); pintaArvore(cor.c); pintaPoste(cor.c);
  const fre = nova(); pintaFrente(fre.c);
  // luz da lua: vem de cima, da esquerda; as sombras correm para a direita
  const lua = c => { c.fillStyle = linear(c, -150, -120, 150, 150, [0, '#8caaea'], [.45, '#6484cc'], [1, '#3f5ba4']); c.fillRect(-190, -190, 380, 380); };
  const sombras = macio(c => { c.fillStyle = 'rgba(34,54,118,.62)'; c.fill(new Path2D('M-60 80 L-4 72 L44 84 L30 96 L-30 92 Z')); c.fill(new Path2D('M74 84 L118 80 L170 92 L150 104 L104 96 Z')); c.fillStyle = 'rgba(34,54,118,.5)'; c.fill(new Path2D('M36 92 L42 90 L104 112 L98 116 Z')); }, 4.5);
  const meio = nova(); tudo(meio.c, cor); so(meio, 'multiply', lua); so(meio, 'destination-in', c => tudo(c, cor)); so(meio, 'source-atop', c => { c.globalAlpha = .62; tudo(c, sombras); });
  so(fre, 'multiply', c => { c.fillStyle = linear(c, 0, 112, 0, 170, [0, '#7f9ee2'], [1, '#3b559c']); c.fillRect(-190, 100, 380, 90); }); { const m = nova(); pintaFrente(m.c); so(fre, 'destination-in', c => tudo(c, m)); }
  // cada lâmpada: as cores do dia tingidas pela luz, visíveis só onde ela alcança, e por cima o que brilha sozinho
  const lampada = (tom, alcance, brilho) => {
    const m = nova(); alcance(m.c); const k = nova(); tudo(k.c, cor); so(k, 'multiply', c => { c.fillStyle = tom; c.fillRect(-190, -190, 380, 380); });
    so(k, 'destination-in', c => tudo(c, cor)); so(k, 'destination-in', c => tudo(c, m)); brilho(k.c); return k;
  };
  const B = '255,255,255', T = POSTE.topo;
  const chaoJanela = macio(c => { c.fillStyle = `rgba(${B},.95)`; c.fill(new Path2D('M-103 80 L-71 82 L-50 132 L-122 126 Z')); c.fillStyle = `rgba(${B},.45)`; c.fill(new Path2D('M-44 78 L-21 76 L-6 94 L-42 98 Z')); }, 7);
  const janela = lampada('#ffc070', c => { tudo(c, chaoJanela); halo(c, -87, 47, 50, B, .72); halo(c, -87, 6, 24, B, .7); halo(c, -87, 80, 52, B, .34); halo(c, -30, 56, 30, B, .22); }, c => {
    for (const [x, y] of VIDROS) { c.fillStyle = linear(c, 0, 29, 0, 60, [0, '#ffe596'], [.6, '#ffc25a'], [1, '#f39434']); c.fillRect(x, y, 14.6, 13.6); }
    c.save(); c.beginPath(); for (const [x, y] of VIDROS) c.rect(x, y, 14.6, 13.6); c.clip();                      // cortina, vela e um pinheirinho lá dentro
    c.fillStyle = 'rgba(206,92,40,.55)'; c.beginPath(); c.moveTo(-104, 28); c.quadraticCurveTo(-97, 44, -103.6, 60); c.lineTo(-106, 60); c.lineTo(-106, 28); c.moveTo(-70, 28); c.quadraticCurveTo(-77, 44, -70.4, 60); c.lineTo(-68, 60); c.lineTo(-68, 28); c.fill();
    c.fillStyle = 'rgba(122,56,22,.82)'; for (const [y, w] of [[59.4, 7], [54.6, 5.4], [50, 3.6]]) { c.beginPath(); c.moveTo(-79.6 - w, y); c.lineTo(-79.6, y - 9); c.lineTo(-79.6 + w, y); c.fill(); }
    c.fillRect(-97.2, 52, 3, 8); c.restore(); halo(c, -95.7, 49.8, 4.5, '255,250,214', 1);
    bola(c, -87, 6, 5.7, '#ffcb68'); c.strokeStyle = '#7d4820'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-87, 0); c.lineTo(-87, 12); c.moveTo(-93, 6); c.lineTo(-81, 6); c.stroke();
    halo(c, -87, 46, 58, '255,176,84', .30); halo(c, -87, 6, 20, '255,184,96', .42);
  });
  const chamine = lampada('#ff9a5c', c => { halo(c, -23, -54, 48, B, .9); halo(c, -23, -46, 22, B, .8); }, c => {
    c.fillStyle = '#ffe2a0'; c.beginPath(); c.ellipse(-23, -54, 4.2, 1.35, 0, 0, TAU); c.fill(); halo(c, -23, -56, 12, '255,176,84', .95); halo(c, -23, -60, 32, '255,128,58', .36);
  });
  const arvore = lampada('#ffd49a', c => { for (const l of LUZES) halo(c, l.x, l.y, 13, B, .55); halo(c, ARV.x, 92, 54, B, .55); halo(c, ARV.x, 24, 70, B, .26); }, c => {
    halo(c, ARV.x, 14, 78, '255,186,112', .16); for (const l of LUZES) { halo(c, l.x, l.y, 7.6, l.cor, .78); bola(c, l.x, l.y, l.r, `rgb(${l.cor})`); bola(c, l.x - .2, l.y - .2, l.r * .48, 'rgba(255,255,255,.92)'); }
  });
  const chaoPoste = macio(c => { c.fillStyle = `rgba(${B},.98)`; c.beginPath(); c.ellipse(34, 103, 60, 19, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(${B},.42)`; c.beginPath(); c.ellipse(34, 100, 100, 30, 0, 0, TAU); c.fill(); }, 9), cone = macio(c => { c.fillStyle = 'rgba(255,200,124,.20)'; c.fill(new Path2D('M27 -8 L43 -8 L98 110 L-30 110 Z')); }, 8);
  const poste = lampada('#ffd290', c => { tudo(c, chaoPoste); halo(c, 35, T - 15, 92, B, .52); halo(c, 35, T + 6, 30, B, .8); }, c => {
    tudo(c, cone); forma(c, `M28.2 ${T - 5} L25.4 ${T - 27} L44.6 ${T - 27} L41.8 ${T - 5} Z`, linear(c, 0, T - 28, 0, T - 4, [0, '#ffce78'], [.6, '#fff4cc'], [1, '#ffd284'])); c.strokeStyle = '#6a4a2c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(35, T - 5); c.lineTo(35, T - 27); c.stroke();
    halo(c, 35, T - 15, 24, '255,226,160', .80); halo(c, 35, T - 15, 66, '255,190,108', .34);
  });
  return { S, esc, ceu, meio, frente: fre, luz: [janela, chamine, arvore, poste], vidro: pintaVidro(S, esc), topo: silhueta(cor, S, esc) };
}
function silhueta(k, S, esc) {                  // altura de pouso da neve em cada coluna (telhado, galhos, lanterna)
  const d = k.c.getImageData(0, 0, S, S).data, t = new Float32Array(341).fill(999);
  for (let i = 0; i <= 340; i++) { const x = Math.round(S / 2 + (i - 170) * esc); if (x < 0 || x >= S) continue; for (let y = 0; y < S; y++) if (d[(y * S + x) * 4 + 3] > 200) { t[i] = (y - S / 2) / esc; break; } }
  return t;
}

/* ---------- lado de fora: noite, vila distante e neve onde a base apoia ---------- */
function pintaFora(W, H, D, g) {                // g = { cx, cy, u, chao }
  const k = novaTela(W * D, H * D), c = k.c; c.scale(D, D); const hz = g.chao - 74 * g.u, r = semente(4);
  c.fillStyle = linear(c, 0, 0, 0, hz + 40, [0, '#050d28'], [.38, '#0e2156'], [.75, '#24478f'], [1, '#4a74bd']); c.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) { const y = Math.pow(r(), 1.4) * hz * .95; c.globalAlpha = .18 + r() * .62 * (1 - y / hz * .7); bola(c, r() * W, y, .4 + r() * .8, '#e8f0ff'); } c.globalAlpha = 1;
  const lx = W / 2 - Math.min(W * .17, 250), ly = Math.max(46, (g.cy - g.u * RAIO) * .46), lr = Math.min(19, W * .05);        // lua
  halo(c, lx, ly, lr * 8.5, '160,190,255', .34); bola(c, lx, ly, lr, '#fffbea'); c.save(); c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.clip(); c.fillStyle = 'rgba(196,190,184,.30)'; for (const [a, b, q] of [[-.35, -.2, .3], [.25, .1, .36], [-.1, .5, .22], [.42, -.45, .16]]) { c.beginPath(); c.arc(lx + a * lr, ly + b * lr, q * lr, 0, TAU); c.fill(); } c.fillStyle = radial(c, lx - lr * .4, ly - lr * .4, lr * .2, lr * 1.7, [0, 'rgba(255,255,255,.35)'], [1, 'rgba(150,160,200,.26)']); c.fillRect(lx - lr, ly - lr, lr * 2, lr * 2); c.restore();
  const longe = borrado(W * D, H * D, 5 * D, c => {
    c.scale(D, D); const serra = (y, a, cor, s, n, alt) => { const q = semente(s); c.fillStyle = cor; c.beginPath(); c.moveTo(-20, H); const f = x => y + Math.sin(x * .011 + s) * a + Math.sin(x * .031 + s * 3) * a * .35; for (let x = -20; x <= W + 20; x += 12) c.lineTo(x, f(x)); c.lineTo(W + 20, H); c.fill(); for (let i = 0; i < n; i++) { const x = q() * W, h = alt * (.6 + q() * .7), b = f(x) + 6; c.beginPath(); c.moveTo(x - h * .24, b); c.lineTo(x, b - h); c.lineTo(x + h * .24, b); c.fill(); } };
    serra(hz - 34, 16, '#3862ab', 1, 0, 0); serra(hz - 10, 8, '#22458a', 4, W / 9, 34); serra(hz + 14, 6, '#18356f', 8, W / 13, 46);
  }); c.drawImage(longe, 0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter';                              // luzes da vila, fora de foco
  for (let i = 0; i < Math.max(12, W / 34); i++) { const x = r() * W, y = hz - 6 + r() * 26, q = 3.5 + r() * 7.5, cor = ['255,176,92', '255,206,140', '255,140,84'][i % 3]; c.fillStyle = radial(c, x, y, 0, q, [0, `rgba(${cor},.30)`], [.78, `rgba(${cor},.42)`], [1, `rgba(${cor},0)`]); c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); } c.restore();
  // banco de neve
  const y0 = g.chao - 34 * g.u; c.beginPath(); c.moveTo(-5, y0 + 6); c.bezierCurveTo(W * .2, y0 - 14, W * .34, y0 + 4, W * .5, y0 - 2); c.bezierCurveTo(W * .68, y0 - 9, W * .82, y0 + 10, W + 5, y0 - 6); c.lineTo(W + 5, H + 5); c.lineTo(-5, H + 5); c.closePath();
  c.fillStyle = linear(c, 0, y0 - 12, 0, H, [0, '#93b0ea'], [.10, '#6d8fd4'], [.40, '#34569f'], [.78, '#152c66'], [1, '#0c1d49']); c.fill(); c.save(); c.clip();
  const h = H - y0, ondas = borrado(W * D, H * D, 2.6 * D, c => {                // dunas: crista clara de lua que se apaga descendo
    c.scale(D, D); const duna = (y, a, b, m, luz) => {
      const cr = [[-20, y + a], [W * .5, y + b], [W + 20, y + m]]; c.beginPath(); c.moveTo(...cr[0]); c.bezierCurveTo(W * .18, y + a - 6, W * .30, y + b + (b - a) * .25, ...cr[1]); c.bezierCurveTo(W * .70, y + b - (b - a) * .25, W * .84, y + m + 4, ...cr[2]); c.lineTo(W + 20, H + 30); c.lineTo(-20, H + 30); c.closePath();
      const topo = y + Math.min(a, b, m); c.fillStyle = linear(c, 0, topo - 10, 0, topo + h * .40, [0, `rgba(134,166,230,${luz})`], [.22, `rgba(92,126,202,${luz})`], [1, `rgba(28,52,122,${luz})`]); c.fill();
    };
    duna(y0 + h * .34, -8, 12, -16, .80); duna(y0 + h * .56, 16, -6, 10, .82); duna(y0 + h * .80, -12, 12, -4, .85);
  }); c.drawImage(ondas, 0, 0, W, H);
  // patinhas na neve: ele veio de longe até o globo
  const passos = 9, xa = Math.min(W + 6, g.cx + 236 * g.u), ya = g.chao + (H - g.chao) * .92, xb = g.cx + 96 * g.u, yb = g.chao + 12 * g.u;
  for (let i = 0; i < passos; i++) {
    const q = i / (passos - 1), e = mix(1.5, .62, Math.pow(q, .7)) * Math.max(.8, g.u), s = i % 2 ? 1 : -1, x = mix(xa, xb, Math.pow(q, .8)) + s * 7 * e + Math.sin(q * 3) * 12, y = mix(ya, yb, 1 - Math.pow(1 - q, 1.5)) + s * 2 * e;
    c.save(); c.translate(x, y); c.rotate(-.5 + q * .25); c.scale(e, e * .62); const furo = (a, b, rx, ry) => { c.fillStyle = 'rgba(190,214,255,.50)'; c.beginPath(); c.ellipse(a + .5, b + 1.1, rx, ry, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(18,36,98,.72)'; c.beginPath(); c.ellipse(a, b, rx, ry, 0, 0, TAU); c.fill(); };
    furo(0, 1.6, 4, 3.3); for (const [a, b] of [[-4.7, -2.4], [-1.7, -5.2], [1.9, -5.2], [4.9, -2.4]]) furo(a, b, 1.55, 1.8); c.restore();
  }
  for (let i = 0; i < W * .5; i++) { c.globalAlpha = .15 + r() * .6; bola(c, r() * W, y0 + r() * r() * (H - y0), .35 + r() * .75, '#ffffff'); } c.globalAlpha = 1; c.restore();
  pintaRamo(c, g.cx - 143 * g.u, g.chao - 1 * g.u, g.u, 1); pintaRamo(c, g.cx + 146 * g.u, g.chao - 5 * g.u, g.u * .92, -1);
  const gr = novaTela(128, 128), im = gr.c.createImageData(128, 128); for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 9; } gr.c.putImageData(im, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(gr, 'repeat'); c.fillRect(0, 0, k.width, k.height); c.restore();   // grão: evita faixas no degradê
  return k;
}
function pintaRamo(c, x, y, u, lado) {          // raminho de pinheiro com frutinhas e uma pinha, meio enterrado na neve
  const r = semente(lado > 0 ? 9 : 17); c.save(); c.translate(x, y); c.scale(u * lado, u);
  c.fillStyle = radial(c, 0, 8, 4, 52, [0, 'rgba(10,24,70,.55)'], [1, 'rgba(10,24,70,0)']); c.save(); c.scale(1, .32); c.fillRect(-60, -40, 120, 120); c.restore();
  const galho = (a, L) => { c.save(); c.rotate(a); c.lineCap = 'round'; c.lineWidth = 1.7; c.strokeStyle = '#4a3a34'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-L * .5, -4, -L, 0); c.stroke(); for (let i = 0; i < 40; i++) { const t = .12 + .88 * i / 40, s = i % 2 ? 1 : -1, px = -L * t, py = -6 * t * (1 - t), n = (13 - 6 * t) * (.8 + r() * .4); c.lineWidth = 1.35; c.strokeStyle = ['#1f5a48', '#2f7259', '#3f8a6b'][Math.floor(r() * 3)]; c.beginPath(); c.moveTo(px, py); c.lineTo(px - n * .62, py + s * n * .78); c.stroke(); } c.restore(); };
  galho(.16, 40); galho(.62, 32); galho(-.32, 30);
  c.save(); c.translate(4, -5); c.rotate(-.35); for (let l = 0; l < 6; l++) for (let i = -2; i <= 2; i++) { const w = 7.4 - Math.abs(l - 2) * 1.2; c.fillStyle = `rgb(${96 + l * 7 - Math.abs(i) * 9},${62 + l * 4 - Math.abs(i) * 6},${52 - Math.abs(i) * 4})`; c.beginPath(); c.ellipse(i * w * .36, -9 + l * 3.1, w * .30, 2.7, i * .3, 0, TAU); c.fill(); c.strokeStyle = 'rgba(214,178,150,.35)'; c.lineWidth = .5; c.stroke(); } c.restore();
  for (const [a, b, q] of [[-9, -4, 3.5], [-15, .5, 3.1], [-10.5, 3.2, 3.3]]) { c.fillStyle = radial(c, a - q * .3, b - q * .3, .2, q * 1.5, [0, '#ff8d80'], [.35, '#d3283a'], [1, '#6e0d22']); c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); bola(c, a - q * .32, b - q * .36, q * .22, 'rgba(255,255,255,.85)'); }
  for (const [a, b, w, h] of [[-34, -6.4, 7, 2.5], [-23, -8, 6, 2.2], [3, -15.4, 6, 2.4], [-22, 9.6, 8, 2.3], [-1, 4.6, 13, 3.4]]) { c.fillStyle = linear(c, 0, b - h, 0, b + h, [0, '#e6efff'], [.6, '#a9c2f2'], [1, '#6f92d8']); c.beginPath(); c.ellipse(a, b, w, h, .06, 0, TAU); c.fill(); }
  c.restore();
}
function pintaMoldura(W, H, D) {                // galhos de pinheiro perto da câmera, bem fora de foco
  return borrado(W * D, H * D, 6 * D, c => {
    c.scale(D, D); const e = Math.min(1.25, Math.max(.8, W / 430)), r = semente(31);
    const galho = (x, y, a, L) => {
      c.save(); c.translate(x, y); c.rotate(a); c.scale(e, e); c.lineCap = 'round'; c.strokeStyle = '#050e26'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .5, 8, L, 26); c.stroke();
      for (let i = 0; i < 74; i++) { const t = r(), px = L * t, py = 26 * t * t, s = i % 2 ? 1 : -1, n = (34 - 14 * t) * (.7 + r() * .5); c.lineWidth = 2.6; c.strokeStyle = ['#081633', '#0c2047', '#12305c', '#1a3f66'][Math.floor(r() * 4)]; c.beginPath(); c.moveTo(px, py); c.lineTo(px + n * .72, py + s * n * .72); c.stroke(); }
      c.fillStyle = 'rgba(150,182,240,.62)'; for (let i = 0; i < 12; i++) { const t = .05 + i / 12.5; c.beginPath(); c.ellipse(L * t + 6 + r() * 8, 26 * t * t - 9 - r() * 9, 7 + r() * 9, 3 + r() * 2.6, .2, 0, TAU); c.fill(); } c.restore();
    };
    galho(-26, 14, .20, 132); galho(-18, -16, .62, 112); galho(W + 26, -8, Math.PI - .42, 124); galho(W + 20, 40, Math.PI - .06, 74);
  });
}
