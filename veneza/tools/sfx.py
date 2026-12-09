"""Trilha de efeitos e música discreta do vídeo "Construindo Veneza" (tudo sintetizado aqui, sem amostras de terceiros).

Cada efeito dispara no instante do evento no 3D (src/eventos.json, mesmas contas do shader) ou na palavra que dispara a
animação em src/Video.jsx (src/timeline.json). Por baixo: água da lagoa o tempo todo e uma música leve de dedilhado.
Saída: out/sfx.wav (estéreo, 48 kHz). Uso: python3 tools/sfx.py"""
import json, os, wave
import numpy as np

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
EV = json.load(open(os.path.join(H, 'src', 'eventos.json')))
ROT = json.load(open(os.path.join(H, 'src', 'rotulos.json')))
SR = 48000; DUR = TL['dur']; T = EV['T']
rng = np.random.default_rng(7)

N = int((DUR + 1) * SR); out = np.zeros((N, 2))
def put(t, sig, gain=0.5, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    n = min(len(sig), N - i)
    out[i:i + n, 0] += sig[:n] * gain * np.sqrt((1 - pan) / 2) * 1.4142
    out[i:i + n, 1] += sig[:n] * gain * np.sqrt((1 + pan) / 2) * 1.4142

def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; return np.minimum(t / a, 1) * np.exp(-t / (d / 4 + 1e-6))
def lp(x, k=24): return np.convolve(x, np.ones(k) / k, 'same')
def hp(x, k=8): return x - lp(x, k)
def norm1(x): return x / (np.abs(x).max() + 1e-9)
def glide(f0, f1, d, a=0.01):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.minimum(t / a, 1) * np.minimum(1, (d - t) / 0.05)
def whoosh(d=0.5, rise=False, k=30):
    t = tt(d); x = lp(rng.standard_normal(len(t)), k)
    e = np.sin(np.pi * t / d) ** 2 if not rise else (t / d) ** 2 * (1 - np.clip((t - d * 0.9) / (d * 0.1), 0, 1))
    return norm1(x) * e
def boom(d=0.9, f=42):
    t = tt(d); return (np.sin(2 * np.pi * (f + 60 * np.exp(-t * 9)) * t) + 0.3 * lp(rng.standard_normal(len(t)), 60)) * env(len(t), 0.002, d)
def thump(d=0.22, f0=55):
    t = tt(d); return np.sin(2 * np.pi * (f0 + 25 * np.exp(-t * 20)) * t) * env(len(t), 0.004, d)
def plic(f=1800, d=0.12):
    t = tt(d); return np.sin(2 * np.pi * (f + 400 * np.exp(-t * 30)) * t) * env(len(t), 0.001, d)
def chime(f=1200, d=0.7):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t) + 0.2 * np.sin(2 * np.pi * f * 3.02 * t)) * env(len(t), 0.002, d) * 0.6
def arp(fs, gap=0.08, d=0.6):
    x = np.zeros(int((gap * len(fs) + d) * SR))
    for i, f in enumerate(fs):
        c = chime(f, d); a = int(i * gap * SR); x[a:a + len(c)] += c
    return x
def bloop(f=380, d=0.07):
    t = tt(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * t / d)) / SR) * env(len(t), 0.002, d)
def bubbles(d=1.0, dens=14, f0=250, f1=750):
    x = np.zeros(int(d * SR) + SR // 4)
    for _ in range(int(d * dens)):
        c = bloop(f0 + rng.random() * (f1 - f0), 0.04 + rng.random() * 0.06); a = int(rng.random() * d * SR); x[a:a + len(c)] += c * rng.uniform(0.3, 1)
    return x
def crackle(d=1.0, dens=60, k=3):
    x = np.zeros(int(d * SR) + 400)
    for _ in range(int(dens * d)):
        i = rng.integers(0, int(d * SR)); n = rng.integers(60, 380)
        x[i:i + n] += hp(rng.standard_normal(n), k) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.3, 1)
    return x
def mix(*xs):  # soma sinais de durações diferentes
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def click(d=0.03):
    t = tt(d); return hp(rng.standard_normal(len(t)), 3) * np.exp(-t / 0.004)

# ---------- sons de obra ----------
def knock(f=180, d=0.16):  # madeira batendo em madeira
    t = tt(d); body = np.sin(2 * np.pi * f * t) * 0.7 + np.sin(2 * np.pi * f * 2.7 * t) * 0.35 * np.exp(-t * 40)
    return body * env(len(t), 0.001, d) + np.pad(click(0.02), (0, max(0, len(t) - int(0.02 * SR))))[:len(t)] * 0.5
def stake_thud(f0):  # estaca entrando na lama
    return mix(thump(0.18, f0) * 0.9, norm1(lp(rng.standard_normal(len(tt(0.18))), 40)) * np.exp(-tt(0.18) / 0.04) * 0.35)
def plank(f=150):  # tábua assentada
    return knock(f, 0.2) * 0.8 + thump(0.2, 60) * 0.6
