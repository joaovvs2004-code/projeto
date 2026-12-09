"""Efeitos e música discreta do vídeo "A história do Palmeiras", tudo sintetizado aqui (sem amostras de terceiros).
Cada efeito dispara na palavra da narração que faz o elemento aparecer (src/timeline.json). Saída: out/sfx.wav. Uso: python3 tools/sfx.py"""
import json, os, wave
import numpy as np

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
SR = 48000; DUR = TL['dur']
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


S = TL['S']; WORDS = TL['words']
import re
def norm(s): return re.sub(r'[^a-zà-ú0-9]', '', s.lower())
def W(word, n=0, after=0):
    x = norm(word)
    for exact in (True, False):
        seen = 0
        for o in WORDS:
            if o['t'] < after: continue
            y = norm(o['w'])
            if (y == x if exact else y.startswith(x)):
                if seen == n: return o['t']
                seen += 1
    raise KeyError(word)
def pop_ui(f=1400): return mix(bloop(f * 0.5, 0.06) * 0.6, plic(f, 0.08) * 0.4)
def stamp(): return mix(thump(0.25, 70) * 0.9, click(0.03) * 0.5)
def tick(): return plic(2400, 0.03)
def crowd(d=3.0):  # torcida: ruído largo com ondulação
    t = tt(d); x = norm1(lp(rng.standard_normal(len(t)), 9) - lp(rng.standard_normal(len(t)), 120))
    m = (1 - np.exp(-t / 0.25)) * np.clip((d - t) / 1.4, 0, 1) * (0.8 + 0.2 * np.sin(2 * np.pi * 1.7 * t))
    return x * m
def wave_sea(d):
    n = int(d * SR); x = lp(rng.standard_normal(n), 60); m = 0.5 + 0.5 * np.sin(2 * np.pi * 0.12 * np.arange(n) / SR) ** 2
    return norm1(x) * m * np.minimum(np.arange(n) / SR / 0.8, 1) * np.clip((d - np.arange(n) / SR) / 0.8, 0, 1)
def bird(f=3200):
    x = np.zeros(int(0.5 * SR)); a = 0
    for k in range(rng.integers(2, 4)):
        g = glide(f * rng.uniform(0.9, 1.1), f * rng.uniform(1.25, 1.5), 0.07) * np.sin(np.pi * tt(0.07) / 0.07); x[a:a + len(g)] += g; a += int(rng.uniform(0.09, 0.14) * SR)
    return x
def plane(d=3.5):
    t = tt(d); x = norm1(lp(rng.standard_normal(len(t)), 25)) * np.sin(np.pi * t / d) ** 2
    return x * 0.7 + glide(160, 120, d) * np.sin(np.pi * t / d) ** 2 * 0.2

# ---------- música: pulso épico leve em lá menor, 100 bpm ----------
def pluck(f, d=0.9, b=1.0):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * k * t + k) * (0.55 ** (k - 1)) for k in range(1, 5))
    return x * np.minimum(t / 0.003, 1) * np.exp(-t * (2.6 + f / 500)) * b
def pad(fs, d):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * f * 1.003 * t + 1) for f in fs)
    return x * np.minimum(t / 0.6, 1) * np.minimum(1, (d - t) / 0.6)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]   # lá m, fá, dó, sol
music = np.zeros(N); beat = 0.6
def add(a, s):
    if 0 <= a < N: music[a:a + len(s)] += s[:N - a]
for bar in range(int(DUR / (4 * beat)) + 2):
    t0 = bar * 4 * beat; ch = CHORDS[bar % 4]; big = S['ano2026'] <= t0 < S['ambicao'] or t0 >= S['toluca']
    for b in range(4):  # bumbo leve
        if b % 2 == 0 or big: add(int((t0 + b * beat) * SR), thump(0.25, 52) * (0.7 if b % 2 == 0 else 0.4))
    add(int(t0 * SR), pluck(NOTE(ch[0] - 24), 1.6) * 0.9)
    seq = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
    for k, m in enumerate(seq): add(int((t0 + k * beat / 2) * SR), pluck(NOTE(m + 12), 0.7, 0.5 if k % 2 else 0.65))
    add(int(t0 * SR), pad([NOTE(m) for m in ch], 4 * beat) * (0.16 if big else 0.11))
