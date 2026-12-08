"""Efeitos sonoros sintéticos do vídeo dos sonhos (sem música contínua).
Os tempos são locais a cada cena e somados ao início dela em src/timeline.json.
Saída: out/sfx_synth.wav (estéreo, 48 kHz). Uso: python3 tools/sfx_synth.py"""
import json, os, wave
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
S = {n: a for a, n in TL['scenes']}
SR = 48000; DUR = float(TL['dur']); N = int(DUR * SR)
out = np.zeros((N, 2)); rng = np.random.default_rng(11)

def put(t, sig, gain=0.6, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    n = min(len(sig), N - i)
    out[i:i+n, 0] += sig[:n] * gain * (1 - pan) ** 0.5
    out[i:i+n, 1] += sig[:n] * gain * (1 + pan) ** 0.5

def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / (d / 4 + 1e-6))
def lp(x, k=24): return np.convolve(x, np.ones(k) / k, 'same')
def mix(x, c, a):  # soma c em x a partir da amostra a, crescendo x se preciso
    if a + len(c) > len(x): x = np.concatenate([x, np.zeros(a + len(c) - len(x))])
    x[a:a+len(c)] += c; return x

def plic(f=1800, d=0.09):
    t = tt(d); return np.sin(2*np.pi*(f + 400*np.exp(-t*30))*t) * env(len(t), 0.001, d) * 0.5
def tick(d=0.035, f=3000):
    t = tt(d); return (np.sin(2*np.pi*f*t) * 0.5 + rng.standard_normal(len(t)) * 0.5) * env(len(t), 0.0005, d) * 0.5
def pulse(d=0.3, f0=60):
    t = tt(d); return np.sin(2*np.pi*(f0 + 30*np.exp(-t*18))*t) * env(len(t), 0.003, d)
def boom(d=0.9):
    t = tt(d); return (np.sin(2*np.pi*(45 + 60*np.exp(-t*9))*t) + 0.3*lp(rng.standard_normal(len(t)), 60)) * env(len(t), 0.002, d)
def whoosh(d=0.6, rise=False):
    t = tt(d); x = lp(rng.standard_normal(len(t)), 30 if not rise else 14)
    e = np.sin(np.pi * t / d) ** 2 if not rise else (t / d) ** 2 * (1 - np.clip((t - d * 0.9) / (d * 0.1), 0, 1))
    return x * e * 1.6
def bell(d=1.7):  # despertador: duas notas metálicas com martelo rápido
    t = tt(d); tone = np.sin(2*np.pi*2350*t) + 0.6*np.sin(2*np.pi*3170*t) + 0.3*np.sin(2*np.pi*4700*t)
    ham = (np.sin(2*np.pi*15*t) > 0).astype(float)
    return tone * lp(ham, 60) * np.minimum(1, (d - t) / 0.15) * 0.35
def boing(d=0.35):
    t = tt(d); f = 300 + 700 * (t / d); return np.sin(2*np.pi*np.cumsum(f)/SR + 4*np.sin(2*np.pi*18*t)) * env(len(t), 0.002, d) * 0.6
def chime(f=1200, d=0.6):
    t = tt(d); return (np.sin(2*np.pi*f*t) + 0.4*np.sin(2*np.pi*f*2.01*t)) * env(len(t), 0.002, d) * 0.4
def arp(fs, gap=0.09, d=0.5):
    x = np.zeros(int((gap * len(fs) + d) * SR))
    for i, f in enumerate(fs):
        x = mix(x, chime(f, d), int(i * gap * SR))
    return x
def sparkle_down(d=0.7):  # partículas sumindo
    x = np.zeros(int(d * SR))
    for i in range(9):
        x = mix(x, chime(3200 - i * 260, 0.18) * (1 - i / 10) * 0.7, int(i * d / 10 * SR))
    return x
def glitch(d=0.45):  # memória falhando: ruído picotado e grave descendo
    t = tt(d); x = rng.standard_normal(len(t)); gate = (np.sin(2*np.pi*(40 - 30*t/d)*t) > 0.2)
    x = np.round(x * 3) / 3 * gate
    return (x * 0.5 + np.sin(2*np.pi*np.cumsum(500 - 400*t/d)/SR) * 0.4) * np.minimum(1, (d - t) / 0.05)
def buzz(d=0.3, f=170):
    t = tt(d); return np.sign(np.sin(2*np.pi*f*t)) * env(len(t), 0.004, d * 2) * 0.25
def blip(f=880, d=0.06):
    t = tt(d); return np.sin(2*np.pi*f*t) * env(len(t), 0.001, d) * 0.4
def scratch(d=0.8):  # lápis: ruído agudo com traços curtos
    t = tt(d); x = rng.standard_normal(len(t)); x = x - lp(x, 6)
    strokes = 0.5 + 0.5 * np.sin(2*np.pi*7*t + 2*np.sin(2*np.pi*1.3*t))
    return x * strokes * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05) * 0.35
