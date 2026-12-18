"""Efeitos sonoros do vídeo do castelo medieval: só ambiente e obra, SEM música (pedido do roteiro).
Tudo sintetizado aqui, sem amostras de terceiros. Cada som dispara no instante do acontecimento no 3D (src/eventos.json,
mesmas contas de tools/r3d/scenes/estado.cjs). Por baixo: vento e pássaros de dia, água do fosso depois de cheio,
grilos e tochas ao anoitecer. Saída: out/sfx.wav (estéreo, 48 kHz). Uso: python3 tools/sfx.py"""
import json, os, wave
import numpy as np

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
EV = json.load(open(os.path.join(H, 'src', 'eventos.json')))
SR = 48000; DUR = TL['dur']; T = EV['T']
SC = {n: t for t, n in TL['scenes']}
rng = np.random.default_rng(11)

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
def mix(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def noise(d): return rng.standard_normal(int(d * SR))
def glide(f0, f1, d, a=0.01):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.minimum(t / a, 1) * np.minimum(1, (d - t) / 0.05)
def whoosh(d=0.5, k=30, rise=False):
    t = tt(d); x = lp(noise(d), k)
    e = np.sin(np.pi * t / d) ** 2 if not rise else (t / d) ** 2 * (1 - np.clip((t - d * 0.9) / (d * 0.1), 0, 1))
    return norm1(x) * e
def thump(d=0.22, f0=55):
    t = tt(d); return np.sin(2 * np.pi * (f0 + 25 * np.exp(-t * 20)) * t) * env(len(t), 0.004, d)
def boom(d=0.9, f=42):
    t = tt(d); return (np.sin(2 * np.pi * (f + 60 * np.exp(-t * 9)) * t) + 0.3 * norm1(lp(noise(d), 60))) * env(len(t), 0.002, d)
def click(d=0.03):
    t = tt(d); return hp(noise(d), 3) * np.exp(-t / 0.004)
def crackle(d=1.0, dens=60, k=3):
    x = np.zeros(int(d * SR) + 400)
    for _ in range(int(dens * d)):
        i = rng.integers(0, int(d * SR)); n = rng.integers(60, 380)
        x[i:i + n] += hp(rng.standard_normal(n), k) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.3, 1)
    return x[:int(d * SR)]
def bloop(f=380, d=0.07):
    t = tt(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * t / d)) / SR) * env(len(t), 0.002, d)
def bubbles(d=1.0, dens=14, f0=250, f1=750):
    x = np.zeros(int(d * SR) + SR // 4)
    for _ in range(int(d * dens)):
        c = bloop(f0 + rng.random() * (f1 - f0), 0.04 + rng.random() * 0.06); a = int(rng.random() * d * SR); x[a:a + len(c)] += c * rng.uniform(0.3, 1)
    return x

# ---------- obra ----------
def knock(f=180, d=0.16):   # madeira em madeira
    t = tt(d); body = np.sin(2 * np.pi * f * t) * 0.7 + np.sin(2 * np.pi * f * 2.7 * t) * 0.35 * np.exp(-t * 40)
    return body * env(len(t), 0.001, d) + np.pad(click(0.02), (0, max(0, len(t) - int(0.02 * SR))))[:len(t)] * 0.5
def stone(f=48):   # bloco de pedra assentado
    d = 0.32; s = norm1(crackle(d, 220, 2)) * np.exp(-tt(d) / 0.05) * 0.5
    return s + thump(d, f) * 1.0
def chisel(f=2400):   # cinzel/colher de pedreiro: tinido curto
    d = 0.12; t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t)) * env(len(t), 0.0005, d) * 0.5 + np.pad(click(0.015), (0, len(t) - int(0.015 * SR))) * 0.5
def shovel():   # pá entrando na terra e jogando
    d = 0.35; t = tt(d); dig = norm1(lp(noise(d), 6)) * np.exp(-t / 0.05) * 0.8
    toss = np.zeros_like(t); a = int(0.16 * SR); c = norm1(lp(noise(0.18), 12)) * np.exp(-tt(0.18) / 0.06); toss[a:a + len(c)] += c[:len(t) - a] * 0.4
    return dig + toss + thump(d, 70) * 0.3
def splash(d=0.5, big=1.0):
    t = tt(d); return norm1(hp(lp(noise(d), 6), 40)) * np.exp(-t / (0.12 * big)) * 0.7 + bubbles(d, 20, 300, 900)[:len(t)] * 0.3
