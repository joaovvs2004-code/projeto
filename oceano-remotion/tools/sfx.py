"""Efeitos sonoros sintéticos do vídeo do oceano, sem música contínua.

Cada som dispara na mesma palavra que dispara a animação em src/scenes1.jsx e src/scenes2.jsx (tempos de
src/timeline.json). Por baixo de tudo, uma ambiência submarina grave e bem baixa.
Saída: out/sfx.wav (estéreo, 48 kHz). Uso: python3 tools/sfx.py"""
import json, os, re, wave
import numpy as np

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
SR = 48000; FPS = TL['fps']; DUR = TL['dur']
rng = np.random.default_rng(11)
CUE = {c[0]: c for c in TL['cues']}
SC = {name: round(t * FPS) / FPS for t, name in TL['scenes']}
norm = lambda s: re.sub(r'[^a-zà-ú0-9]', '', s.lower())


def W(name, word, n=0):  # mesma busca de wt() em src/lib.jsx
    c = CUE[name]; ws = c[3].replace('*', '').split(' '); w = norm(word)
    for exact in (True, False):
        seen = 0
        for x, (a, b) in zip(ws, c[4]):
            x = norm(x)
            if (x == w if exact else x.startswith(w)):
                if seen == n: return a
                seen += 1
    raise KeyError(word)


N = int((DUR + 2) * SR); out = np.zeros((N, 2))
def put(t, sig, gain=0.5, pan=0.0):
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
def bloop(f=380, d=0.07):  # bolha
    t = tt(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * t / d)) / SR) * env(len(t), 0.002, d)
def bubbles(d=1.0, dens=14):
    x = np.zeros(int(d * SR) + SR // 4)
    for _ in range(int(d * dens)):
        c = bloop(250 + rng.random() * 500, 0.04 + rng.random() * 0.06); a = int(rng.random() * d * SR); x[a:a + len(c)] += c * rng.uniform(0.3, 1)
    return x
def crackle(d=1.0, dens=60, k=3):
    x = np.zeros(int(d * SR) + 400)
    for _ in range(int(dens * d)):
        i = rng.integers(0, int(d * SR)); n = rng.integers(60, 380)
        x[i:i + n] += hp(rng.standard_normal(n), k) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.3, 1)
    return x
def creak(d=0.9, f=70):  # rangido de metal
    t = tt(d); fm = f * (1 + 0.3 * np.sin(2 * np.pi * 3 * t) + 0.1 * rng.standard_normal(len(t)).cumsum() / SR)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(fm) / SR)) * 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(fm * 2.7) / SR)
    return lp(x, 6) * np.sin(np.pi * t / d) ** 1.5
def crunch(d=0.45):
    return norm1(crackle(d, 260, 2)[:int(d * SR)] * np.exp(-tt(d) / 0.18)) * 0.8 + boom(d, 60)[:int(d * SR)] * 0.6
def glass_crack(d=0.3):
    return norm1(crackle(d, 160, 2)[:int(d * SR)]) * np.exp(-tt(d) / 0.07)
def shatter(d=1.0):
    x = norm1(crackle(d, 500, 2)[:int(d * SR)]) * np.exp(-tt(d) / 0.3)
    for i in range(10): c = chime(2500 + rng.random() * 3000, 0.4); a = int(rng.random() * 0.5 * SR); x[a:a + len(c)] += c * 0.25
    return x
def sonar(f=1150, d=1.6, echo=True):
    t = tt(d); x = np.sin(2 * np.pi * f * t) * np.minimum(t / 0.004, 1) * np.exp(-t / 0.35)
    if echo:
        for k, g in [(0.32, 0.4), (0.64, 0.18)]:
            a = int(k * SR); x[a:] += x[:len(x) - a] * g
    return x
def drone(d=2.0, f=50):
    t = tt(d); x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t) + 0.3 * lp(rng.standard_normal(len(t)), 200)
    return x * np.sin(np.pi * t / d) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t))
def beep(f=1000, d=0.08):
    t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.01)
def click(d=0.03):
    return hp(rng.standard_normal(int(d * SR)), 2) * np.exp(-tt(d) / 0.004)
def buzzer(d=0.35):
    t = tt(d); return np.sign(np.sin(2 * np.pi * 140 * t)) * 0.5 * np.minimum(1, (d - t) / 0.03)
def ambience(d):
    n = int(d * SR); x = np.cumsum(rng.standard_normal(n)); x = x - lp(x, 4800); x = lp(x, 400)
    return norm1(x) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * np.arange(n) / SR))

