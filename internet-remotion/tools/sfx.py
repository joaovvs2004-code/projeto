"""Efeitos sonoros sintéticos do vídeo "E se a internet parasse por 24 horas?", sem música contínua.

Cada som dispara na mesma palavra que dispara a animação em src/Video.jsx (tempos de src/timeline.json).
Por baixo, um zumbido de ambiente bem baixo. Saída: out/sfx.wav (estéreo, 48 kHz). Uso: python3 tools/sfx.py"""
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

# ---------- sons novos deste vídeo ----------
def glitch(d=0.3):  # falha digital: ruído picotado com degraus de amostra
    n = int(d * SR); x = rng.standard_normal(n)
    hold = rng.integers(8, 60); x = np.repeat(x[::hold], hold)[:n]
    gate = np.repeat(rng.random(n // 600 + 1) > 0.35, 600)[:n]
    tone = np.sign(np.sin(2 * np.pi * rng.uniform(300, 900) * tt(d)))[:n] * 0.4
    return (x * 0.6 + tone) * gate * np.exp(-tt(d)[:n] / (d * 0.6))
def power_down(d=0.9, f0=600, f1=40):
    t = tt(d); return (glide(f0, f1, d) * 0.7 + 0.3 * np.sign(glide(f0 / 2, f1 / 2, d))) * (1 - t / d) ** 0.6
def err2(f=520):  # erro: dois bipes descendo
    x = np.zeros(int(0.42 * SR)); a = beep(f, 0.12); b = beep(f * 0.75, 0.16)
    x[:len(a)] += a; s = int(0.17 * SR); x[s:s + len(b)] += b; return x
def okding(f=880):  # confirmação: dois bipes subindo
    x = np.zeros(int(0.5 * SR)); a = chime(f, 0.3); b = chime(f * 1.5, 0.4)
    x[:len(a)] += a; s = int(0.09 * SR); x[s:s + len(b)] += b; return x
def flaps(d=0.6, dens=45):  # painel de partidas virando
    x = np.zeros(int(d * SR) + 2000)
    for i in range(int(d * dens)):
        c = click(0.02) * rng.uniform(0.4, 1); a = int(i / dens * SR + rng.random() * 300); x[a:a + len(c)] += c
    return x
def pa_chime():  # aviso de aeroporto
    return arp([784, 659, 523], 0.32, 0.9)
def horn(d=1.8, f=92):  # apito de navio
    t = tt(d); x = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2, 3, 4)) + 0.1 * lp(rng.standard_normal(len(t)), 40)
    return x * np.minimum(t / 0.15, 1) * np.minimum(1, (d - t) / 0.3)
def waves(d):
    n = int(d * SR); x = lp(rng.standard_normal(n), 80); m = 0.55 + 0.45 * np.sin(2 * np.pi * 0.18 * np.arange(n) / SR) ** 2
    return norm1(x) * m
def jet(d):
    n = int(d * SR); x = lp(rng.standard_normal(n), 30) + 0.4 * lp(rng.standard_normal(n), 6)
    return norm1(x) * np.minimum(np.arange(n) / (0.4 * SR), 1) * np.minimum(1, (n - np.arange(n)) / (0.4 * SR))
def pos_beep():  # maquininha
    return beep(2200, 0.09)
def hum(d, f=60):  # zumbido elétrico
    t = tt(d); x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t) + 0.25 * np.sign(np.sin(2 * np.pi * 3 * f * t))
    return x * np.minimum(t / 0.3, 1) * np.minimum(1, (d - t) / 0.3)
def zap(d=0.35):
    t = tt(d); return norm1(hp(rng.standard_normal(len(t)), 2) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 47 * t)))) * np.exp(-t / 0.12)
def tick():
    x = click(0.02) * 0.8; b = beep(3200, 0.012); x[:len(b)] += b * 0.3; return x
def blips(n=8, gap=0.07, f0=700, step=1.12):
    x = np.zeros(int((n * gap + 0.2) * SR))
    for i in range(n):
        b = beep(f0 * step ** i, 0.05); a = int(i * gap * SR); x[a:a + len(b)] += b
    return x
