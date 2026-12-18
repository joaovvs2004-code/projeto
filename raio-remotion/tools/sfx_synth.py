"""Efeitos sonoros sintéticos do vídeo do raio: trovões, chuva (só nas cenas de tempestade), descargas elétricas,
coração e monitor, transições. Sem música contínua. Todos os tempos vêm das falas e palavras de src/timeline.json,
com a mesma conta de src/Video.jsx, então os sons acompanham o vídeo quando os tempos da narração real entram.
Saída: out/sfx_synth.wav (estéreo, 48 kHz). Uso: python3 tools/sfx_synth.py"""
import json, os, wave
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
SR = 48000; FPS = 30
rng = np.random.default_rng(7)

# ---- mesmos tempos do Video.jsx ----
CUES = []
for c in TL['cues']:
    t0, t1, text = c[0], c[1], c[2]
    ws = [w.replace('*', '') for w in text.split(' ')]
    if len(c) > 3: wt = [x[0] for x in c[3]]
    else:
        tot = sum(len(w) + 1 for w in ws); acc = t0; wt = []
        for w in ws: wt.append(acc); acc += (len(w) + 1) / tot * (t1 - t0)
    CUES.append((t0, t1, ws, wt))
LAST = CUES[-1]; DUR = LAST[1] + TL['end']
SC = {}
for i, (k, name) in enumerate(TL['scenes']): SC[name] = 0 if i == 0 else round((CUES[k][0] - 0.05) * FPS) / FPS   # SCENE_LEAD do Video.jsx
SC['end'] = round((LAST[1] + 0.15) * FPS) / FPS
def A(i, u=0): return CUES[i][0] + u * (CUES[i][1] - CUES[i][0])
def W(i, word, n=0):
    seen = 0
    for w, t in zip(CUES[i][2], CUES[i][3]):
        if w.lower().startswith(word.lower()):
            if seen == n: return t
            seen += 1
    raise KeyError(word)