def stone():  # bloco de pedra encostando
    d = 0.32; s = norm1(crackle(d, 220, 2)[:int(d * SR)]) * np.exp(-tt(d) / 0.05) * 0.5
    return s + thump(d, 48) * 1.0
def brick(f=820):  # tijolo encaixando: estalo cerâmico curto
    d = 0.09; t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.3 * t)) * env(len(t), 0.0008, d) + np.pad(click(0.02), (0, len(t) - int(0.02 * SR))) * 0.6
def squelch(d=0.6):  # lama: ruído grave filtrado com bolhas
    t = tt(d); x = norm1(lp(rng.standard_normal(len(t)), 90)) * np.sin(np.pi * t / d) ** 0.7
    return x * 0.7 + bubbles(d, 18, 120, 320)[:len(t)] * 0.5
def splash(d=0.5):
    t = tt(d); return norm1(hp(lp(rng.standard_normal(len(t)), 6), 40)) * np.exp(-t / 0.12) * 0.7 + bubbles(d, 20, 300, 900)[:len(t)] * 0.3
def water(d):  # água da lagoa: ondas lentas e marulho
    n = int(d * SR); x = lp(rng.standard_normal(n), 70); m = 0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * np.arange(n) / SR + 1.0) ** 2
    lap = np.zeros(n)
    for k in np.arange(0.3, d, 0.9):
        a = int((k + rng.random() * 0.5) * SR); c = splash(0.35) * 0.18; lap[a:a + len(c)] += c[:max(0, n - a)]
    return norm1(x) * m * 0.8 + lap
def bird(f=3200):  # piado curto
    x = np.zeros(int(0.5 * SR)); a = 0
    for k in range(rng.integers(2, 4)):
        g = glide(f * rng.uniform(0.9, 1.1), f * rng.uniform(1.25, 1.5), 0.07) * np.sin(np.pi * tt(0.07) / 0.07); x[a:a + len(g)] += g; a += int(rng.uniform(0.09, 0.14) * SR)
    return x
def pop_ui(f=1400):  # rótulo aparecendo
    return mix(bloop(f * 0.5, 0.06) * 0.6, plic(f, 0.08) * 0.4)

# ---------- música discreta: dedilhado em ré maior, 96 bpm ----------
def pluck(f, d=0.9, b=1.0):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * k * t + k) * (0.55 ** (k - 1)) for k in range(1, 5))
    return x * np.minimum(t / 0.003, 1) * np.exp(-t * (2.6 + f / 500)) * b
def pad(fs, d):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * f * 1.003 * t + 1) for f in fs)
    return x * np.minimum(t / 0.6, 1) * np.minimum(1, (d - t) / 0.6)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