# ---------- ambiência submarina (baixa, por baixo de tudo, menos na superfície) ----------
amb = ambience(DUR); e = np.ones(len(amb))
s0, s1 = int(SC['mergulho'] * SR), int((W('mergulho', 'descobrir') + 0.1) * SR); e[s0:s1] = 0.25
c0 = int((SC['comente']) * SR); e[c0:] = 0.5
put(0, amb * lp(e, 4800), 0.07)

# 1 chamado
tu = W('chamado', 'Tudo')
put(0.05, sonar(1150, 1.6), 0.45); put(0.0, drone(2.0, 48), 0.22); put(tu, click(), 0.4); put(tu, arp([784, 988, 1175], 0.06), 0.28)
# 2 pergunta
p0 = SC['pergunta']; put(p0, whoosh(0.7), 0.35); put(p0 + 0.35, bubbles(1.0, 16), 0.25)
put(W('pergunta', 'profundas'), glide(220, 60, 1.0) * np.exp(-tt(1.0) / 0.6), 0.35)
put(W('pergunta', 'oceano') - 0.1, bubbles(0.5, 40), 0.3)
# 3 coragem
c0 = SC['coragem']; tc = W('coragem', 'coragem'); put(c0, whoosh(0.35), 0.2)
put(tc, plic(1400), 0.3); put(tc + 0.2, boom(0.6, 50), 0.3)
for tb in np.arange(tc, SC['criaturas'], 60 / 96): put(tb, thump(0.2, 55), 0.35); put(tb + 0.17, thump(0.16, 48), 0.22)
put(W('coragem', 'lugar') - 0.05, glide(900, 300, 0.6) * np.exp(-tt(0.6) / 0.4), 0.18); put(W('coragem', 'profundo'), plic(1600, 0.2), 0.4)
# 4 criaturas
k0 = SC['criaturas']; tcr = W('criaturas', 'criaturas'); put(k0 + 0.02, whoosh(1.3, k=14), 0.4)
for i, a in enumerate([0.0, 0.32, 0.6]): put(tcr + a, whoosh(0.45, k=40), 0.4, pan=[-0.6, 0.6, 0.0][i])
for tf in [W('criaturas', 'tão') + 0.12, W('criaturas', 'estranhas') + 0.12, W('criaturas', 'estranhas') + 0.37]: put(tf, chime(2200, 0.5), 0.2)
put(W('criaturas', 'outro') - 0.3, whoosh(0.6, rise=True), 0.3)
put(W('criaturas', 'planeta'), arp([392, 494, 587, 784], 0.1, 1.2), 0.3); put(W('criaturas', 'planeta'), boom(1.2, 38), 0.3)
# 5 suspiro
s0 = SC['suspiro']; put(s0 + 0.05, creak(1.0, 60), 0.25)
for a in [0.12, 0.2, 0.4, 0.5]: put(s0 + a, click(), 0.25)
put(s0 + 0.6, drone(1.1, 44), 0.35); put(s0 + 0.1, bubbles(1.0, 10), 0.2)
# 6 mergulho
m0 = SC['mergulho']; td = W('mergulho', 'descobrir'); put(m0, whoosh(0.3), 0.15); put(m0 + 0.25, plic(1300), 0.25)
splash = norm1(hp(rng.standard_normal(int(0.8 * SR)), 2)) * np.exp(-tt(0.8) / 0.2)
put(td, splash, 0.5); put(td + 0.05, boom(0.7, 55), 0.35); put(td + 0.05, bubbles(1.0, 40), 0.35)
# 7 descida
d0 = SC['descida']; tq = W('descida', 'Quanto'); tk = W('descida', 'completa'); put(d0, bubbles(0.5, 30), 0.2)
put(tq, glide(110, 42, tk - tq) * 0.6 + 0.4 * lp(rng.standard_normal(int((tk - tq) * SR)), 300) * 0.5, 0.18)
put(W('descida', 'chegar'), chime(880, 0.8), 0.25); put(W('descida', 'escuridão'), chime(523, 1.0), 0.28)
put(tk + 0.08, click(0.04), 0.6); put(tk + 0.08, boom(0.6, 70), 0.35)
# 8 pressão
r0 = SC['pressao']; tp = W('pressao', 'pressão'); ta = W('pressao', 'absurda'); tsu = W('pressao', 'suportá')
put(r0, sonar(900, 0.8, False), 0.2); put(tp, creak(1.0, 55), 0.35)
for tb in np.arange(tp, tsu + 0.5, 0.25): put(tb, click(0.015), 0.08)
put(ta, whoosh(0.5, k=60), 0.35); put(ta, creak(0.8, 45), 0.35)
for i, tb in enumerate(np.arange(ta, tsu, 0.5)): put(tb, beep(880 if i % 2 else 660, 0.16), 0.1)
put(W('pressao', 'esmagar'), crunch(0.45), 0.7)
put(W('pressao', 'estruturas'), glide(900, 450, 0.6) * 0.4 + crackle(0.6, 40)[:int(0.6 * SR)] * 0.4, 0.3)
put(W('pressao', 'não'), boom(0.8, 50), 0.7); put(W('pressao', 'não'), crunch(0.3), 0.5)
put(tsu - 0.1, arp([659, 880, 1047], 0.07), 0.35)
# 9 vida
tm = W('vida', 'Mas'); tv = W('vida', 'vida'); put(tm + 0.05, click(), 0.35); put(tm + 0.12, click(), 0.3); put(tm + 0.05, glide(300, 60, 0.5) * np.exp(-tt(0.5) / 0.3), 0.2)
put(tv, plic(1800, 0.3), 0.4)
for i in range(9): put(tv + 0.25 + i * 0.033, plic(1500 + rng.random() * 900, 0.15), 0.15)
for i in range(26): put(tv + 0.55 + i * 0.022, plic(1300 + rng.random() * 1500, 0.12), 0.09, pan=rng.uniform(-0.7, 0.7))
# 10 dentes
put(SC['dentes'], whoosh(0.3), 0.2); put(W('dentes', 'peixes') - 0.25, whoosh(0.5, rise=True, k=20), 0.5)
td2 = W('dentes', 'dentes'); put(td2, click(0.05), 0.6); put(td2, thump(0.25, 70), 0.6); put(td2 + 0.05, chime(2000, 0.5), 0.25)
put(W('dentes', 'criaturas') - 0.1, bubbles(0.5, 40), 0.3); put(W('dentes', 'transparentes'), chime(2400, 0.9) + np.pad(chime(3600, 0.6), (0, int(0.3 * SR))), 0.25)
# 11 bioluminescência
b0 = SC['biolum']; tp2 = W('biolum', 'própria'); tb2 = W('biolum', 'bioluminescência'); put(b0, bubbles(0.4, 30), 0.2)
put(W('biolum', 'animais'), drone(1.2, 60), 0.15)
put(tp2, plic(1200, 0.35), 0.4); put(tp2 + 0.35, plic(1500, 0.35), 0.35)
for i in range(4): put(tp2 + 0.7 + i * 0.06, plic(1800 + i * 150, 0.2), 0.22)
for i in range(8): put(tp2 + 1.12 + i * 0.1, plic(1000 + i * 120, 0.2), 0.18)
for i in range(7): put(tb2 + i * 0.11, chime(1000 + i * 220, 0.35), 0.18)
put(tb2 + 1.25, crackle(0.5, 120, 2)[:int(0.5 * SR)] * 0.5 + arp([1568, 2093], 0.05, 0.4)[:int(0.5 * SR)], 0.3)
# 12 impressionante
i0 = SC['impressionante']; ti = W('impressionante', 'impressionante'); put(i0, glide(500, 120, 0.4) * 0.5, 0.15)
put(ti, sonar(1250, 1.4), 0.6); put(ti, boom(0.7, 45), 0.3)
# 13 milhares
put(SC['milhares'], sonar(900, 0.8, False), 0.2)
tmi = W('milhares', 'milhares'); tco = W('milhares', 'condições'); put(tmi, whoosh(1.2, k=14), 0.35)
tb = tmi
while tb < tco: put(tb, click(0.012), 0.2); tb += 0.12 - 0.08 * (tb - tmi) / (tco - tmi)
put(tco, plic(1200), 0.25); put(W('milhares', 'seriam'), plic(1000), 0.25)
put(W('milhares', 'fatais'), buzzer(0.35), 0.3); put(W('milhares', 'fatais') + 0.2, arp([880, 1319], 0.06), 0.3)
put(W('milhares', 'seres') + 0.3, whoosh(0.35), 0.3)
# 14 não para por aí
for wd in ['não', 'para', 'por']: put(W('naopara', wd), glass_crack(0.3), 0.5)
put(W('naopara', 'aí'), shatter(1.0), 0.6); put(W('naopara', 'aí') + 0.05, whoosh(0.5, k=14), 0.45)
# 15 fossa
put(W('fossa', 'No'), boom(1.2, 36), 0.5); put(SC['fossa'], drone(SC['cientistas'] - SC['fossa'], 40), 0.12)
put(W('fossa', 'regiões'), sonar(700, 2.2), 0.45); put(W('fossa', 'regiões'), whoosh(1.1, k=14), 0.35)
tn = W('fossa', 'não'); put(tn - 0.05, glide(200, 200, 0.4) * np.sign(np.sin(np.arange(int(0.4 * SR)) / SR * 2 * np.pi * 60)) * 0.3, 0.12)
for i in range(3): put(tn + i * 0.1, beep(1500, 0.05), 0.15)
for wd in ['conhecemos', 'completamente', 'tudo', 'existe', 'nelas']: put(W('fossa', wd), plic(1100, 0.2), 0.28)
# 16 cientistas
put(SC['cientistas'], bubbles(0.4, 30), 0.2); tci = W('cientistas', 'cientistas')
motor = np.sin(2 * np.pi * 95 * tt(1.0)) * 0.5 + 0.5 * lp(rng.standard_normal(int(SR)), 30)
put(tci - 0.05, motor * np.sin(np.pi * tt(1.0)) ** 0.7, 0.18); put(tci - 0.05, whoosh(0.7), 0.25)
tds = W('cientistas', 'descobrindo')
for i, tb in enumerate(np.arange(tds, tds + 0.85, 0.12)): put(tb, beep(1600 if i % 2 else 1200, 0.05), 0.12)
put(W('cientistas', 'espécies'), thump(0.3, 50), 0.7); put(W('cientistas', 'espécies'), click(0.05), 0.4)
for i in range(3): put(W('cientistas', 'investigando') + i * 0.7, sonar(1000, 0.7, False), 0.22)
put(W('cientistas', 'misteriosos') - 0.4, whoosh(1.4, k=60) + 0.4 * drone(1.4, 38), 0.35)
# 17 coragem de novo
put(SC['coragem2'], whoosh(0.3), 0.2); tc2 = W('coragem2', 'coragem'); tcr2 = W('coragem2', 'criaturas')
tb = tc2
while tb < SC['risada']: put(tb, thump(0.18, 55), 0.35); put(tb + 0.15, thump(0.14, 48), 0.2); tb += 60 / (90 + (tb - SC['coragem2']) * 8)
for a in [0.7, 1.4, 2.05]: put(tc2 + a, click(0.03), 0.4); put(tc2 + a, plic(900, 0.08), 0.2)
for i in range(26): put(tcr2 + i * 0.045, plic(700 + (i % 7) * 140, 0.1), 0.08, pan=rng.uniform(-0.8, 0.8))
put(W('coragem2', 'embaixo'), glide(300, 120, 0.3) * np.exp(-tt(0.3) / 0.15), 0.3)
# 18 risada
q0 = SC['risada']; put(q0 + 0.03, click(0.04), 0.5); put(q0 + 0.03, boom(0.5, 80), 0.3)
put(q0 + 0.05, whoosh(0.45, k=30), 0.35, pan=-0.5); put(q0 + 0.15, whoosh(0.45, k=30), 0.35, pan=0.5)
put(q0 + 0.1, lp(rng.standard_normal(int(0.4 * SR)), 60) * np.exp(-tt(0.4) / 0.12), 0.3)
# 19 subida
u0 = SC['subida']; put(u0, whoosh(1.3, rise=True, k=20), 0.4); put(u0 + 0.05, bubbles(1.3, 30), 0.25)
# 20 comente
e0 = SC['comente']; tco2 = W('comente', 'Comente'); put(e0, whoosh(0.3), 0.15)
put(tco2, arp([1047, 1319, 1568], 0.08, 0.5), 0.25); put(tco2 + 0.42, plic(1600, 0.25), 0.35)
for i in range(6): put(tco2 + 0.6 + i * 0.09, click(0.02), 0.15)
tte = W('comente', 'tema')
for i in range(6): put(tte - 0.1 + i * 0.08 + 0.55, bloop(400 + i * 60, 0.08), 0.25)
put(W('comente', 'vídeo') - 0.5, arp([523, 659, 784, 1047], 0.1, 0.8), 0.4)

y = out[:int(DUR * SR)]; y = y / (np.abs(y).max() + 1e-9) * 0.9
os.makedirs(os.path.join(H, 'out'), exist_ok=True)
w = wave.open(os.path.join(H, 'out', 'sfx.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
print(f'out/sfx.wav: {len(y) / SR:.2f} s')