def water(d, rate=0.9):   # água do fosso: marulho lento
    n = int(d * SR); x = lp(rng.standard_normal(n), 70); m = 0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * np.arange(n) / SR + 1.0) ** 2
    lap = np.zeros(n)
    for k in np.arange(0.3, d, rate):
        a = int((k + rng.random() * 0.5) * SR); c = splash(0.35) * 0.16; lap[a:a + len(c)] += c[:max(0, n - a)]
    return norm1(x) * m * 0.8 + lap
def rush(d=1.2):   # água correndo pelo canal
    t = tt(d); x = norm1(hp(lp(noise(d), 10), 50)) * np.minimum(t / 0.15, 1) * np.minimum(1, (d - t) / 0.4)
    return x * 0.8 + bubbles(d, 30, 200, 700)[:len(t)] * 0.25
def chain(d=1.0, dens=28):   # elos de corrente batendo
    x = np.zeros(int(d * SR) + SR // 5)
    for _ in range(int(d * dens)):
        f = rng.uniform(1800, 3400); c = (np.sin(2 * np.pi * f * tt(0.05)) + 0.5 * np.sin(2 * np.pi * f * 1.73 * tt(0.05))) * env(int(0.05 * SR), 0.0004, 0.05)
        a = int(rng.random() * d * SR); x[a:a + len(c)] += c * rng.uniform(0.3, 1)
    return x[:int(d * SR)]
def creak(d=0.6, f0=110, f1=150):   # madeira rangendo (roda, dobradiça, corda)
    t = tt(d); f = f0 + (f1 - f0) * (t / d) + 6 * np.sin(2 * np.pi * 7 * t); ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
    grit = 1 + 0.6 * np.sign(np.sin(2 * np.pi * 38 * t))
    return lp(saw * grit, 6) * np.sin(np.pi * t / d) ** 0.6 * 0.5
def clank(f=420, d=0.9):   # ferro batendo (rastrilho, portão)
    t = tt(d); x = sum(np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * (3 + 2 * m)) / m for m in (1, 2.41, 3.77, 5.2))
    return x * np.minimum(t / 0.0008, 1) + thump(d, 60) * 0.8 + np.pad(click(0.02), (0, len(t) - int(0.02 * SR))) * 0.8
def hoof(d=0.11):
    t = tt(d); return (np.sin(2 * np.pi * 320 * t) * 0.4 + hp(noise(d), 4) * 0.5) * np.exp(-t / 0.018)
def step(d=0.12, soft=1.0):   # passo na grama/terra
    t = tt(d); return norm1(lp(noise(d), 8)) * np.exp(-t / (0.025 * soft)) * 0.6 + thump(d, 80) * 0.25
def march(d, rate=7.0, spread=0.03):   # muitos passos
    x = np.zeros(int(d * SR) + SR // 4)
    for k in np.arange(0, d, 1 / rate):
        for _ in range(3):
            c = step(0.1, rng.uniform(0.7, 1.3)); a = int((k + rng.normal(0, spread)) * SR)
            if 0 <= a < len(x) - len(c): x[a:a + len(c)] += c * rng.uniform(0.3, 0.8)
    return x[:int(d * SR)] * np.minimum(tt(d) / 0.4, 1) * np.minimum(1, (d - tt(d)) / 0.4)
def wheels(d, f=9.0):   # rodas de madeira rolando em tábuas/terra
    t = tt(d); rum = norm1(lp(noise(d), 120)) * 0.7
    tic = np.zeros_like(t)
    for k in np.arange(0, d, 1 / f):
        a = int(k * SR); c = knock(rng.uniform(140, 200), 0.06) * 0.35; tic[a:a + len(c)] += c[:len(t) - a]
    return (rum + tic) * np.minimum(t / 0.2, 1) * np.minimum(1, (d - t) / 0.2)
def flap(d=0.6, f=9):   # pano/estandarte abrindo ao vento
    t = tt(d); x = norm1(lp(noise(d), 4)) * (0.5 + 0.5 * np.abs(np.sin(np.pi * f * t))) ** 3
    return x * np.sin(np.pi * t / d) * 0.6
def horn(d=1.6, f=146.8):   # trompa de chifre (sinal do guarda, não é música)
    t = tt(d); vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)
    ph = 2 * np.pi * np.cumsum(f * vib * (1 + 0.02 * np.exp(-t * 6))) / SR
    x = sum(np.sin(m * ph) * (0.65 ** (m - 1)) for m in range(1, 8))
    br = lp(noise(d), 3) * 0.05
    return (x + br) * np.minimum(t / 0.12, 1) * np.minimum(1, (d - t) / 0.35) * 0.35
