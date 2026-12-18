"""Sincroniza a narração do Energético no mesmo formato do vídeo do Raio.

Entrada: narracao/elevenlabs-composicao.mp3 (a voz como foi gravada) e narracao/palavras-whisper.json (tempo de cada
palavra). O texto das legendas vem de src/timeline.json; a pergunta de abertura, que está no áudio, entra como primeira fala.
O que faz:
  1. acha onde a voz fala (energia de 300 a 3400 Hz), em trechos contínuos, como no vídeo do Raio;
  2. cola os trechos na ordem: entre falas, GAP segundos de silêncio; dentro de uma fala, a pausa vira no máximo PAUSA_MAX.
     A voz não é acelerada nem esticada: cada trecho mantém a duração original;
  3. alinha as palavras do texto das legendas com as palavras do Whisper, e o tempo de cada palavra sai do mapa
     trecho -> saída, então a legenda cai exatamente sobre a fala;
  4. grava public/narracao.wav e reescreve src/timeline.json (falas, cenas, duração, fim das legendas);
  5. remapeia sfx.json: cada efeito anda junto com a cena a que pertence, então continua no mesmo ponto da ação.
Uso: python3 tools/sincroniza_narracao.py   (parte dos arquivos originais; restaure-os antes de rodar de novo)"""
import json, os, re, subprocess, wave
import numpy as np

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TLP = os.path.join(H, 'src', 'timeline.json'); SFXP = os.path.join(H, 'sfx.json')
SR = 48000; HOP = 0.01
INICIO, GAP, PAUSA_MAX = 0.3, 0.1, 0.2     # mesmos valores do vídeo do Raio
W_MIN_GAP, W_MIN_LEN = 0.09, 0.05          # trechos de voz separados por menos que isso viram um só
PRE, POS = 0.03, 0.06                        # respiro mantido antes e depois de cada trecho de voz
FIM = 1.3                                    # tela final depois da última palavra (mesmo valor do Raio)
HOOK_TXT = 'O que acontece no seu corpo quando você toma *energético?*'


def load(path):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def band_env(x):  # energia da voz a cada 10 ms (300 a 3400 Hz), 0..1
    n = int(HOP * SR); fr = len(x) // n; X = x[:fr * n].reshape(fr, n) * np.hanning(n)
    S = np.abs(np.fft.rfft(X, axis=1)); fq = np.fft.rfftfreq(n, 1 / SR)
    e = np.sqrt((S[:, (fq > 300) & (fq < 3400)] ** 2).sum(1)); return e / (e.max() + 1e-9)


def regions(e):  # trechos de voz [início, fim] em segundos
    thr = max(0.03, np.percentile(e, 20) * 3)
    on = e > thr; reg = []; i = 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            reg.append([i * HOP, j * HOP]); i = j
        else: i += 1
    out = []
    for r in reg:
        if out and r[0] - out[-1][1] < W_MIN_GAP: out[-1][1] = r[1]
        else: out.append(r)
    return [r for r in out if r[1] - r[0] >= W_MIN_LEN]


def norm(s):
    return re.sub(r'\W', '', s.replace('-', '')).lower()


def align(a, b):
    """Distância de edição entre duas listas de palavras normalizadas. Devolve {i_a: j_b} das palavras pareadas."""
    n, m = len(a), len(b)
    D = np.zeros((n + 1, m + 1)); T = np.zeros((n + 1, m + 1), dtype=int)
    D[:, 0] = np.arange(n + 1); D[0, :] = np.arange(m + 1); T[1:, 0] = 1; T[0, 1:] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            opts = [D[i - 1, j - 1] + (0 if a[i - 1] == b[j - 1] else 1), D[i - 1, j] + 1, D[i, j - 1] + 1]
            k = int(np.argmin(opts)); D[i, j] = opts[k]; T[i, j] = k
    pairs = {}; i, j = n, m
    while i > 0 or j > 0:
        k = T[i, j]
        if k == 0: pairs[i - 1] = j - 1; i -= 1; j -= 1
        elif k == 1: i -= 1
        else: j -= 1
    return pairs


