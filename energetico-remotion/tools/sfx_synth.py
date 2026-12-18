"""Efeitos sintéticos (gerados por código, sem biblioteca externa) para o vídeo mudo.
Lê sfx.json (tempos no timeline de 116 s), aplica a mesma aceleração do vídeo final
e corta no fim do vídeo. Saída: out/sfx_synth.wav (estéreo, 48 kHz).
Uso: python3 tools/sfx_synth.py <fator_aceleracao> <duracao_final_s>"""
import json, os, sys
import numpy as np, wave

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = float(sys.argv[1]) if len(sys.argv) > 1 else 116 / 88
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 84.4
SR = 48000
D = json.load(open(os.path.join(H, 'sfx.json')))
N = int(DUR * SR)
out = np.zeros((N, 2))
rng = np.random.default_rng(7)

def put(t, sig, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    n = min(len(sig), N - i)
    l, r = (1 - max(pan, 0)) ** 0.5, (1 + min(pan, 0)) ** 0.5
    out[i:i+n, 0] += sig[:n] * gain * l
    out[i:i+n, 1] += sig[:n] * gain * r

def env(n, a=0.002, d=None):
    t = np.arange(n) / SR
    d = d or n / SR
    return np.minimum(t / a, 1) * np.exp(-t / (d / 4 + 1e-6))

def plic(f=1800, d=0.09):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*(f + 400*np.exp(-t*30))*t) * env(n, 0.001, d) * 0.5

def tap(d=0.035):
    n = int(d * SR)
    return rng.standard_normal(n) * env(n, 0.001, d) * 0.35

def beat(d=0.28):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*(70 + 30*np.exp(-t*20))*t) * env(n, 0.003, d) * 0.9

def cube(d=0.05):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2*np.pi*900*t) + 0.4*rng.standard_normal(n)) * env(n, 0.001, d) * 0.4

def whoosh(d=0.35):
    n = int(d * SR)
    x = rng.standard_normal(n); k = 24; x = np.convolve(x, np.ones(k)/k, 'same')
    return x * np.sin(np.pi * np.arange(n) / n) * 1.6

def pop(d=0.18):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*(260*np.exp(-t*8))*t) * env(n, 0.001, d) * 0.8

KIND = {'plic': lambda: plic(), 'plicC': lambda: plic(1300, 0.12), 'beat': beat, 'cube': cube,
        'tap': tap, 'cut': lambda: whoosh(0.18), 'gesture': lambda: whoosh(0.35), 'pop': pop}
count = 0
for e in D['ev']:
    t = e['t'] / F
    if t >= DUR: continue
    put(t, KIND.get(e['type'], lambda: plic())(), e.get('pan', 0), gain=0.7)
    count += 1

peak = np.abs(out).max() or 1
out = out / peak * 0.8
path = os.path.join(H, 'out', 'sfx_synth.wav')
os.makedirs(os.path.dirname(path), exist_ok=True)
w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close()
print(count, 'efeitos ->', path)