music = lp(music, 3)
music *= np.minimum(np.arange(N) / SR / 1.0, 1) * np.clip((DUR + 0.1 - np.arange(N) / SR) / 1.6, 0, 1)
out[:, 0] += music * 0.22; out[:, 1] += music * 0.22

# ---------- transições ----------
for k in list(S)[1:-1]:
    put(S[k] - 0.25, whoosh(0.45), 0.22, rng.uniform(-0.4, 0.4))
def tag(w, n=0, after=0, g=0.09):
    try: put(W(w, n, after), pop_ui(rng.uniform(1100, 1700)), g, rng.uniform(-0.3, 0.3))
    except KeyError: pass
def kick(t): put(t, thump(0.12, 120), 0.5); put(t, click(0.02), 0.4)
def roar(t, d=3.0, g=0.22): put(t, crowd(d), g, -0.35); put(t + 0.07, crowd(d), g, 0.35)
def amb(a, b, g=0.05):  # torcida ao fundo nas cenas de estádio
    d = b - a; put(a, crowd(d + 0.6), g, -0.4); put(a, crowd(d + 0.6), g, 0.4)
KICK, HIT = 0.3, 0.72
# ---------- abertura: o lance e a comemoração ----------
amb(0, S['rewind'] + 1.5, 0.07)
T0 = 0.05; kick(T0 + KICK); put(T0 + KICK, whoosh(0.4, k=10), 0.12)
put(T0 + HIT, boom(1.0, 46), 0.4); roar(T0 + HIT, 3.2, 0.26)
tag('dois'); put(W('mundo'), arp([784, 988, 1175, 1568], 0.06, 0.9), 0.18)
# ---------- volta no tempo: fita rebobinando ----------
r0 = W('história') - 0.1; d = S['origem'] - r0
put(r0, glide(900, 160, d) * 0.5 + norm1(hp(rng.standard_normal(int(d * SR)), 4)) * 0.25 * np.sin(np.pi * tt(d) / d), 0.2)
for k in np.arange(0, d - 0.3, 0.09): put(r0 + k, tick(), 0.05)
tag('você')
# ---------- 1914 ----------
tag('século'); put(W('1914'), stamp(), 0.45); tag('palestra'); tag('italia')
for k in np.arange(S['origem'] + 0.4, S['nome'] - 0.3, 1 / 1.3): put(k, thump(0.1, 160), 0.18)
# ---------- desafios e mudança de nome ----------
put(W('desafios') - 0.1, boom(1.6, 34), 0.35); put(W('desafios'), norm1(lp(rng.standard_normal(int(2.5 * SR)), 30)) * np.exp(-tt(2.5) / 0.8), 0.12)
tag('históricos')
cai = W('nome') - 0.1
for i in range(15): put(cai + i * 0.05 + 0.35, mix(thump(0.08, 140 + 10 * i) * 0.6, click(0.02) * 0.5), 0.2, -0.6 + i * 0.08)
put(W('nome') + 0.25, stamp(), 0.45); tag('mudar')
# ---------- 1942 ----------
put(W('1942'), stamp(), 0.45)
tp = W('palmeiras', 0, 19)
for k in np.arange(W('nasceu'), tp, 0.075): put(k, click(0.015), 0.18, rng.uniform(-0.2, 0.2))
put(tp - 0.15, whoosh(0.9, rise=True, k=14), 0.2); put(tp + 0.2, arp([523, 659, 784, 1047, 1319], 0.07, 1.2), 0.2)
roar(tp + 0.6, 2.0, 0.08)
# ---------- trajetória: passos na escada ----------
for k in range(6): put(S['grandeza'] + 0.3 + k * (S['tacas'] - 0.5 - S['grandeza']) / 6, mix(thump(0.12, 90), plic(900 + 120 * k, 0.08) * 0.3), 0.3)
tag('trajetória'); put(W('gigantesca'), boom(0.8, 50), 0.25)
# ---------- as taças: 12, 5, 4 ----------
for w, n in (('12', 12), ('cinco', 5), ('quatro', 4)):
    at = W(w) - 0.12; put(at, chime(1047, 0.9), 0.18); put(at, thump(0.2, 80), 0.3)
    for i in range(n): put(at + i * 0.05, plic(1600 + 40 * i, 0.05), 0.07)
