// 33,38–38,22 s: "Mas aeroportos poderiam enfrentar problemas com operações e informações."
// Saguão de aeroporto: o painel de partidas troca os status (letreiro de palhetas) para ATRASADO / AGUARDE / SEM INFORMAÇÃO.
module.exports = {
  frag: 'terminal.glsl',
  canvas: {
    w: 900, h: 1016,
    draw(x, u, W, H) {
      const t = u.t;
      const txt = (s, X, Y, size, color, weight = 800, align = 'left') => { x.font = `${weight} ${size}px Inter`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
      x.fillStyle = '#05070c'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#0d2a6b'; x.fillRect(0, 0, W, 110);
      txt('✈  PARTIDAS', 34, 57, 56, '#ffffff', 900);
      txt('DESTINO', 34, 146, 24, '#8a93a6', 800); txt('STATUS', W - 34, 146, 24, '#8a93a6', 800, 'right');
      const rows = [['RIO DE JANEIRO', 'AB 1203 • 21:50'], ['BRASÍLIA', 'CD 4410 • 21:55'], ['SALVADOR', 'EF 2287 • 22:05'], ['RECIFE', 'GH 3150 • 22:10'],
        ['MANAUS', 'AB 1871 • 22:20'], ['PORTO ALEGRE', 'CD 9032 • 22:30'], ['LISBOA', 'EF 5506 • 22:45']];
      const st = (i) => {
        if (t < u.tProb + i * 0.07) return ['NO HORÁRIO', '#34d058'];
        if (t < u.tInfo + (i % 3) * 0.1) return i % 2 ? ['AGUARDE', '#ffb020'] : ['ATRASADO', '#ffb020'];
        return i % 3 === 1 ? ['ATRASADO', '#ffb020'] : ['SEM INFORMAÇÃO', '#ff3b30'];
      };
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      rows.forEach((r, i) => {
        const y = 222 + i * 102;
        x.fillStyle = i % 2 ? '#0a0e17' : '#0e1320'; x.fillRect(14, y - 46, W - 28, 94);
        txt(r[0], 34, y - 12, 40, '#ffffff', 900); txt(r[1], 34, y + 26, 24, '#ffd23f', 700);
        const [s, c] = st(i);
        const flips = [u.tProb + i * 0.07, u.tInfo + (i % 3) * 0.1];
        const fl = flips.find(f => t >= f && t < f + 0.28);
        if (fl !== undefined) {
          let r2 = ''; for (let k = 0; k < 8; k++) r2 += chars[Math.floor(Math.abs(Math.sin((t * 40 + k * 7 + i * 3) * 1.3)) * chars.length)];
          txt(r2, W - 34, y, 34, '#cfd6e4', 800, 'right');
        } else txt(s, W - 34, y, s.length > 11 ? 28 : 34, c, 900, 'right');
      });
      if (t > u.tOper) {
        const on = Math.floor((t - u.tOper) * 2.5) % 2 === 0;
        x.fillStyle = on ? '#ff3b30' : '#7a1410'; x.fillRect(0, H - 76, W, 76);
        txt('SISTEMAS COM INSTABILIDADE', W / 2, H - 38, 34, '#ffffff', 900, 'center');
      }
    },
  },
  params(t, S) {
    const u = t / S.dur;
    const tProb = S.W('aeroportos', 'problemas'), tOper = S.W('aeroportos', 'operações'), tInfo = S.W('aeroportos', 'informações');
    return {
      camPos: [1.2 - 1.6 * S.ease(u), 1.8, 7.4 - 1.4 * S.ease(u)], camTgt: [0, 3.6, -3.0], camRoll: 0.0, focal: 1.45, shake: [0, 0],
      boardGain: 1.4, alarm: t > tOper ? 0.5 + 0.5 * Math.sin((t - tOper) * 15.7) : 0,
      expo: 1.05, fade: 1,
      _cv: { t, tProb, tOper, tInfo },
    };
  },
};
