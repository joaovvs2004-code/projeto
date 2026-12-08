"""Encaixa a narração da ElevenLabs no vídeo do raio, SEM silêncios entre as falas.

Entrada: narracao/voz.mp3 (ou .wav), o roteiro inteiro lido de uma vez, sem música nem efeitos.
         Também aceita narracao/falas/01.mp3 ... 14.mp3, uma fala por arquivo.
O que faz:
  1. acha onde a voz fala (energia na faixa de 300 a 3400 Hz) e divide o áudio nas 14 falas do roteiro, escolhendo as
     pausas que deixam cada fala com a duração proporcional ao seu texto;
  2. cola as falas uma atrás da outra, com GAP segundos entre elas, e encurta para PAUSA_MAX as pausas longas dentro
     de uma fala (os "..." do roteiro); a voz em si não é acelerada nem cortada;
  3. calcula o tempo de cada palavra (pausas internas casadas com a pontuação) para a legenda;
  4. grava a abertura da boca do Sr. SabeTudo quadro a quadro, a partir da intensidade da voz.
Saída: public/narracao.wav e src/timeline.json com os tempos reais (o vídeo inteiro se reajusta a eles).
Uso: python3 tools/narracao_sync.py [arquivo]"""
import glob, json, os, subprocess, sys, wave
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TLP = os.path.join(H, 'src', 'timeline.json'); TL = json.load(open(TLP))
SR = 48000; FPS = 30; HOP = 0.01
INICIO, GAP, PAUSA_MAX = 0.3, 0.1, 0.2
W_DUR, W_GAP = 20, 2
PRE, POS = 0.03, 0.06          # respiro mantido antes e depois de cada trecho de voz

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def band_env(x):  # energia da voz a cada 10 ms (300 a 3400 Hz)
    n = int(HOP * SR); fr = len(x) // n; X = x[:fr * n].reshape(fr, n) * np.hanning(n)
    S = np.abs(np.fft.rfft(X, axis=1)); fq = np.fft.rfftfreq(n, 1 / SR)
    e = np.sqrt((S[:, (fq > 300) & (fq < 3400)] ** 2).sum(1)); return e / (e.max() + 1e-9)

def regions(e, thr=None, min_gap=0.09, min_len=0.05):  # trechos de voz [início, fim] em segundos
    thr = thr if thr is not None else max(0.03, np.percentile(e, 20) * 3)
    on = e > thr; reg = []; i = 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            reg.append([i * HOP, j * HOP]); i = j
        else: i += 1
    out = []
    for r in reg:
        if out and r[0] - out[-1][1] < min_gap: out[-1][1] = r[1]
        else: out.append(r)
    return [r for r in out if r[1] - r[0] >= min_len]

def split(reg, chars):
    """Divide os trechos de voz em len(chars) falas (programação dinâmica): cada fala deve durar o proporcional ao
    seu texto, e as divisões preferem as pausas mais longas."""
    K = len(chars); n = len(reg)
    vl = np.array([b - a for a, b in reg]); cv = np.concatenate([[0], np.cumsum(vl)])   # tempo de voz (sem pausas)
    exp = np.array(chars) / sum(chars) * cv[-1]
    gap = [reg[i + 1][0] - reg[i][1] for i in range(n - 1)]
    INF = 1e18; best = np.full((K + 1, n + 1), INF); arg = np.zeros((K + 1, n + 1), int); best[0][0] = 0
    for k in range(1, K + 1):
        for j in range(k, n + 1):           # fala k termina no trecho j-1
            for i in range(k - 1, j):       # e começa no trecho i
                if best[k - 1][i] >= INF: continue
                d = cv[j] - cv[i]
                c = ((d - exp[k - 1]) / exp[k - 1]) ** 2 * W_DUR
                if j < n: c -= min(gap[j - 1], 1.0) * W_GAP   # recompensa terminar numa pausa longa
                if best[k - 1][i] + c < best[k][j]: best[k][j] = best[k - 1][i] + c; arg[k][j] = i
    cuts = []; j = n
    for k in range(K, 0, -1): i = arg[k][j]; cuts.append((i, j)); j = i
    return [reg[i:j] for i, j in reversed(cuts)]

