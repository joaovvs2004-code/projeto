// 3,96–13,24 s: "Em poucos minutos, milhões de pessoas poderiam ficar sem Pix, sem mensagens, sem aplicativos
// e até sem acesso a serviços essenciais." Celular em 3D; a tela troca a cada "sem ...". Atrás, milhares de telas.
module.exports = {
  frag: 'celular.glsl',
  canvas: {
    w: 600, h: 1300,
    draw(x, u, W, H) {
      const t = u.t;
      const cl = v => Math.max(0, Math.min(1, v));
      const eo = v => 1 - Math.pow(1 - cl(v), 3);
      const rr = (X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
      const txt = (s, X, Y, size, color, weight = 800, align = 'left') => { x.font = `${weight} ${size}px Inter`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
      const offline = t >= u.tMin;
      // fundo
      const g = x.createLinearGradient(0, 0, 0, H);
      const scr = t < u.tPix ? 0 : t < u.tMsg ? 1 : t < u.tApps ? 2 : t < u.tServ ? 3 : 4;
      if (scr === 0 || scr === 3) { g.addColorStop(0, '#1d2b6b'); g.addColorStop(0.55, '#5b2a86'); g.addColorStop(1, '#0d1430'); }
      else { g.addColorStop(0, '#f4f6fb'); g.addColorStop(1, '#e6eaf3'); }
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const dark = scr === 0 || scr === 3; const ink = dark ? '#ffffff' : '#141a2a'; const sub = dark ? 'rgba(255,255,255,.7)' : '#5b6478';
      // barra de status
      txt('21:47', 46, 52, 30, ink, 800);
      rr(W / 2 - 70, 26, 140, 44, 22, '#000');
      for (let i = 0; i < 4; i++) rr(410 + i * 12, 64 - 8 - i * 6, 8, 10 + i * 6, 2, offline ? (dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.2)') : ink);
      if (offline) { x.strokeStyle = '#ff3b30'; x.lineWidth = 5; x.beginPath(); x.moveTo(408, 38); x.lineTo(456, 66); x.stroke(); }
      // wi-fi
      x.lineWidth = 5; x.lineCap = 'round';
      for (let k = 0; k < 3; k++) { x.strokeStyle = offline ? (dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.2)') : ink; x.beginPath(); x.arc(492, 68, 8 + k * 9, Math.PI * 1.25, Math.PI * 1.75); x.stroke(); }
      if (offline) { x.strokeStyle = '#ff3b30'; x.beginPath(); x.moveTo(474, 36); x.lineTo(512, 70); x.stroke(); }
      rr(526, 42, 44, 22, 6, 'rgba(0,0,0,0)'); x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.roundRect(526, 42, 44, 22, 6); x.stroke(); rr(530, 46, 30, 14, 3, ink);

      const icons = [['#25d366', 'M'], ['#00b4d8', 'P'], ['#ff2d55', '▶'], ['#ffcc00', '★'], ['#5856d6', 'Q'], ['#ff9500', '≡'], ['#34c759', '$'], ['#007aff', '✉'],
        ['#af52de', '♪'], ['#ff3b30', '+'], ['#30b0c7', '⌖'], ['#a2845e', '▣'], ['#1c1c1e', '◎'], ['#64d2ff', '☁'], ['#ff6482', '♥'], ['#5ac8fa', '✈']];
      const grid = (dim) => {
        for (let i = 0; i < 16; i++) {
          const cx = 62 + (i % 4) * 128, cy = 170 + Math.floor(i / 4) * 150;
          const off = dim(i);
          x.globalAlpha = 1 - 0.65 * off;
          rr(cx, cy, 96, 96, 26, off > 0.5 ? '#555a66' : icons[i][0]);
          txt(icons[i][1], cx + 48, cy + 50, 46, '#fff', 900, 'center');
          x.globalAlpha = 1;
          if (off > 0.5) { x.beginPath(); x.arc(cx + 90, cy + 6, 17, 0, 7); x.fillStyle = '#ff3b30'; x.fill(); txt('!', cx + 90, cy + 7, 24, '#fff', 900, 'center'); }
        }
      };
      if (scr === 0) {
        grid(() => 0);
        // notificação chegando antes de cair
        const nIn = eo((t - 0.05) / 0.3) * (1 - cl((t - u.tMin) / 0.2));
        if (nIn > 0) { x.globalAlpha = nIn; rr(30, 96, 540, 104, 28, 'rgba(255,255,255,.92)'); rr(52, 118, 60, 60, 16, '#25d366'); txt('Nova mensagem', 130, 132, 28, '#141a2a', 800); txt('Chegando...', 130, 168, 24, '#5b6478', 600); x.globalAlpha = 1; }
      }
      if (scr === 1) {
        // Pix
        txt('‹', 40, 130, 54, '#141a2a', 600); txt('Pix', W / 2, 132, 42, '#141a2a', 900, 'center');
        rr(40, 200, 520, 300, 32, '#ffffff');
        txt('Transferir', 80, 250, 30, '#5b6478', 700); txt('R$ 50,00', 80, 320, 72, '#141a2a', 900);
        txt('Para: Mercado da esquina', 80, 400, 28, '#5b6478', 700); txt('Chave: celular', 80, 445, 26, '#8a93a6', 600);
        const tp = t - u.tPix;
        const press = tp > 0.05 && tp < 0.18;
        rr(40, 540, 520, 110, 55, press ? '#0b8f7f' : '#14b8a6'); txt('Pagar', W / 2, 597, 40, '#fff', 900, 'center');
        if (tp > 0.12 && tp < 0.55) { x.strokeStyle = '#14b8a6'; x.lineWidth = 10; x.beginPath(); x.arc(W / 2, 780, 46, tp * 12, tp * 12 + 4.2); x.stroke(); txt('Processando...', W / 2, 870, 30, '#5b6478', 700, 'center'); }
        const e = eo((tp - 0.5) / 0.25);
        if (e > 0) {
          x.globalAlpha = e; rr(40, 700, 520, 330, 34, '#fff0ef'); x.strokeStyle = '#ff3b30'; x.lineWidth = 6; x.beginPath(); x.roundRect(40, 700, 520, 330, 34); x.stroke();
          x.beginPath(); x.arc(W / 2, 790, 50 * (0.6 + 0.4 * e), 0, 7); x.fillStyle = '#ff3b30'; x.fill(); txt('✕', W / 2, 792, 52, '#fff', 900, 'center');
          txt('Pagamento não', W / 2, 890, 38, '#141a2a', 900, 'center'); txt('concluído', W / 2, 936, 38, '#141a2a', 900, 'center'); txt('Sem conexão', W / 2, 990, 30, '#ff3b30', 800, 'center'); x.globalAlpha = 1;
        }
      }
      if (scr === 2) {
        // mensagens
        rr(0, 90, W, 110, 0, '#ffffff'); txt('‹', 30, 145, 54, '#007aff', 600); x.beginPath(); x.arc(110, 145, 34, 0, 7); x.fillStyle = '#ff9f43'; x.fill(); txt('M', 110, 147, 34, '#fff', 900, 'center');
        txt('Mãe', 160, 132, 32, '#141a2a', 900); txt('visto por último às 21:30', 160, 168, 22, '#8a93a6', 600);
        const tm = t - u.tMsg;
        const bub = (y, w, s, mine, k) => {
          const a = eo((tm - k) / 0.18); if (a <= 0) return; x.globalAlpha = a;
          const X = mine ? W - 40 - w : 40; rr(X, y, w, 86, 30, mine ? '#d9fdd3' : '#ffffff'); txt(s, X + 28, y + 44, 30, '#141a2a', 700);
          if (mine) { const fail = tm > k + 0.35; txt(fail ? '!' : '◷', X - 34, y + 44, 34, fail ? '#ff3b30' : '#8a93a6', 900, 'center'); if (fail) txt('Não enviada', X + w - 10, y + 112, 22, '#ff3b30', 800, 'right'); }
          x.globalAlpha = 1;
        };
        bub(250, 330, 'Chegou bem?', false, -1);
        bub(380, 300, 'Cheguei sim', true, 0.0);
        bub(540, 360, 'Te ligo depois', true, 0.3);
        bub(700, 330, 'Tá aí?', true, 0.6);
        rr(30, 1150, 540, 80, 40, '#ffffff'); txt('Mensagem', 70, 1190, 28, '#8a93a6', 600);
      }
      if (scr === 3) {
        // aplicativos que não carregam
        const ta = t - u.tApps;
        grid(i => (ta > 0.12 + ((i * 7) % 16) * 0.045) ? 1 : 0);
        if (ta > 0.4) { x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.beginPath(); x.arc(W / 2, 900, 46, ta * 10, ta * 10 + 4.2); x.stroke(); txt('Sem internet', W / 2, 1000, 34, '#fff', 900, 'center'); }
      }
      if (scr === 4) {
        // serviços essenciais
        txt('Serviços', 50, 140, 46, '#141a2a', 900);
        const rows = [['Saúde', '#ff3b30', '✚'], ['Banco', '#34c759', '$'], ['Transporte', '#007aff', '⇄'], ['Serviços públicos', '#5856d6', '▦']];
        const ts = t - u.tServ;
        rows.forEach((r, i) => {
          const y = 220 + i * 170; const a = eo((ts + 0.3 - i * 0.12) / 0.2); x.globalAlpha = a;
          rr(40, y, 520, 140, 30, '#ffffff'); rr(66, y + 30, 80, 80, 22, r[1]); txt(r[2], 106, y + 72, 44, '#fff', 900, 'center');
          txt(r[0], 170, y + 52, 32, '#141a2a', 900);
          const off = ts > 0.35 + i * 0.18;
          if (off) { rr(170, y + 78, 190, 40, 20, '#ffe1df'); txt('Indisponível', 265, y + 99, 22, '#ff3b30', 900, 'center'); }
          else { txt('Carregando...', 170, y + 98, 22, '#8a93a6', 700); }
          x.globalAlpha = 1;
        });
      }
      // faixa vermelha "sem conexão"
      const b = eo((t - u.tMin) / 0.25);
      if (b > 0 && scr === 0) {
        rr(30, 96 - (1 - b) * 160, 540, 104, 28, '#ff3b30');
        txt('Sem conexão com a', 60, 96 - (1 - b) * 160 + 36, 30, '#fff', 900); txt('internet', 60, 96 - (1 - b) * 160 + 72, 30, '#fff', 900);
      }
      rr(W / 2 - 90, H - 26, 180, 8, 4, dark ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.6)');
    },
  },
  params(t, S) {
    const tMin = S.W('minutos', 'minutos'), tMil = S.W('minutos', 'milhões'), tPix = S.W('minutos', 'Pix') - 0.25, tMsg = S.W('minutos', 'sem', 1) - 0.05,
      tApps = S.W('minutos', 'sem', 2) - 0.05, tServ = S.W('minutos', 'sem', 3) - 0.05;
    const u = t / S.dur;
    // a cada troca de tela o celular dá um pequeno giro
    const kicks = [tMin, tPix, tMsg, tApps, tServ].reduce((a, k) => a + Math.exp(-Math.max(0, t - k) * 7) * (t > k ? 1 : 0), 0);
    const d = 4.9 - 0.22 * S.ease(u);
    return {
      camPos: [0.55 - 0.9 * S.ease(u), -0.25 + 0.15 * u, d], camTgt: [0, -0.36, 0], camRoll: 0.0, focal: 2.0, shake: [0, 0],
      phPos: [0, 0.03 * Math.sin(t * 1.4), 0], phRot: [0.10 + 0.03 * Math.sin(t * 0.9), -0.32 + 0.5 * S.ease(u) + 0.06 * kicks, -0.05 + 0.02 * Math.sin(t * 1.1)],
      scrGain: 1.15, crowdOn: S.ease((t - tMil + 0.3) / 1.0) * 0.85 + 0.15, crowdRed: 0.85 * S.ease((t - tPix) / (S.dur - tPix - 0.6)),
      glitch: Math.exp(-Math.max(0, t - tMin) * 5) * (t > tMin ? 1 : 0),
      expo: 1.0, fade: 1,
      _cv: { t, tMin, tPix, tMsg, tApps, tServ },
    };
  },
};
