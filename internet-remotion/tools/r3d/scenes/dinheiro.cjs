// 55,54–63,68 s: "Mas calma: seu dinheiro não desapareceria. Os registros das contas não seriam apagados simplesmente pela falta de internet."
// Cofre aberto com o dinheiro guardado; a câmera vira para os servidores, onde a tela mostra os registros preservados.
module.exports = {
  frag: 'cofre.glsl',
  canvas: {
    w: 1000, h: 828,
    draw(x, u, W, H) {
      const t = u.t;
      const cl = v => Math.max(0, Math.min(1, v));
      const eo = v => 1 - Math.pow(1 - cl(v), 3);
      const rr = (X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
      const txt = (s, X, Y, size, color, weight = 800, align = 'left') => { x.font = `${weight} ${size}px Inter`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1a33'); g.addColorStop(1, '#06101f');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      txt('REGISTROS DAS CONTAS', 50, 66, 46, '#ffffff', 900);
      x.fillStyle = 'rgba(120,180,255,.35)'; x.fillRect(50, 110, 900, 3);
      const rows = [['Conta 0012-4', 'R$ 3.250,00'], ['Conta 0187-9', 'R$ 812,40'], ['Conta 0420-1', 'R$ 15.900,00'], ['Conta 0733-6', 'R$ 47,15'], ['Conta 0951-3', 'R$ 6.120,80']];
      for (let i = 0; i < rows.length; i++) {
        const a = eo((t - u.tReg - 0.12 * i) / 0.3);
        if (a <= 0) continue;
        const y = 150 + i * 104;
        x.globalAlpha = a;
        rr(50 + (1 - a) * 40, y, 900, 88, 18, 'rgba(255,255,255,.07)');
        txt(rows[i][0], 84 + (1 - a) * 40, y + 44, 34, '#dbe8ff', 700);
        txt(rows[i][1], 720 + (1 - a) * 40, y + 44, 34, '#ffffff', 800, 'right');
        const ok = cl((t - u.tNao - 0.08 * i) / 0.2);
        if (ok > 0) {
          x.globalAlpha = a * ok;
          x.beginPath(); x.arc(860, y + 44, 30, 0, 7); x.fillStyle = '#21c46b'; x.fill();
          x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
          x.beginPath(); x.moveTo(846, y + 45); x.lineTo(857, y + 56); x.lineTo(876, y + 33); x.stroke();
        }
        x.globalAlpha = 1;
      }
      // selo "PRESERVADOS"
      const st = eo((t - u.tApag) / 0.25);
      if (st > 0) {
        x.save(); x.translate(500, 730); x.scale(1.4 - 0.4 * st, 1.4 - 0.4 * st); x.globalAlpha = st;
        rr(-300, -48, 600, 96, 48, '#21c46b'); txt('✓ REGISTROS PRESERVADOS', 0, 2, 38, '#ffffff', 900, 'center');
        x.restore();
      }
      // aviso "SEM INTERNET" no canto
      const off = eo((t - u.tFalta) / 0.25);
      if (off > 0) {
        x.globalAlpha = off; rr(650, 28, 300, 64, 32, '#d92a1e'); txt('SEM INTERNET', 800, 61, 30, '#ffffff', 900, 'center'); x.globalAlpha = 1;
      }
    },
  },
  params(t, S) {
    const tDin = S.W('dinheiro', 'dinheiro'), tReg = S.W('dinheiro', 'registros'), tNao = S.W('dinheiro', 'não', 1), tApag = S.W('dinheiro', 'apagados');
    const tFalta = S.W('dinheiro', 'falta');
    const a = S.ease(S.cl(t / (tReg - 0.1)));                  // aproximação do cofre
    const b = S.ease(S.cl((t - tReg + 0.45) / 1.1));           // vira para a tela
    const lerp = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
    let cp = lerp([-0.4, 1.75, 6.0], [-0.9, 1.7, 1.2], a); cp = lerp(cp, [-1.9, 2.0, 1.2], b);
    let ct = lerp([-1.2, 1.7, -6.5], [-1.2, 1.5, -8.5], a); ct = lerp(ct, [2.98, 2.0, -2.45], b);
    const u_door = -0.03 - 1.25 * S.ease(S.cl((t - 0.25) / (tDin + 0.2)));   // a porta abre até o "dinheiro"
    const push = S.ease(S.cl((t - tApag) / 2.5));
    cp = lerp(cp, [1.1, 2.0, -0.2], push * 0.1);
    return {
      camPos: [cp[0] + 0.03 * Math.sin(t * 0.6), cp[1] + 0.02 * Math.sin(t * 0.9), cp[2]], camTgt: ct, camRoll: 0.015 * Math.sin(t * 0.5), focal: 1.55,
      shake: [0, 0], doorAng: u_door, scrGain: 1.0, offline: S.cl((t - tFalta) / 0.3), expo: 1.2, fade: 1,
      _cv: { t, tDin, tReg, tNao, tApag, tFalta },
    };
  },
};