def word_times(words, segs, raw_pauses, min_pause=0.15):
    """Tempo (início, fim) de cada palavra dentro da fala já compactada. segs = trechos de voz da fala, no tempo final.
    raw_pauses = duração ORIGINAL de cada pausa interna (antes de encurtar), para saber quais são as longas.
    As pausas mais longas da fala (no máximo uma por pontuação) são casadas, em ordem, com a pontuação de posição mais
    próxima; dentro de cada bloco, as palavras dividem pelas letras só o tempo em que a voz soa (pausas curtas puladas)."""
    clean = [w.replace('*', '') for w in words]
    punct = [i for i, w in enumerate(clean[:-1]) if w[-1] in ',:;.?!…']
    pauses = [(raw_pauses[j], j) for j in range(len(segs) - 1)]
    long_ = sorted(j for p, j in sorted(pauses, reverse=True)[:len(punct)] if p >= min_pause)
    vl = [b - a for a, b in segs]; cv = np.concatenate([[0], np.cumsum(vl)]); V = cv[-1]
    cc = np.cumsum([len(w) + 1 for w in clean]); cc = cc / cc[-1]
    # casamento monotônico pausa -> pontuação (programação dinâmica, menor diferença de posição)
    P, L = len(punct), len(long_); INF = 1e9
    best = np.full((L + 1, P + 1), INF); best[0, :] = 0; arg = {}
    for i in range(1, L + 1):
        f = cv[long_[i - 1] + 1] / V
        for k in range(i, P + 1):
            skip = best[i, k - 1] if k > i else INF
            take = best[i - 1, k - 1] + abs(cc[punct[k - 1]] - f)
            if take <= skip: best[i, k] = take; arg[(i, k)] = 'take'
            else: best[i, k] = skip; arg[(i, k)] = 'skip'
    pairs = []; i, k = L, P
    while i > 0 and k > 0:
        if arg.get((i, k)) == 'take': pairs.append((long_[i - 1], punct[k - 1])); i -= 1; k -= 1
        else: k -= 1
    pairs.reverse()
    # blocos: (palavras a..b) <-> (trechos sa..sb)
    blocks = []; wa, sa = 0, 0
    for sj, wi in pairs: blocks.append((wa, wi + 1, sa, sj + 1)); wa, sa = wi + 1, sj + 1
    blocks.append((wa, len(clean), sa, len(segs)))
    def at(voff, s0, s1):  # tempo absoluto de um instante de voz (sem as pausas) dentro dos trechos s0..s1
        for j in range(s0, s1):
            if voff <= vl[j] + 1e-9: return segs[j][0] + voff
            voff -= vl[j]
        return segs[s1 - 1][1]
    times = []
    for wa, wb, s0, s1 in blocks:
        bv = cv[s1] - cv[s0]; tot = sum(len(w) + 1 for w in clean[wa:wb]); acc = 0
        for w in clean[wa:wb]:
            d = (len(w) + 1) / tot * bv
            times.append([round(at(acc + 1e-6, s0, s1), 3), round(at(acc + d, s0, s1), 3)]); acc += d
    return times

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else next((p for p in [os.path.join(H, 'narracao', 'voz.mp3'), os.path.join(H, 'narracao', 'voz.wav')] if os.path.exists(p)), None)
    texts = [c[2] for c in TL['cues']]; chars = [len(t.replace('*', '')) for t in texts]
    files = sorted(glob.glob(os.path.join(H, 'narracao', 'falas', '*.*')))
    if files and not src:
        assert len(files) == len(texts), f'{len(files)} arquivos para {len(texts)} falas'
        parts = []
        for p in files:
            x = load(p); e = band_env(x); r = regions(e); parts.append((x, r))
    else:
        x = load(src); e = band_env(x); r = regions(e)
        groups = split(r, chars); parts = [(x, g) for g in groups]
    out = []; cues = []; t = INICIO; env_out = []
    for i, (x, reg) in enumerate(parts):
        # cola os trechos de voz da fala, encurtando pausas internas longas
        segs_new = []; chunk = []
        for j, (a, b) in enumerate(reg):
            if j > 0:
                pause = min(a - reg[j - 1][1], PAUSA_MAX)
                t_next = segs_new[-1][1] + pause
            else: t_next = t
            s, f_ = max(0, a - PRE), b + POS
            seg = x[int(s * SR):int(f_ * SR)].copy(); fd = int(0.008 * SR)
            seg[:fd] *= np.linspace(0, 1, fd); seg[-fd:] *= np.linspace(1, 0, fd)
            chunk.append((t_next - PRE, seg)); segs_new.append([t_next, t_next + (b - a)])
        t0, t1 = segs_new[0][0], segs_new[-1][1]
        raw_p = [reg[j + 1][0] - reg[j][1] for j in range(len(reg) - 1)]
        cues.append([round(t0, 3), round(t1, 3), texts[i], word_times(texts[i].split(' '), segs_new, raw_p)])
        out += chunk
        print(f'fala {i + 1:2d}: {t0:6.2f}-{t1:6.2f} s ({t1 - t0:4.2f} s, {chars[i] / (t1 - t0):4.1f} car/s, {len(reg)} trecho(s)) | {texts[i].replace("*", "")[:60]}')
        t = t1 + GAP
    dur = cues[-1][1] + TL['end']
    y = np.zeros(int((dur + 0.5) * SR), np.float32)
    for at, seg in out:
        p = int(at * SR); y[p:p + len(seg)] += seg[:max(0, len(y) - p)]
    y = y[:int(dur * SR)]; y = y / (np.abs(y).max() + 1e-9) * 0.89
    # abertura da boca por quadro: energia da voz, suavizada, 0..1
    n = SR // FPS; fr = len(y) // n; rms = np.sqrt((y[:fr * n].reshape(fr, n) ** 2).mean(1))
    m = np.clip(rms / (np.percentile(rms[rms > 0.01], 90) + 1e-9), 0, 1) ** 0.8
    m = np.convolve(m, [0.25, 0.5, 0.25], 'same'); m[m < 0.08] = 0
    TL['cues'] = cues; TL['dur'] = round(dur, 3); TL['mouth'] = [round(float(v), 2) for v in m]
    json.dump(TL, open(TLP, 'w'), ensure_ascii=False, indent=1)
    w = wave.open(os.path.join(H, 'public', 'narracao.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    gaps = [cues[k + 1][0] - cues[k][1] for k in range(len(cues) - 1)]
    print(f'narração: {cues[0][0]:.2f} a {cues[-1][1]:.2f} s | vídeo: {dur:.2f} s | maior intervalo entre falas: {max(gaps):.2f} s')

if __name__ == '__main__': main()