def snap():
    d = 0.06; return hp(noise(d), 2) * np.exp(-tt(d) / 0.006) + np.sin(2 * np.pi * 1800 * tt(d)) * np.exp(-tt(d) / 0.01) * 0.3
def bird(f=3200):
    x = np.zeros(int(0.5 * SR)); a = 0
    for k in range(rng.integers(2, 4)):
        g = glide(f * rng.uniform(0.9, 1.1), f * rng.uniform(1.25, 1.5), 0.07) * np.sin(np.pi * tt(0.07) / 0.07); x[a:a + len(g)] += g; a += int(rng.uniform(0.09, 0.14) * SR)
    return x
def wings(d=2.0):   # revoada
    t = tt(d); x = np.zeros_like(t)
    for _ in range(26):
        f = rng.uniform(7, 12); a = rng.uniform(0, d * 0.5); e = np.clip((t - a) / 0.2, 0, 1) * np.exp(-np.clip(t - a, 0, None) / 1.2)
        x += norm1(lp(noise(d), 5)) * (np.abs(np.sin(np.pi * f * (t - a))) ** 4) * e * rng.uniform(0.3, 1)
    return x
def cricket(d):
    t = tt(d); x = np.zeros_like(t)
    for f0, rate, ph in ((4300, 2.6, 0.0), (4700, 3.1, 0.4), (3900, 2.2, 0.7)):
        gate = (np.sin(2 * np.pi * rate * t + ph) > 0.6) * (np.sin(2 * np.pi * 45 * t) > 0)
        x += np.sin(2 * np.pi * f0 * t) * lp(gate.astype(float), 40)
    return x

# ---------- ambiente (o mesmo lugar o dia inteiro) ----------
tA = np.arange(N) / SR
wind = norm1(lp(rng.standard_normal(N), 160)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tA) ** 2)
put(0, wind, 0.12, -0.3); put(0, norm1(lp(rng.standard_normal(N), 140)) * (0.6 + 0.4 * np.cos(2 * np.pi * 0.05 * tA) ** 2), 0.12, 0.3)
leaves = norm1(hp(lp(rng.standard_normal(N), 5), 30)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * tA) ** 4)
put(0, leaves, 0.025)
for tb in np.arange(0.4, 63.0, 2.3):   # pássaros esparsos de dia
    if rng.random() < 0.7: put(tb + rng.random(), bird(rng.uniform(2600, 3900)), 0.035, rng.uniform(-0.8, 0.8))
# água do fosso: aparece com a comporta, mais perto nos planos rentes à água
wl = np.zeros(N); a = int(T['sluice'] * SR)
gain = np.full(N, 0.06);
for t0, t1, g in ((SC['c06'], SC['c07'], 0.2), (SC['c08'] + 1.4, SC['c09'], 0.14), (SC['c14'], SC['c15'] + 1.3, 0.22)):
    i0, i1 = int(t0 * SR), int(t1 * SR); gain[i0:i1] = g
wat = water(DUR + 1 - T['sluice'])
wl[a:a + len(wat)] = wat[:N - a]
gain = lp(gain, 2400)
out[:, 0] += wl * gain * np.minimum((tA - T['sluice']) / 1.2, 1).clip(0); out[:, 1] += wl * gain * np.minimum((tA - T['sluice']) / 1.2, 1).clip(0)
# anoitecer: grilos e tochas
cr = cricket(DUR + 1 - SC['c17'])
put(SC['c17'], cr * np.minimum(tt(len(cr) / SR) / 4.0, 1) * 0.6, 0.035, -0.4)
cr2 = cricket(DUR + 1 - SC['c17']); put(SC['c17'] + 0.7, cr2 * np.minimum(np.arange(len(cr2)) / SR / 5.0, 1) * 0.6, 0.03, 0.5)
fire = norm1(crackle(DUR + 1 - SC['c17'], 30, 3)) + norm1(lp(noise(DUR + 1 - SC['c17']), 50)) * 0.3
put(SC['c17'], fire * np.minimum(tt(len(fire) / SR) / 2.0, 1), 0.05, 0.2)

