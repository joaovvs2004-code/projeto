// Conteúdo do telão de LED do estúdio (desenhado em 2D a cada quadro). u.modo: 'apresenta' ou 'pergunta'.
module.exports = function draw(x, u, W, H) {
  const t = u.t;
  const cl = v => Math.max(0, Math.min(1, v));
  const eo = v => 1 - Math.pow(1 - cl(v), 3);
  const txt = (s, X, Y, size, color, weight = 900, align = 'center') => { x.font = `${weight} ${size}px Inter`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
  const g = x.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.5, W * 0.6);
  g.addColorStop(0, u.modo === 'pergunta' ? '#3a0d1a' : '#10265e'); g.addColorStop(1, '#03050c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // grade em perspectiva correndo
  x.strokeStyle = u.modo === 'pergunta' ? 'rgba(255,80,90,.18)' : 'rgba(90,170,255,.18)'; x.lineWidth = 2;
  for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(W / 2 + i * 40, H * 0.62); x.lineTo(W / 2 + i * 260, H); x.stroke(); }
  for (let k = 0; k < 8; k++) { const f = ((k + t * 0.8) % 8) / 8; const y = H * 0.62 + Math.pow(f, 2) * H * 0.38; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  // pontos de dados subindo
  for (let i = 0; i < 70; i++) { const hx = (Math.sin(i * 91.7) * 0.5 + 0.5) * W; const sp = 0.15 + (Math.sin(i * 13.3) * 0.5 + 0.5) * 0.3; const y = H - ((t * sp + Math.sin(i * 7.1) * 0.5 + 0.5) % 1) * H; x.fillStyle = u.modo === 'pergunta' ? 'rgba(255,120,120,.5)' : 'rgba(120,200,255,.5)'; x.fillRect(hx, y, 4, 4); }
  const wifi = (X, Y, s, col, off) => {
    x.lineCap = 'round'; x.lineWidth = s * 0.11; x.strokeStyle = col;
    for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(X, Y, s * (0.3 + k * 0.33), Math.PI * 1.25, Math.PI * 1.75); x.stroke(); }
    x.beginPath(); x.arc(X, Y - s * 0.02, s * 0.08, 0, 7); x.fillStyle = col; x.fill();
    if (off > 0) { x.strokeStyle = '#ff2d3a'; x.lineWidth = s * 0.13; x.beginPath(); x.moveTo(X - s * 0.62, Y - s * 1.05); x.lineTo(X - s * 0.62 + s * 1.24 * off, Y - s * 1.05 + s * 1.15 * off); x.stroke(); }
  };
  if (u.modo === 'apresenta') {
    const a = eo((t - 0.1) / 0.5);
    x.globalAlpha = a; x.shadowColor = '#4fb3ff'; x.shadowBlur = 40;
    const gr = x.createLinearGradient(0, H * 0.25, 0, H * 0.55); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8fd3ff');
    txt('SR.', W / 2, H * 0.15, 115 * (0.9 + 0.1 * a), gr); txt('SABE TUDO', W / 2, H * 0.30, 128 * (0.9 + 0.1 * a), gr);
    x.shadowBlur = 0;
    const b = eo((t - u.tReal) / 0.4);
    x.globalAlpha = b; x.fillStyle = '#ffd23f'; x.beginPath(); x.roundRect(W / 2 - 430, H * 0.44, 860, 220, 50); x.fill();
    txt('O QUE REALMENTE', W / 2, H * 0.44 + 66, 72, '#10131c'); txt('ACONTECERIA?', W / 2, H * 0.44 + 154, 72, '#10131c');
    x.globalAlpha = 1;
  } else {
    // contagem de 24 horas
    const run = Math.max(0, t - u.t24);
    const secs = Math.max(0, 24 * 3600 - Math.floor(run * 37));
    const hh = String(Math.floor(secs / 3600)).padStart(2, '0'), mm = String(Math.floor(secs / 60) % 60).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0');
    const a = eo((t - 0.05) / 0.4);
    x.globalAlpha = a; x.shadowColor = '#ff3b4a'; x.shadowBlur = 50;
    x.font = '900 168px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff';
    x.fillText(`${hh}:${mm}:${ss}`, W / 2, H * 0.21);
    x.shadowBlur = 0;
    txt('SEM INTERNET', W / 2, H * 0.38, 92, '#ff4d57');
    const w = eo((t - u.tNet) / 0.35);
    if (w > 0) { x.globalAlpha = w; wifi(W * 0.5, H * 0.63, 125, '#ffffff', eo((t - u.tNet - 0.15) / 0.3)); }
    x.globalAlpha = 1;
  }
};