def tape_stop(d=0.6):
    return glide(320, 30, d) * (1 - tt(d) / d)
def train(d=1.6):
    t = tt(d); x = lp(rng.standard_normal(len(t)), 20)
    clack = np.zeros(len(t))
    for k in np.arange(0.1, d, 0.18): a = int(k * SR); c = click(0.03); clack[a:a + len(c)] += c * 1.5
    return (norm1(x) * 0.6 + clack) * np.sin(np.pi * t / d) ** 2
def riser(d=1.0):
    return whoosh(d, rise=True, k=12) * 0.7 + glide(200, 900, d) * 0.15 * (tt(d) / d)
def S(name, word, n=0): return W(name, word, n)

# ---------- ambiente: zumbido baixo por baixo de tudo ----------
amb = ambience(DUR); put(0, amb, 0.05)
gl = lambda t, g=0.22: put(t - 0.05, glitch(0.28), g)
# 1 gancho
put(0.05, riser(0.5), 0.12); put(S('gancho', 'internet'), blips(6, 0.05, 900), 0.10)
put(S('gancho', 'parasse'), power_down(1.0), 0.28); gl(S('gancho', 'parasse'), 0.25)
put(S('gancho', '24'), boom(1.2, 40), 0.55); put(S('gancho', '24'), whoosh(0.4), 0.12)
# 2 minutos
gl(SC['minutos'], 0.25); put(S('minutos', 'minutos'), err2(600), 0.25)
put(S('minutos', 'Pix'), err2(520), 0.28); put(S('minutos', 'mensagens'), bloop(300, 0.12), 0.3); put(S('minutos', 'mensagens') + 0.15, err2(700), 0.16)
put(S('minutos', 'aplicativos'), glitch(0.25), 0.2); put(S('minutos', 'serviços'), boom(0.8, 50), 0.35)
# 3 calma
gl(SC['calma'], 0.2); put(S('calma', 'imaginar'), drone(3.2, 45), 0.22)
put(S('calma', 'aviões'), glide(1800, 500, 1.4), 0.10); put(S('calma', 'cidades'), crunch(0.6), 0.4); put(S('calma', 'colapso'), boom(1.0, 38), 0.45)
put(S('calma', 'você') - 0.02, tape_stop(0.5), 0.25)
# 4 apresenta
put(SC['apresenta'] - 0.08, whoosh(0.35), 0.18); put(SC['apresenta'] + 0.05, arp([523, 659, 784, 1047], 0.07, 0.7), 0.28)
put(S('apresenta', 'realmente'), plic(1500, 0.2), 0.35)
# 5 aviões
gl(SC['avioes'], 0.18); put(SC['avioes'], jet(9.2), 0.10)
put(S('avioes', 'navegação'), okding(880), 0.28); put(S('avioes', 'comunicação'), okding(990), 0.28)
put(S('avioes', 'não'), arp([523, 659, 784], 0.08, 0.6), 0.25); put(S('avioes', 'não'), thump(0.3, 50), 0.4)
# 6 aeroportos
gl(SC['aeroportos'], 0.2); put(SC['aeroportos'] + 0.15, pa_chime(), 0.2)
put(S('aeroportos', 'problemas'), flaps(0.7), 0.25); put(S('aeroportos', 'operações'), beep(880, 0.1), 0.2); put(S('aeroportos', 'operações') + 0.25, beep(880, 0.1), 0.2)
put(S('aeroportos', 'informações'), flaps(0.6), 0.25)
# 7 navios
put(SC['navios'] - 0.08, whoosh(0.35), 0.15); put(SC['navios'], waves(3.95), 0.12); put(SC['navios'] + 0.3, horn(1.8), 0.22)
put(S('navios', 'equipamentos'), okding(880), 0.25); put(S('navios', 'navegar'), sonar(1100, 1.0), 0.18)
# 8 portos
gl(SC['portos'], 0.22); put(SC['portos'], waves(6.3), 0.08)
for w in ('comunicações', 'monitoramento', 'operações'): put(S('portos', w), beep(740, 0.09), 0.22); put(S('portos', w) + 0.13, beep(740, 0.09), 0.18)
put(S('portos', 'interrupções') - 0.1, boom(0.9, 45), 0.45); put(S('portos', 'interrupções'), buzzer(0.35), 0.12)
# 9 pagar
gl(SC['pagar'], 0.2); put(S('pagar', 'pagar') - 0.05, pos_beep(), 0.3)
for i in range(4): put(S('pagar', 'pagar') + 0.2 + i * 0.16, tick(), 0.12)
put(S('pagar', 'coisa'), err2(480), 0.3); put(S('pagar', 'bancários'), blips(4, 0.12, 600, 1.0), 0.08)
put(S('pagar', 'pagamentos'), err2(560), 0.26); put(S('pagar', 'parar'), power_down(0.8, 500, 50), 0.22)
# 10 dinheiro
put(SC['dinheiro'] - 0.08, whoosh(0.35), 0.15); put(SC['dinheiro'] + 0.2, creak(1.2, 60), 0.22); put(S('dinheiro', 'dinheiro'), thump(0.4, 45), 0.45)
put(S('dinheiro', 'dinheiro') + 0.05, chime(1568, 0.8), 0.18)
put(S('dinheiro', 'registros') - 0.3, whoosh(0.5), 0.15)
for i in range(5): put(S('dinheiro', 'registros') + i * 0.12, click(0.02), 0.2)
for i in range(5): put(S('dinheiro', 'não', 1) + i * 0.08, plic(1400 + i * 120, 0.1), 0.2)
put(S('dinheiro', 'apagados'), thump(0.3, 70), 0.45); put(S('dinheiro', 'apagados') + 0.02, okding(1047), 0.25)
put(S('dinheiro', 'falta'), err2(620), 0.14)
# 11 hospitais
gl(SC['hospitais'], 0.2); put(S('hospitais', 'hospitais') - 0.1, whoosh(0.4), 0.12)
put(S('hospitais', 'transportes') - 0.3, train(1.6), 0.22); put(S('hospitais', 'empresas') - 0.1, whoosh(0.4), 0.12)
put(S('hospitais', 'Muitos'), riser(1.3), 0.15); put(S('hospitais', 'conectados'), blips(8, 0.06, 700), 0.16)
# 12 alguns
put(SC['alguns'] - 0.08, whoosh(0.35), 0.12)
for i in range(5): put(S('alguns', 'continuar') + i * 0.11, plic(1300 + i * 90, 0.14), 0.18)
for i in range(4): put(S('alguns', 'outros') + i * 0.22, beep(420, 0.12), 0.16)
put(S('alguns', 'dificuldades'), buzzer(0.3), 0.12)
# 13 energia
gl(SC['energia'], 0.2); put(S('energia', 'surpreendente') - 0.6, riser(1.0), 0.15)
put(S('energia', 'internet'), glitch(0.35), 0.22); put(S('energia', 'parar'), power_down(1.0, 700, 40), 0.3)
put(S('energia', 'energia') - 0.05, zap(0.35), 0.25); put(S('energia', 'energia'), hum(SC['depe'] - S('energia', 'energia'), 60), 0.07)
put(S('energia', 'acabar'), chime(1047, 0.7), 0.15)
# 14 de pé
gl(SC['depe'], 0.18); put(S('depe', 'pé'), thump(0.4, 55), 0.4); put(S('depe', 'pé') + 0.02, okding(784), 0.22)
put(S('depe', 'enorme'), boom(1.0, 40), 0.4)
# 15 pergunta
put(SC['pergunta'] - 0.08, whoosh(0.35), 0.18); put(SC['pergunta'], boom(0.9, 45), 0.35)
t0 = S('pergunta', '24')
for k in range(int((DUR - t0) / 0.5)): put(t0 + k * 0.5, tick(), 0.14)
put(S('pergunta', 'internet'), power_down(0.9, 500, 40), 0.2); put(S('pergunta', 'internet'), glitch(0.3), 0.15)

y = out[:int(DUR * SR)]; y = y / (np.abs(y).max() + 1e-9) * 0.9
os.makedirs(os.path.join(H, 'out'), exist_ok=True)
w = wave.open(os.path.join(H, 'out', 'sfx.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
print(f'out/sfx.wav: {len(y) / SR:.2f} s')