# ---------- cena 1: muralha ----------
for i, t in enumerate(EV['muralha']):
    put(t, stone(44 + 8 * rng.random()), 0.35, rng.uniform(-0.6, 0.6)); put(t + 0.05, chisel(rng.uniform(2000, 2800)), 0.12, rng.uniform(-0.6, 0.6))
put(T['wall1'] - 0.1, boom(0.7, 44), 0.25)
for t in np.arange(0.1, 2.9, 0.45): put(t + rng.random() * 0.2, step(0.1), 0.05, rng.uniform(-0.5, 0.5))   # trabalhadores
# ---------- cena 2: invasores e escadas ----------
put(SC['c02'], march(T['ladders'] - SC['c02'], 7.5), 0.25, 0.2)
for k in range(3): put(T['ladders'] + 0.02 + 0.09 * k, knock(150 + 20 * k, 0.22), 0.45, 0.3 - 0.3 * k); put(T['ladders'] + 0.05 + 0.09 * k, thump(0.2, 80), 0.3)
for k in range(10): put(T['ladders'] + 0.4 + k * 0.21, knock(rng.uniform(220, 300), 0.08), 0.14, 0.1)   # subindo os degraus
put(T['pennant'] - 0.05, thump(0.25, 90), 0.4); put(T['pennant'], flap(0.9, 8), 0.3, 0.1)
# ---------- cena 3: torres ----------
put(7.35, whoosh(0.4, 24), 0.25)
put(T['snap'] + 0.05, snap(), 0.35, -0.2)
put(T['scaf'], mix(knock(170, 0.2), knock(210, 0.2)), 0.35); put(T['scaf'] + 0.12, knock(190, 0.2), 0.3, 0.4)
for t in EV['torres']: put(t, stone(46 + 10 * rng.random()), 0.22, rng.uniform(-0.7, 0.7))
for t in EV['telhados']: put(t, mix(thump(0.3, 70), knock(240, 0.16) * 0.6), 0.35, rng.uniform(-0.4, 0.4))
put(EV['estandartes'][0], flap(1.0, 10), 0.35); put(EV['estandartes'][0] + 0.25, flap(0.8, 8), 0.2, 0.5)
put(T['guards'] + 0.2, step(0.12) , 0.15)
# ---------- cena 4 e 5: escudos, mão no muro, fosso ----------
put(SC['c04'], march(T['reach'] - SC['c04'] + 0.6, 6.5), 0.22, 0.25)
for k in range(5): put(T['shields'] + 0.3 + k * 0.3, knock(rng.uniform(120, 160), 0.14), 0.12, 0.3)   # escudos batendo
put(T['hand'] + 0.05, mix(hp(noise(0.08), 3) * np.exp(-tt(0.08) / 0.02) * 0.6, thump(0.1, 120) * 0.4), 0.25)
put(T['retreat1'] + 0.1, march(2.2, 8), 0.18, 0.4)
for t in EV['fosso']: put(t, shovel(), 0.22, rng.uniform(-0.8, 0.8))
for t in np.arange(SC['c05'] + 0.05, T['dig0'] + 0.2, 0.32): put(t, shovel(), 0.35, 0.1)   # o cavador em close
put(T['sluice'] - 0.05, mix(creak(0.5, 90, 140), knock(130, 0.2)), 0.35, -0.5)
put(T['sluice'] + 0.1, rush(1.4), 0.45, -0.4); put(T['sluice'] + 0.4, whoosh(1.2, 60), 0.3)
put(T['ring'] - 0.1, splash(0.8, 1.6), 0.3, 0.4)
# ---------- cena 6: travessia difícil ----------
put(T['ladderFail'] + 0.35, knock(140, 0.2), 0.3, 0.2); put(T['ladderFail'] + 0.55, splash(0.7, 1.4), 0.5, 0.2)
put(T['plankSplash'] - 0.4, whoosh(0.35, 16), 0.15); put(T['plankSplash'] + 0.02, splash(0.6, 1.2), 0.45, -0.2)
put(T['plankSplash'] + 0.4, bubbles(1.2, 14, 150, 450), 0.2, -0.2)
# ---------- cena 7: entrada ----------
put(SC['c07'] - 0.05, whoosh(0.6, 22), 0.3)
put(T['bridge7'] + 0.1, creak(0.7, 95, 120), 0.2); put(T['push7'], whoosh(1.0, 70, rise=True), 0.1)
# ---------- cena 8: ponte levadiça ----------
for k in range(3): put(T['pry'] + 0.15 + k * 0.3, mix(creak(0.35, 140, 90), knock(160, 0.15)), 0.3, -0.3 + 0.3 * k)
for t in EV['ponte']: put(t, knock(rng.uniform(130, 180), 0.22), 0.4, rng.uniform(-0.4, 0.4)); put(t + 0.06, thump(0.18, 70), 0.25)
put(T['dbBuild'] + 0.75, chain(0.7, 30), 0.25, 0.2)
for t in EV['catraca']: put(t, knock(rng.uniform(600, 700), 0.04), 0.08, -0.2)
put(EV['ponteSobe'][0], chain(EV['ponteFecha'][0] - EV['ponteSobe'][0], 22), 0.22); put(EV['ponteSobe'][0], creak(1.6, 80, 105), 0.25)
put(EV['ponteFecha'][0], boom(0.6, 50), 0.45); put(EV['ponteFecha'][0], knock(120, 0.25), 0.4)
# ---------- cena 9: o portão fraco ----------
d9 = 37.05 - SC['c09']
put(SC['c09'], wheels(1.9, 8), 0.25, -0.1)                                  # carroça
for k in np.arange(0, 1.9, 0.19): put(SC['c09'] + k, hoof(), 0.2, -0.1)
put(SC['c09'], wheels(d9, 11), 0.35, 0.1); put(SC['c09'], march(d9, 9), 0.3, 0.1)   # aríete empurrado
put(36.72, creak(0.3, 120, 80), 0.35); put(36.97, mix(knock(110, 0.3), thump(0.3, 60)), 0.5)    # portas fecham
put(T['knock'] - 0.4, whoosh(0.35, 30, rise=True), 0.2)
put(T['knock'], boom(1.2, 40), 0.85); put(T['knock'], knock(95, 0.35), 0.7); put(T['knock'] + 0.02, crackle(0.5, 300, 2) * 0.6, 0.4)
put(T['knock'] + 0.1, creak(0.8, 70, 55), 0.3)                              # madeira envergando
put(T['knock'] + 0.15, norm1(lp(noise(1.5), 30)) * np.exp(-tt(1.5) / 0.6), 0.12)   # poeira
# ---------- cena 10: portão reforçado e portaria ----------
put(T['ramBack'] + 0.1, wheels(2.6, 9), 0.25, 0.2); put(T['ramBack'] + 0.1, march(2.6, 8), 0.2, 0.2)
put(T['gate10'] - 0.05, clank(380, 0.8), 0.45); put(T['gate10'] + 0.25, clank(520, 0.6), 0.25, 0.2)
for t in EV['portaria']: put(t, stone(46 + 8 * rng.random()), 0.3, rng.uniform(-0.5, 0.5))
put(EV['rastrilhoDesce'][0] - 0.15, chain(0.2, 40), 0.3)
put(EV['rastrilhoDesce'][0], clank(300, 1.4), 0.75); put(EV['rastrilhoDesce'][0], boom(0.8, 46), 0.45)
# ---------- cena 11 e 12: anéis internos e fortaleza ----------
put(EV['rastrilhoSobe'][0] - 0.3, chain(1.4, 20), 0.18); put(EV['rastrilhoSobe'][0] - 0.3, creak(1.4, 85, 110), 0.15)
for t in EV['internas']: put(t, stone(44 + 10 * rng.random()), 0.26, rng.uniform(-0.8, 0.8)); put(t + 0.04, chisel(rng.uniform(2100, 2900)), 0.08, rng.uniform(-0.8, 0.8))
put(T['inner'] - 0.2, whoosh(0.9, 40, rise=True), 0.12); put(T['towers2'] - 0.2, whoosh(0.8, 30, rise=True), 0.12)
for t in EV['fortaleza']: put(t, stone(42 + 10 * rng.random()), 0.3, rng.uniform(-0.5, 0.5))
for t in np.arange(T['keep0'], 50.8, 0.62): put(t, creak(0.45, 100 + 20 * rng.random(), 135), 0.12, -0.5)   # roda do guindaste
for k in range(4): put(T['chests'] + 1.3 + k * 0.32, mix(knock(150, 0.18), thump(0.15, 90)), 0.18, 0.2)
put(EV['estandartes'][1], flap(1.1, 9), 0.4)
put(49.7, mix(thump(0.3, 70), knock(240, 0.16) * 0.6), 0.3)
# ---------- cena 13: hora do teste ----------
put(T['rub'], norm1(hp(lp(noise(0.7), 3), 20)) * (0.5 + 0.5 * np.sin(2 * np.pi * 8 * tt(0.7))) * 0.4, 0.25)
put(T['horn'] - 0.1, horn(1.7), 0.55, 0.2)
put(EV['ponteSobe'][1], chain(EV['ponteFecha'][1] - EV['ponteSobe'][1], 26), 0.22); put(EV['ponteSobe'][1], creak(0.9, 80, 110), 0.2)
put(EV['ponteFecha'][1], boom(0.6, 50), 0.35)
put(EV['rastrilhoDesce'][1], clank(300, 1.2), 0.5)
put(T['test'] - 0.3, whoosh(0.5, 20), 0.15)
put(SC['c13'] + 1.2, march(5.0, 8.5), 0.18, 0.3)
# ---------- cena 14 e 15: balsa, tábuas curtas, escada curta ----------
put(54.5, splash(0.7, 1.3), 0.45, 0.1)
for k in range(5): put(54.7 + k * 0.12, knock(rng.uniform(170, 230), 0.08), 0.12, 0.1)   # balsa balançando
put(T['tip'] + 0.25, splash(1.0, 2.0), 0.6); put(T['tip'] + 0.4, splash(0.6, 1.2), 0.45, -0.3); put(T['tip'] + 0.5, bubbles(1.5, 20, 150, 500), 0.25)
for k in range(6): put(55.7 + k * 0.17, splash(0.25, 0.6), 0.14, rng.uniform(-0.4, 0.4))   # nadando de volta
put(55.75, mix(knock(150, 0.2), thump(0.2, 80)), 0.3, 0.3); put(55.95, knock(160, 0.2), 0.25, 0.4)
put(T['planks14'] + 0.35, splash(0.6, 1.2), 0.4, 0.3); put(T['planks14'] + 0.55, splash(0.5, 1.0), 0.3, 0.45)
put(56.9, step(0.15), 0.2); put(57.0, step(0.15), 0.2)
put(57.35, mix(knock(120, 0.3), thump(0.3, 70)), 0.4, 0.2)                 # escada longa encosta (curta demais)
put(T['whip15'] - 0.05, whoosh(0.55, 22), 0.3)
put(58.4, wheels(T['ramStop'] - 58.4, 10), 0.25); put(T['ramStop'], creak(0.6, 70, 50), 0.25)
put(58.6, march(1.4, 7), 0.15)
# ---------- cena 16: camadas de defesa, desistência ----------
for k in range(4): put(T['layer0'] - 0.1 + 0.4 * k, whoosh(0.9, 80), 0.1, -0.3 + 0.2 * k)
put(T['regroup'], march(1.3, 7), 0.15, 0.3); put(T['giveUp'], march(1.2, 6), 0.15, 0.4)
put(T['giveUp'] + 0.1, flap(0.7, 5), 0.12, 0.4)
# ---------- cena 17 e 18: revelação ao entardecer ----------
put(SC['c17'] - 0.2, whoosh(1.8, 90, rise=True), 0.2)
put(T['birds'], wings(2.4), 0.3, -0.2)
for k in range(5): put(T['birds'] + 0.4 + k * 0.5, bird(rng.uniform(2400, 3400)), 0.06, rng.uniform(-0.8, 0.8))
for t in (65.2, 66.6, 68.1): put(t, flap(1.2, 6), 0.08, rng.uniform(-0.5, 0.5))   # estandartes ao vento
put(SC['c18'], whoosh(1.0, 120), 0.06)

out = np.tanh(out * 1.1) / 1.1
os.makedirs(os.path.join(H, 'out'), exist_ok=True)
pcm = (np.clip(out[:int(DUR * SR)], -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(H, 'out', 'sfx.wav'), 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
print('out/sfx.wav', round(len(pcm) / SR, 2), 's, pico', round(float(np.abs(out).max()), 3))