def shimmer(d=1.3):  # efeito mágico
    x = np.zeros(int(d * SR))
    for i, f in enumerate([1568, 1976, 2349, 2637, 3136, 2637, 3520]):
        x = mix(x, chime(f, 0.5) * (np.sin(2*np.pi*9*tt(0.5)) * 0.3 + 0.7) * 0.6, int(i * 0.11 * SR))
    return x

# ---- 1. gancho ----
h = S['hook']; hl = S['cerebro'] - h
put(h + 0.03, bell(1.75), 0.55)                             # despertador
put(h + 0.2, whoosh(0.35), 0.5); put(h + 0.4, boom(0.8), 0.8)  # SONHOS? entra
put(h + 0.9, boing(0.35), 0.5)                              # acorda assustado
for i, a in enumerate([2.4, 2.7, 3.0, 3.3, 3.6, 3.9]): put(h + a, chime(1200 + i * 160, 0.5), 0.35)   # sonhos surgem
put(h + 4.9, glitch(0.45), 0.4)                             # memória falhando
for g in [4.9, 5.6, 6.3, 7.0, 7.5, 8.0]: put(h + g, sparkle_down(0.7), 0.38)   # partículas desaparecendo
put(h + 8.3, plic(700, 0.15), 0.5)                          # ???
put(h + hl - 0.85, whoosh(0.85, rise=True), 0.7)            # câmera entra na cabeça
# ---- 2. cérebro ----
c = S['cerebro']; cl = S['memoria'] - c
put(c, shimmer(0.8), 0.3)
for k in np.arange(0.3, cl - 0.2, 0.5): put(c + k, pulse(0.22, 55), 0.3); put(c + k + 0.25, tick(0.02, 5000), 0.12)   # batida tecnológica suave
k = (np.pi / 2) / 5
while k < cl - 0.2:                                         # pulsos no pico do brilho das regiões
    if k > 5.35: put(c + k, blip(880 if int(k * 10) % 2 else 660, 0.08), 0.22)
    k += np.pi / 5
for i in range(4): put(c + 5.6 + i * 0.35, chime(1500 + i * 120, 0.4), 0.25)
put(c + 6.8, plic(1400), 0.45); put(c + 7.6, plic(1700), 0.45)
# ---- 3. por que esquece ----
m = S['memoria']; ml = S['caderno'] - m
put(m, whoosh(0.4), 0.5)
for a in [0.3, 0.5, 0.7, 0.9]: put(m + a, plic(1100 + a * 400, 0.08), 0.35)
for i, k in enumerate(np.arange(0.5, ml - 0.3, 1.0)): put(m + k, tick(0.03, 2600 if i % 2 else 2100), 0.22)   # relógio suave
for k in np.arange(1.5, 7.3, 0.4): put(m + k, blip(1300, 0.04), 0.12)              # salvando...
put(m + 7.45, glitch(0.5), 0.45); put(m + 7.5, buzz(0.3), 0.35); put(m + 7.45, pulse(0.4, 50), 0.6)  # falhou
for g in [7.8, 8.6, 9.4, 11.5]: put(m + g, sparkle_down(0.8), 0.38)                 # partículas se dissolvendo
put(m + 11.4, plic(900, 0.12), 0.4)
# ---- 4. caderno ----
d = S['caderno']; dl = S['final'] - d
put(d, whoosh(0.4), 0.5); put(d + 0.3, plic(1500), 0.4); put(d + 2.3, plic(1700), 0.4)
for i in range(8): put(d + 2.6 + i * 0.85, scratch(0.8), 0.45, pan=-0.2 if i < 4 else 0.2)   # lápis escrevendo
for a in [3.4, 5.0, 7.9, 8.8]: put(d + a, arp([1047, 1319, 1568]), 0.4)            # descoberta: o sonho volta
for a in [2.6, 4.4, 7.8]: put(d + a, plic(1250), 0.35)
# ---- 5. conclusão e interação ----
f = S['final']
put(f, whoosh(0.45), 0.5); put(f + 0.4, shimmer(1.3), 0.45)                        # efeito mágico
for i in range(7): put(f + 0.8 + i * 0.12, blip(1200 + i * 90, 0.05), 0.2)
put(f + 1.7, chime(1800, 0.6), 0.3)
put(f + 6.2, boom(0.8), 0.75); put(f + 6.25, plic(1600), 0.45)                    # impacto na pergunta
for a in [7.5, 8.7, 9.9, 10.8]: put(f + a, tick(0.04, 1800), 0.35)                 # votos
put(f + 10.95, arp([1319, 1568, 2093], 0.07), 0.45)                               # comente
# ---- tela final ----
e = S['end']
put(e, whoosh(0.4), 0.5); put(e + 0.15, boom(1.0), 0.85)
put(e + 0.5, arp([523, 659, 784, 1047], 0.14, 0.7), 0.5)                          # assinatura do canal

peak = np.abs(out).max() or 1
out = out / peak * 0.85
path = os.path.join(H, 'out', 'sfx_synth.wav'); os.makedirs(os.path.dirname(path), exist_ok=True)
w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close(); print('ok', path, round(DUR, 2), 's')