# ---------- 2026 ----------
at = W('2026') - 0.1; put(at, boom(1.2, 42), 0.4); amb(S['ano2026'], S['ambicao'], 0.06)
for dt in (0.1, 0.35, 0.7, 1.1, 1.4, 1.9, 2.3):
    c = norm1(crackle(0.7, 260, 2)); put(at + dt, c * np.exp(-np.arange(len(c)) / SR / 0.25), 0.12, rng.uniform(-0.6, 0.6)); put(at + dt, thump(0.15, 70), 0.15)
tag('história', 0, 33)
# ---------- as três comemorações ----------
for w, n, after in (('paulista', 0, 0), ('levantar', 0, 0), ('taça', 0, 0)):
    t1 = W(w, n, after) - 0.1; roar(t1, 2.4, 0.2); put(t1, arp([659, 880, 1109, 1319], 0.06, 0.9), 0.16)
    c = norm1(crackle(0.7, 300, 2)); put(t1, c * np.exp(-np.arange(len(c)) / SR / 0.2), 0.14)
    put(t1 + 0.05, chime(1319, 0.8), 0.12)
tag('verdão')
# ---------- três conquistas ----------
put(W('três') - 0.1, boom(1.0, 48), 0.3); roar(S['tres'], 3.5, 0.12); tag('inesquecível')
put(W('três') - 0.1, arp([523, 659, 784, 1047], 0.08, 1.2), 0.18)
# ---------- ambição ----------
put(W('ambição') - 0.3, whoosh(0.8, rise=True, k=12), 0.25); put(W('ambição'), boom(0.8, 44), 0.25); tag('não', 0, 47)
put(S['toluca'] - 0.5, mix(thump(0.12, 90), plic(1500, 0.08) * 0.3), 0.3)
# ---------- Toluca ----------
TG = S['toluca'] + 0.35; amb(S['toluca'], S['avancou'], 0.07)
kick(TG + KICK); put(TG + HIT, boom(1.0, 46), 0.4); roar(TG + HIT, 3.0, 0.26)
for w, after in (('2', 52), ('1', 52)): put(W(w, 0, after), mix(plic(880, 0.12), plic(1320, 0.12) * 0.6), 0.25)
tag('nesta'); tag('venceu')
for w in ('flaco', 'ramón'): put(W(w) - 0.05, mix(thump(0.15, 90), pop_ui(1500)), 0.25)
# ---------- caminho na Copa Intercontinental ----------
tag('intercontinental'); put(W('avançou'), stamp(), 0.4)
put(W('mamelodi') - 0.2, mix(thump(0.2, 70), pop_ui(1200)), 0.3); tag('se', 0, 62)
put(W('psg') - 0.1, boom(0.9, 42), 0.3); put(W('psg') - 0.1, pop_ui(1000), 0.15); tag('decisão')
# ---------- final ----------
amb(S['final'], S['fim'], 0.06)
tv = W('verde'); put(tv - 0.1, whoosh(1.3, rise=True, k=16), 0.2); put(tv, arp([587, 740, 880, 1175, 1480], 0.07, 1.4), 0.2)
put(W('comente') - 0.15, pop_ui(1300), 0.15); put(W('curta') - 0.05, pop_ui(1500), 0.15)
sg = W('siga'); put(sg + 0.3, click(0.03), 0.6); put(sg + 0.35, plic(1900, 0.1), 0.3); put(sg + 0.55, arp([1319, 1760], 0.06, 0.5), 0.14)

out = np.tanh(out * 1.1) / 1.1
os.makedirs(os.path.join(H, 'out'), exist_ok=True)
pcm = (np.clip(out[:int(DUR * SR)], -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(H, 'out', 'sfx.wav'), 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
print('out/sfx.wav', round(len(pcm) / SR, 2), 's, pico', round(float(np.abs(out).max()), 3))