def main():
    TL = json.load(open(TLP)); SF = json.load(open(SFXP))
    W = json.load(open(os.path.join(H, 'narracao', 'palavras-whisper.json')))
    old_cues = TL['cues']; old_scenes = TL['scenes']
    lines = [HOOK_TXT] + [c[1] for c in old_cues]
    toks = [l.replace('*', '').split(' ') for l in lines]
    flat = [(li, k) for li, t in enumerate(toks) for k in range(len(t))]     # (linha, posição na linha)
    pairs = align([norm(w) for t in toks for w in t], [norm(w[2]) for w in W])
    n_tok = len(flat); n_w = len(W)
    line_w = [None] * n_w                       # linha de cada palavra do Whisper
    for i, j in pairs.items(): line_w[j] = flat[i][0]
    last = 0
    for j in range(n_w):
        if line_w[j] is None: line_w[j] = last
        else: last = line_w[j]
    # trechos de voz do áudio, cada um com a fala a que pertence (a do Whisper que mais se sobrepõe)
    x = load(os.path.join(H, 'narracao', 'elevenlabs-composicao.mp3'))
    R = regions(band_env(x)); K = len(R)
    A = [a for a, b in R]; B = [b for a, b in R]
    line_r = []; prev = 0
    for a, b in R:
        best, ov_best = None, 0.0
        for j in range(n_w):
            ov = min(b, W[j][1]) - max(a, W[j][0])
            if ov > ov_best: best, ov_best = line_w[j], ov
        if best is None: best = prev
        line_r.append(best); prev = best
    # posição de saída de cada trecho: mesmas regras do Raio
    O = [0.0] * K; O[0] = INICIO
    for k in range(1, K):
        dur_prev = B[k - 1] - A[k - 1]
        if line_r[k] != line_r[k - 1]: gap = GAP
        else: gap = min(max(A[k] - B[k - 1], 0.0), PAUSA_MAX)
        O[k] = O[k - 1] + dur_prev + gap
    out_end = O[-1] + (B[-1] - A[-1])
    y = np.zeros(int((out_end + 0.6) * SR), np.float32)
    for k in range(K):
        s = max(0.0, A[k] - PRE); e = min(len(x) / SR, B[k] + POS)
        seg = x[int(s * SR):int(e * SR)].copy(); fd = min(int(0.008 * SR), len(seg) // 2)
        if fd > 0:
            seg[:fd] *= np.linspace(0, 1, fd); seg[-fd:] *= np.linspace(1, 0, fd)
        p = int(round((O[k] - (A[k] - s)) * SR)); y[p:p + len(seg)] += seg[:max(0, len(y) - p)]
    y = y[:int(out_end * SR)]; y = y / (np.abs(y).max() + 1e-9) * 0.89

    def tmap(t, end=False):      # tempo da fonte -> tempo de saída
        for k in range(K):
            if t <= B[k]:
                if t >= A[k]: return O[k] + (t - A[k])
                return O[k - 1] + (B[k - 1] - A[k - 1]) if (end and k > 0) else O[k]
        return out_end
    tt = {}
    for i, j in pairs.items():
        a0 = tmap(W[j][0]); b0 = tmap(W[j][1], end=True)
        tt[i] = (a0, max(b0, a0 + 0.02))
    cues = []
    for li, t in enumerate(toks):
        idx = [k for k in range(n_tok) if flat[k][0] == li]
        times = [[round(tt[k][0], 3), round(tt[k][1], 3)] for k in idx]
        cues.append([round(times[0][0], 3), lines[li], times])
    # cenas: cada uma continua com a mesma distância da fala a que pertence
    old_t0 = [c[0] for c in old_cues]; new_t0 = [c[0] for c in cues]
    new_scenes = []; old_st = []; new_st = []
    for idx_s, (st, name) in enumerate(old_scenes):
        if idx_s == 0: new_s = 0.0
        else:
            m = int(np.argmin([abs(st - t) for t in old_t0]))
            new_s = new_t0[m + 1] + (st - old_t0[m])
        new_scenes.append([round(new_s, 3), name]); old_st.append(st); new_st.append(new_s)
    # efeitos: cada um anda com a cena onde estava
    for e_ in SF['ev']:
        k = max((q for q in range(len(old_st)) if old_st[q] <= e_['t'] + 1e-9), key=lambda q: old_st[q])
        e_['t'] = round(e_['t'] + (new_st[k] - old_st[k]), 3)
    last_end = cues[-1][2][-1][1]
    TL['cues'] = cues; TL['scenes'] = new_scenes
    TL['dur'] = round(last_end + FIM, 3)          # o filme termina FIM segundos depois da última palavra (como no Raio)
    TL['capEnd'] = round(last_end + 0.3, 3)
    SF['dur'] = TL['dur']
    json.dump(TL, open(TLP, 'w'), ensure_ascii=False, indent=1)
    json.dump(SF, open(SFXP, 'w'), ensure_ascii=False, indent=1)
    w = wave.open(os.path.join(H, 'public', 'narracao.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    gaps = [cues[k + 1][0] - cues[k][2][-1][1] for k in range(len(cues) - 1)]
    print(f'trechos de voz: {K} | palavras pareadas: {len(pairs)} de {n_tok}')
    for k, c in enumerate(cues):
        print(f'fala {k + 1:2d}: {c[0]:6.2f}-{c[2][-1][1]:6.2f} | {c[1][:60]}')
    print(f'narração: {cues[0][0]:.2f} a {cues[-1][2][-1][1]:.2f} s | vídeo: {TL["dur"]:.2f} s | '
          f'maior intervalo entre falas: {max(gaps):.2f} s')


if __name__ == '__main__':
    main()
