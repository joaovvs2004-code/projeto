"""Efeitos sintéticos (sem música) para o vídeo da tadalafila. Eventos nos tempos do timeline.json.
Saída: out/sfx_synth.wav (estéreo, 48 kHz). Uso: python3 tools/sfx_synth.py"""
import os, wave
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000; DUR = 52.0; N = int(DUR * SR)
out = np.zeros((N, 2)); rng = np.random.default_rng(3)

def put(t, sig, gain=0.6, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    n = min(len(sig), N - i)
    out[i:i+n, 0] += sig[:n] * gain * (1 - pan) ** 0.5
    out[i:i+n, 1] += sig[:n] * gain * (1 + pan) ** 0.5

def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / (d / 4 + 1e-6))

def plic(f=1800, d=0.09):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*(f + 400*np.exp(-t*30))*t) * env(n, 0.001, d) * 0.5

def tick(d=0.04):
    n = int(d * SR); return rng.standard_normal(n) * env(n, 0.001, d) * 0.35

def pulse(d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*(60 + 25*np.exp(-t*18))*t) * env(n, 0.003, d) * 0.9

def whoosh(d=0.6):
    n = int(d * SR); x = rng.standard_normal(n); k = 30
    x = np.convolve(x, np.ones(k)/k, 'same'); return x * np.sin(np.pi*np.arange(n)/n) * 1.5

def tension(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*(440 + 40*t)*t) * np.minimum(1, t/0.4) * (1 - t/d) * 0.35

# eventos (segundos no vídeo final, timeline de 52 s)
put(0.0, whoosh(0.5), gain=0.7)                          # título TADALAFILA entra
put(0.25, pulse(0.45), gain=0.9)                          # impacto do título
put(0.9, pulse(0.3), gain=0.9)                            # tremor do título
put(1.1, plic(1800)); put(1.6, plic(2100))                # pill "você já ouviu falar?"
for t in np.arange(4.4, 14.0, 0.8): put(float(t), pulse(0.22), gain=0.4)   # fluxo sanguíneo
put(4.0, plic(1500)); put(6.5, tick()); put(7.0, tick()) # 36 horas e relógio
put(15.0, whoosh(0.5))                                    # bexiga e próstata
put(15.5, plic(1200)); put(16.9, plic(1200))
for i in range(5): put(24.3 + i * 0.55, plic(1700 - i * 80), gain=0.5)   # efeitos em sequência
put(29.5, tension(1.2)); put(30.4, pulse(0.5), gain=0.9)  # nitratos: alerta e queda
put(38.0, tension(1.4))                                   # ereção acima de 4 horas
for t in np.arange(38.5, 44.5, 0.5): put(float(t), pulse(0.15), gain=0.5)  # alerta pulsante
put(45.2, plic(1300)); put(45.6, plic(1600))              # CTA
put(49.5, whoosh(0.4))

peak = np.abs(out).max() or 1
out = out / peak * 0.8
path = os.path.join(H, 'out', 'sfx_synth.wav'); os.makedirs(os.path.dirname(path), exist_ok=True)
w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close(); print('ok', path)