N = int(DUR * SR) + SR; out = np.zeros((N, 2))
def put(t, sig, gain=0.6, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    n = min(len(sig), N - i)
    out[i:i + n, 0] += sig[:n] * gain * (1 - pan) ** 0.5
    out[i:i + n, 1] += sig[:n] * gain * (1 + pan) ** 0.5

def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; return np.minimum(t / a, 1) * np.exp(-t / (d / 4 + 1e-6))
def lp(x, k=24): return np.convolve(x, np.ones(k) / k, 'same')
def hp(x, k=8): return x - lp(x, k)
def brown(n):
    x = np.cumsum(rng.standard_normal(n)); x = x - lp(x, 2400); return x / (np.abs(x).max() + 1e-9)

def crack(d=0.35):  # estalo seco do raio
    t = tt(d); x = hp(rng.standard_normal(len(t)), 5)
    flick = 0.6 + 0.4 * (np.sin(2 * np.pi * 70 * t) > 0)
    return x * flick * env(len(t), 0.0008, d) * 0.9
def rumble(d=3.0, k=600):  # ronco do trovão
    t = tt(d); x = lp(brown(len(t)), k // 6) + 0.4 * lp(rng.standard_normal(len(t)), k)
    mod = 0.55 + 0.45 * lp(np.abs(rng.standard_normal(len(t))), 6000) * 3
    e = np.minimum(t / 0.08, 1) * np.exp(-t / (d * 0.35))
    x = x * mod * e; return x / (np.abs(x).max() + 1e-9)
def thunder(d=3.0, near=True):
    x = rumble(d)
    if near: c = crack(0.4); x[:len(c)] += c * 1.2
    return x * 0.9
def boom(d=0.9):
    t = tt(d); return (np.sin(2 * np.pi * (42 + 60 * np.exp(-t * 9)) * t) + 0.3 * lp(rng.standard_normal(len(t)), 60)) * env(len(t), 0.002, d)
def whoosh(d=0.5, rise=False):
    t = tt(d); x = lp(rng.standard_normal(len(t)), 30 if not rise else 14)
    e = np.sin(np.pi * t / d) ** 2 if not rise else (t / d) ** 2 * (1 - np.clip((t - d * 0.9) / (d * 0.1), 0, 1))
    return x * e * 1.6
def zapsnd(d=0.25):  # descarga elétrica curta
    t = tt(d); x = rng.standard_normal(len(t)) * (np.sin(2 * np.pi * 120 * t) > 0.3) + 0.5 * np.sign(np.sin(2 * np.pi * 60 * t))
    return hp(x, 3) * env(len(t), 0.001, d) * 0.6
def buzz(d=0.6, f=110):  # zumbido elétrico subindo
    t = tt(d); fq = f * (1 + t / d); ph = 2 * np.pi * np.cumsum(fq) / SR
    x = np.sign(np.sin(ph)) * 0.4 + rng.standard_normal(len(t)) * 0.25 * (np.sin(2 * np.pi * 30 * t) > 0)
    return x * (t / d) ** 1.5
def crackle(d=1.0, dens=60):  # estalidos (faíscas, chiado)
    x = np.zeros(int(d * SR))
    for _ in range(int(dens * d)):
        i = rng.integers(0, len(x) - 400); n = rng.integers(60, 380)
        x[i:i + n] += hp(rng.standard_normal(n), 3) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.3, 1)
    return x * 0.5
def rainbed(d):
    n = int(d * SR); x = hp(rng.standard_normal(n), 3) * 0.5 + lp(rng.standard_normal(n), 6) * 0.5
    drops = crackle(d, 140) * 0.4
    e = np.minimum(np.arange(n) / (0.4 * SR), 1) * np.minimum((n - np.arange(n)) / (0.4 * SR), 1)
    return (x + drops) * e * 0.5
def thump(d=0.22, f0=55):  # batida do coração
    t = tt(d); return np.sin(2 * np.pi * (f0 + 25 * np.exp(-t * 20)) * t) * env(len(t), 0.004, d)
def beep(f=1000, d=0.08):
    t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.01) * 0.35
def plic(f=1800, d=0.09):
    t = tt(d); return np.sin(2 * np.pi * (f + 400 * np.exp(-t * 30)) * t) * env(len(t), 0.001, d) * 0.5
def chime(f=1200, d=0.6):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t)) * env(len(t), 0.002, d) * 0.4
def mix(x, c, a):
    if a + len(c) > len(x): x = np.concatenate([x, np.zeros(a + len(c) - len(x))])
    x[a:a + len(c)] += c; return x
def arp(fs, gap=0.09, d=0.5):
    x = np.zeros(int((gap * len(fs) + d) * SR))
    for i, f in enumerate(fs): x = mix(x, chime(f, d), int(i * gap * SR))
    return x
def glitch(d=0.45):
    t = tt(d); x = rng.standard_normal(len(t)); gate = (np.sin(2 * np.pi * (40 - 30 * t / d) * t) > 0.2)
    x = np.round(x * 3) / 3 * gate
    return (x * 0.5 + np.sin(2 * np.pi * np.cumsum(500 - 400 * t / d) / SR) * 0.4) * np.minimum(1, (d - t) / 0.05)
def breath(d=1.2):
    t = tt(d); return lp(rng.standard_normal(len(t)), 40) * np.sin(np.pi * t / d) ** 2 * 0.8
def ring(d=0.9):  # telefone tocando (curto)
    t = tt(d); tone = np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)
    return tone * (np.sin(2 * np.pi * 20 * t) > 0) * np.minimum(1, (d - t) / 0.05) * 0.18
def tinnitus(d=1.4):
    t = tt(d); return np.sin(2 * np.pi * 5200 * t) * np.exp(-t / (d * 0.4)) * np.minimum(1, t / 0.02) * 0.12