CHORDS = [[62, 66, 69], [57, 61, 64], [59, 62, 66], [55, 59, 62]]   # ré, lá, si menor, sol
music = np.zeros(N); beat = 60 / 96
for bar in range(int(DUR / (4 * beat)) + 2):
    t0 = bar * 4 * beat; ch = CHORDS[(bar // 2) % 4]; big = t0 >= 61.0
    # baixo nos tempos 1 e 3
    for b in (0, 2):
        a = int((t0 + b * beat) * SR)
        if a < N: s = pluck(NOTE(ch[0] - 24), 1.2) * 0.9; music[a:a + len(s)] += s[:max(0, N - a)]
    # arpejo em colcheias
    seq = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
    for k, m in enumerate(seq):
        a = int((t0 + k * beat / 2) * SR)
        if a < N: s = pluck(NOTE(m + (12 if big and k % 2 else 0)), 0.8, 0.55 if k % 2 else 0.7); music[a:a + len(s)] += s[:max(0, N - a)]
    a = int(t0 * SR)
    if a < N: s = pad([NOTE(m) for m in ch], 4 * beat) * 0.12 * (1.25 if big else 1.0); music[a:a + len(s)] += s[:max(0, N - a)]
music = lp(music, 3)
fade = np.minimum(np.arange(N) / SR / 1.2, 1) * np.clip((DUR + 0.2 - np.arange(N) / SR) / 1.5, 0, 1)
music *= fade
out[:, 0] += music * 0.24; out[:, 1] += music * 0.24

# ---------- ambiente ----------
w = water(DUR + 1); put(0, w, 0.16, -0.2); put(0, water(DUR + 1), 0.16, 0.25)
for tb in (0.8, 2.6, 4.1, 7.8, 10.2, 19.5, 22.4, 26.0):  # pássaros da lagoa enquanto ainda é natureza
    put(tb, bird(rng.uniform(2800, 3800)), 0.05, rng.uniform(-0.7, 0.7))

# ---------- terreno e problema ----------
put(T['outline'], arp([880, 1175, 1480], 0.07, 0.5), 0.16)                      # modo construção: contorno da casa
put(T['flag'] - 0.15, whoosh(0.25), 0.18, 0.3); put(T['flag'], thump(0.25, 90), 0.5, 0.3)
put(T['blockDrop'], whoosh(0.5, rise=True, k=18), 0.25)
put(T['blockLand'], boom(0.9, 45), 0.7); put(T['blockLand'], squelch(0.7), 0.45)
put(T['sink0'], squelch(2.8), 0.35, -0.3)
for k in range(5): put(T['sink0'] + 0.5 + k * 0.5, bubbles(0.4, 16, 140, 380), 0.25, -0.3)
put(T['sink0'] + 0.6, glide(70, 52, 1.6) * np.exp(-tt(1.6) / 0.9), 0.25, -0.3)  # rangido grave do bloco afundando

# ---------- estacas ----------
for t in EV['marretadas']:
    put(t, knock(140, 0.24), 0.55, -0.25); put(t, thump(0.3, 68), 0.55, -0.25)
put(T['stkWave'] - 0.2, whoosh(0.9, rise=True, k=14), 0.22)
for i, t in enumerate(EV['estacas']):
    put(t, stake_thud(60 + 30 * rng.random()), 0.06 + 0.03 * rng.random(), rng.uniform(-0.6, 0.6))
put(EV['estacas'][-1] + 0.05, boom(0.7, 40), 0.35)

# ---------- plataforma ----------
for t, layer in EV['vigas']:
    put(t, plank(130 + 25 * layer + 15 * rng.random()), 0.32, rng.uniform(-0.5, 0.5))

# ---------- construção ----------
for t in EV['pedras']: put(t, stone(), 0.55, rng.uniform(-0.3, 0.3))
for t in EV['tijolos']: put(t, brick(rng.uniform(700, 950)), 0.28, rng.uniform(-0.5, 0.5))
put(T['flood0'] - 0.3, whoosh(1.4, k=60), 0.35, 0.3); put(T['flood0'], splash(0.8), 0.4, 0.4)
put(T['flood0'] + 0.2, water(3.0), 0.25, 0.3)
put(T['flood1'], splash(0.7), 0.35, -0.1); put(T['flood1'] + 0.1, bubbles(1.5, 20, 200, 700), 0.2)
put(T['recede'] - 0.2, whoosh(1.2, k=60), 0.3, -0.2); put(T['recede'] + 0.2, bubbles(1.0, 14, 300, 900), 0.15)
put(T['roof'] + 0.55, thump(0.4, 75), 0.6); put(T['roof'] + 0.55, knock(220, 0.2), 0.3)
for k in range(5): put(T['det'] + k * 0.11, pop_ui(900 + 180 * k), 0.18, -0.4 + 0.2 * k)
put(44.33, arp([784, 988, 1175, 1568], 0.08, 0.8), 0.3)                          # "pronta!"

# ---------- expansão ----------
for t in EV['casas']: put(t, mix(bloop(rng.uniform(260, 520), 0.07), thump(0.12, 90) * 0.5), 0.11, rng.uniform(-0.8, 0.8))
put(T['canals'] - 0.1, whoosh(1.2, k=50), 0.3); put(T['canals'] + 0.2, bubbles(1.6, 24, 200, 800), 0.22)
for k in range(6): put(T['boats'] + 0.3 + k * 0.75, splash(0.4), 0.12, 0.4)     # remadas das gôndolas
for k in range(3):
    tb = T['bridges'] + 0.25 + k * 0.45; put(tb, stone(), 0.35, -0.4 + 0.4 * k); put(tb, pop_ui(700 + 150 * k), 0.15)
put(T['grow2'] - 0.3, whoosh(1.2, rise=True, k=20), 0.2)
put(T['grow3'] - 0.4, whoosh(1.0, rise=True, k=16), 0.22)

# ---------- revelação ----------
cf = norm1(crackle(0.6, 400, 2)); put(61.31, cf * np.exp(-np.arange(len(cf)) / SR / 0.15), 0.35)  # confete
put(61.31, arp([1046, 1318, 1568, 2093], 0.06, 0.9), 0.28)
put(T['veneza'] - 0.6, whoosh(0.7, rise=True, k=12), 0.3)
put(T['veneza'], boom(1.6, 38), 0.35)
put(T['veneza'], arp([587, 740, 880, 1175, 1480], 0.05, 1.6), 0.2)
sh = pad([NOTE(74), NOTE(78), NOTE(81), NOTE(86)], 5.5) * 0.25; put(T['veneza'], sh, 0.14)

# rótulos e notas na tela: um estalo suave quando cada um aparece
for r in ROT: put(r['t0'], pop_ui(1500), 0.08)
for t in (13.77, 15.6, 55.97): put(t, pop_ui(1100), 0.1)

out = np.tanh(out * 1.1) / 1.1
os.makedirs(os.path.join(H, 'out'), exist_ok=True)
pcm = (np.clip(out[:int(DUR * SR)], -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(H, 'out', 'sfx.wav'), 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
print('out/sfx.wav', round(len(pcm) / SR, 2), 's, pico', round(float(np.abs(out).max()), 3))
