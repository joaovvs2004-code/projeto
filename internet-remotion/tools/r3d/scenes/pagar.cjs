// 48,40–55,54 s: "Agora imagine tentar pagar alguma coisa. Aplicativos bancários e pagamentos digitais poderiam parar de funcionar."
// Balcão de loja: o cartão se aproxima da maquininha, "Processando..." e cai em "Sem conexão"; o app do banco no celular não conecta.
module.exports = {
  frag: 'loja.glsl',
  canvas: {
    w: 1000, h: 1300,
    draw(x, u, W, H) {
      const t = u.t;
      const cl = v => Math.max(0, Math.min(1, v));
      const eo = v => 1 - Math.pow(1 - cl(v), 3);
      const rr = (X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
      const txt = (s, X, Y, size, color, weight = 800, align = 'left') => { x.font = `${weight} ${size}px Inter`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
      const spin = (cx, cy, r, color) => { x.strokeStyle = color; x.lineWidth = r * 0.22; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy, r, t * 9, t * 9 + 4.2); x.stroke(); };
      const xIcon = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#ff3b30'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = r * 0.2; x.lineCap = 'round'; const k = r * 0.42; x.beginPath(); x.moveTo(cx - k, cy - k); x.lineTo(cx + k, cy + k); x.moveTo(cx + k, cy - k); x.lineTo(cx - k, cy + k); x.stroke(); };
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);

      // ===== maquininha (0,0)-(560,420)
      x.save(); x.beginPath(); x.rect(0, 0, 560, 420); x.clip();
      const pState = t < u.tPagar ? 0 : t < u.tCoisa ? 1 : t < u.tParar ? 2 : 3;
      x.fillStyle = pState >= 2 ? (pState === 3 ? '#3a0606' : '#2a0808') : '#0d1a2e'; x.fillRect(0, 0, 560, 420);
      txt('LOJA DA ESQUINA', 280, 40, 26, 'rgba(255,255,255,.55)', 700, 'center');
      if (pState === 0) {
        txt('R$ 27,90', 280, 135, 84, '#ffffff', 900, 'center');
        txt('Aproxime o cartão', 280, 225, 38, '#9fd3ff', 700, 'center');
        // ícone de aproximação
        x.strokeStyle = '#9fd3ff'; x.lineWidth = 9; x.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const a = cl(((t * 1.6) % 1) * 3 - k); x.globalAlpha = 0.35 + 0.65 * a; x.beginPath(); x.arc(250, 330, 24 + k * 22, -0.8, 0.8); x.stroke(); }
        x.globalAlpha = 1;
      } else if (pState === 1) {
        txt('R$ 27,90', 280, 120, 64, '#ffffff', 900, 'center');
        spin(280, 245, 50, '#9fd3ff');
        txt('Processando...', 280, 345, 38, '#9fd3ff', 700, 'center');
      } else {
        const p = eo((t - u.tCoisa) / 0.25);
        x.globalAlpha = p; xIcon(280, 150, 62);
        txt(pState === 3 ? 'FALHA NA' : 'SEM CONEXÃO', 280, 255, pState === 3 ? 46 : 52, '#ffffff', 900, 'center');
        txt(pState === 3 ? 'COMUNICAÇÃO' : 'Tente novamente', 280, 320, pState === 3 ? 46 : 36, pState === 3 ? '#ffffff' : '#ff9a90', pState === 3 ? 900 : 700, 'center');
        x.globalAlpha = 1;
      }
      x.restore();

      // ===== celular (580,0)-(1000,910)
      x.save(); x.translate(580, 0); x.beginPath(); x.rect(0, 0, 420, 910); x.clip();
      const PW = 420, PH = 910;
      const g = x.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#5b1fa8'); g.addColorStop(0.42, '#7b2ff2'); g.addColorStop(0.43, '#f3f4f8'); g.addColorStop(1, '#eceef5');
      x.fillStyle = g; x.fillRect(0, 0, PW, PH);
      txt('14:32', 30, 34, 20, '#fff', 800);
      rr(PW / 2 - 48, 16, 96, 30, 15, '#000');
      const off = t >= u.tBanc;
      txt('Olá, Ana', 30, 105, 30, '#fff', 800);
      txt('Saldo disponível', 30, 160, 20, 'rgba(255,255,255,.75)', 600);
      txt('R$ ••••••', 30, 205, 40, '#fff', 900);
      const btn = ['Pix', 'Pagar', 'Transferir', 'Cartões'];
      for (let i = 0; i < 4; i++) { const bx = 26 + i * 96; rr(bx, 268, 76, 76, 38, 'rgba(255,255,255,.18)'); txt(btn[i][0], bx + 38, 307, 30, '#fff', 900, 'center'); txt(btn[i], bx + 38, 366, 16, '#fff', 700, 'center'); }
      // lista
      const items = [['Mercado', '- R$ 54,20'], ['Farmácia', '- R$ 18,90'], ['Salário', '+ R$ 2.400,00']];
      for (let i = 0; i < 3; i++) { const y = 450 + i * 92; rr(20, y, 380, 76, 18, '#fff'); x.beginPath(); x.arc(58, y + 38, 20, 0, 7); x.fillStyle = '#e4dcf7'; x.fill(); txt(items[i][0], 92, y + 38, 22, '#141a2a', 700); txt(items[i][1], 384, y + 38, 20, i === 2 ? '#14a06a' : '#5b6478', 700, 'right'); }
      if (off) {
        const tb = t - u.tBanc;
        const err = t >= u.tPagam;
        x.fillStyle = `rgba(10,12,20,${0.72 * eo(tb / 0.25)})`; x.fillRect(0, 0, PW, PH);
        const s = eo(tb / 0.3);
        rr(34, 300 + (1 - s) * 40, 352, 330, 30, err ? '#ffffff' : '#ffffff');
        if (!err) { spin(PW / 2, 420, 42, '#7b2ff2'); txt('Conectando...', PW / 2, 520, 28, '#141a2a', 800, 'center'); txt('Aguarde', PW / 2, 565, 22, '#5b6478', 600, 'center'); }
        else {
          const p = eo((t - u.tPagam) / 0.25);
          x.globalAlpha = p; xIcon(PW / 2, 400, 44);
          txt('Não foi possível', PW / 2, 488, 28, '#141a2a', 900, 'center'); txt('conectar', PW / 2, 526, 28, '#141a2a', 900, 'center');
          txt('Sem internet', PW / 2, 578, 22, '#ff3b30', 700, 'center');
          x.globalAlpha = 1;
        }
      }
      if (t >= u.tParar) { x.fillStyle = `rgba(255,40,30,${0.18 * eo((t - u.tParar) / 0.3)})`; x.fillRect(0, 0, PW, PH); }
      x.restore();
    },
  },
  params(t, S) {
    const tPagar = S.W('pagar', 'pagar'), tCoisa = S.W('pagar', 'coisa'), tApps = S.W('pagar', 'Aplicativos'), tBanc = S.W('pagar', 'bancários');
    const tPagam = S.W('pagar', 'pagamentos'), tParar = S.W('pagar', 'parar');
    // cartão: entra de cima à direita e para sobre a tela da maquininha em "pagar"; recua no erro
    const ci = S.eo((t + 0.2) / (tPagar + 0.2));
    const back = S.ease(S.cl((t - tCoisa - 0.1) / 0.8));
    const cardPos = [-0.22 + 1.6 * (1 - ci) - 1.6 * back, 0.50 + 0.9 * (1 - ci) + 1.4 * back, 0.05 - 0.5 * (1 - ci) + 0.5 * back];
    const cardTilt = 0.35 - 0.3 * ci + 0.3 * back;
    // câmera: começa na maquininha, desliza para o celular nos aplicativos e abre no "parar"
    const a = S.ease(S.cl((t - tApps + 0.2) / 0.9));
    const b = S.ease(S.cl((t - tParar + 0.15) / 0.9));
    const lerp = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
    let cp = lerp([-0.05, 2.25, 2.55], [0.75, 2.05, 0.75], a); cp = lerp(cp, [0.25, 3.3, 2.7], b);
    let ct = lerp([-0.26, 0.1, 0.2], [0.40, 0.02, -0.62], a); ct = lerp(ct, [0.06, 0.0, -0.2], b);
    const warnI = S.cl((t - tCoisa) / 0.3) * 0.6 + S.cl((t - tParar) / 0.3) * 0.4;
    return {
      camPos: [cp[0] + 0.03 * Math.sin(t * 0.7), cp[1], cp[2]], camTgt: ct, camRoll: 0.03 * Math.sin(t * 0.5), focal: 1.75,
      shake: [0, 0], cardPos, cardTilt, warnI, expo: 1.15, fade: 1,
      _cv: { t, tPagar, tCoisa, tBanc, tPagam, tParar },
    };
  },
};