# ---- 1. gancho ----
h = SC['hook']; sY = W(1, 'você')
put(h + 0.02, thunder(3.2), 0.95)                                   # primeiro raio, no primeiro quadro
put(h + 0.30, crack(0.3), 0.45, pan=-0.5)
put(h + 0.12, whoosh(0.35), 0.35)                                   # título entra
put(W(0, 'Sol') - 0.05, thunder(2.2, near=False), 0.55, pan=0.4)
put(W(0, 'cinco'), boom(0.7), 0.55); put(W(0, 'cinco') + 0.02, plic(1500), 0.4)
a0 = W(1, 'atingir') + 0.15
put(a0, buzz(max(0.25, sY - a0)), 0.35)                             # raio vindo na sua direção
put(sY, thunder(2.6), 1.0); put(sY, boom(1.0), 0.8)
put(h, rainbed(SC['coracao'] - h), 0.16)                            # chuva: gancho e descarga
# ---- 2. descarga ----
d = SC['descarga']; pS = W(2, 'procura'); hit = W(2, 'pode')
put(d, whoosh(0.4), 0.35); put(d + 0.4, plic(900, 0.12), 0.35)     # piscar de olhos
put(W(2, 'uma'), plic(1500), 0.3)
steps = 9
for k in range(steps):                                             # o raio descendo em degraus, procurando o caminho
    put(pS + (hit - pS - 0.1) * k / steps, zapsnd(0.12), 0.22, pan=(k % 3 - 1) * 0.3)
put(pS, crackle(max(0.3, hit - pS), 40), 0.25)
put(hit, thunder(3.0), 1.0); put(hit, zapsnd(0.5), 0.5); put(hit + 0.1, crackle(1.1, 70), 0.35)
# ---- 3. coração ----
c = SC['coracao']; cur = W(3, 'corrente'); chaos = W(3, 'bagunçar'); stop = W(3, 'causar')
put(c, whoosh(0.4), 0.3)
k = 0
while True:                                                        # batidas e bipe do monitor no pico do traçado
    tb = c + k * 0.82 + 0.287
    if tb >= c + (chaos - c): break
    if tb > c + 0.1: put(tb - 0.06, thump(0.2, 55), 0.55); put(tb + 0.16, thump(0.18, 48), 0.35); put(tb, beep(1000, 0.07), 0.22)
    k += 1
tz = cur
while tz < stop + 0.4:                                             # choques chegando ao coração (como no vídeo)
    for i in range(4): put(tz + i * 0.16, zapsnd(0.2), 0.25, pan=[-0.6, 0.6, -0.4, 0.4][i])
    tz += 0.5
tb = chaos
while tb < stop:                                                   # batimento caótico e alarme
    put(tb, thump(0.12, 60), 0.3 + 0.2 * rng.random()); tb += 0.11 + 0.12 * rng.random()
for i, tb in enumerate(np.arange(chaos, stop, 0.4)): put(tb, beep(1400 if i % 2 else 1100, 0.12), 0.18)
put(stop, beep(1000, 1.3), 0.16)                                   # linha reta (curta, abaixo da voz)
put(stop, boom(0.8), 0.5)
# ---- 4. sistema nervoso ----
nv0 = SC['nervos']; nv = W(4, 'sistema'); rs = W(4, 'interromper'); rsp = rs + 0.45
put(nv0, whoosh(0.4), 0.3); put(nv, crackle(1.2, 50), 0.3); put(nv, zapsnd(0.3), 0.35)
for tb in np.arange(rs - 0.4, rsp, 1.2): put(tb, breath(1.1), 0.25)
put(rsp + 0.1, boom(0.6), 0.4); put(rsp + 0.1, glitch(0.35), 0.18)
# ---- 5. pele ----
p0 = SC['pele']; bq = W(5, 'queimaduras'); gl = W(5, 'galhos'); lb = W(5, 'Lichtenberg')
put(p0, whoosh(0.4), 0.3)
put(bq, crackle(0.9, 120) * np.linspace(1, 0.3, int(0.9 * SR)), 0.35)   # chiado das queimaduras
put(gl - 0.3, crackle(lb + 0.6 - gl + 0.3, 70), 0.25)                     # marcas crescendo
put(lb, chime(1400, 0.6), 0.3)
# ---- 6. ouvido ----
o0 = SC['ouvido']; wv = W(6, 'onda'); rp = W(6, 'romper')
put(o0, whoosh(0.4), 0.3); put(wv, whoosh(0.7, rise=True), 0.4); put(wv + 0.2, boom(0.8), 0.6)
put(rp, crack(0.3), 0.5); put(rp + 0.05, tinnitus(1.3), 0.6)
# ---- 7. surpresa ----
s0 = SC['surpresa']; n9 = W(7, 'nove'); sb = W(7, 'sobrevivem')
put(s0, whoosh(0.4), 0.3); put(s0 + 0.15, arp([784, 988, 1175], 0.07), 0.3)
for i in range(10): put(n9 - 0.3 + i * 0.05, plic(1100 + i * 40, 0.06), 0.2)
for i in range(9): put(n9 + 0.25 + i * 0.12, chime(1000 + i * 90, 0.35), 0.18)
put(sb, arp([1047, 1319, 1568, 2093], 0.08, 0.6), 0.35)
# ---- 8. superfície e sequelas ----
f0 = SC['superficie']; fo = W(8, 'por'); sq = A(9); dr = W(9, 'dor'); mm = W(9, 'memória')
put(f0, whoosh(0.4), 0.3)
put(fo - 0.3, crackle(sq - fo + 0.6, 55), 0.28); put(fo - 0.3, buzz(0.5, 90), 0.2)
put(sq, boom(0.7), 0.4)
for i in range(3): put(dr + i * 0.75, thump(0.25, 45), 0.4)
put(mm, glitch(0.4), 0.25)
# ---- 9. socorro ----
s9 = SC['socorro']; tc = W(10, 'Pode'); nf = W(10, 'não'); ch = A(11); ms = W(11, 'comece')
put(s9, whoosh(0.4), 0.3); put(tc + 0.05, plic(1200, 0.1), 0.35); put(nf, plic(1700), 0.35)
put(ch, ring(0.9), 0.5); put(ch + 1.2, ring(0.9), 0.35)
tb = ms
while tb < SC['trovao'] - 0.1: put(tb + 0.135, thump(0.14, 70), 0.35); tb += 1 / 1.85
# ---- 10. trovão ----
v0 = SC['trovao']; tv = W(12, 'trovão'); pt = W(12, 'perto')
put(v0, rainbed(SC['final'] - v0 + 0.3), 0.16)
for s in [A(12) + 0.2, tv - 0.3, pt + 0.4]: put(s, thunder(2.4, near=False), 0.6, pan=-0.5)
put(pt, boom(0.8), 0.45)
# ---- 11. final ----
e0 = SC['final']; cm = W(13, 'Comente')
put(e0, whoosh(0.45), 0.3)
for a in [A(13) + 0.6, A(13) + 1.3]: put(a, plic(1800, 0.05), 0.3)
put(cm, arp([1319, 1568, 2093], 0.07), 0.4)
# ---- tela final ----
e = SC['end']
put(e, whoosh(0.4), 0.4); put(e + 0.1, boom(0.9), 0.6); put(e + 0.3, arp([523, 659, 784, 1047], 0.12, 0.6), 0.45)

out = out[:int(DUR * SR)]
peak = np.abs(out).max() or 1; out = out / peak * 0.85
path = os.path.join(H, 'out', 'sfx_synth.wav'); os.makedirs(os.path.dirname(path), exist_ok=True)
w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close(); print('ok', path, round(DUR, 2), 's')
