"""Mix: tudo o que a fita teria gravado → out/mix.wav (48 kHz estéreo). Sem trilha musical.
Ambiente do quarto, chiado de fita, motor da câmera, batidas, vozes (atrás da porta / viva-voz / dentro do armário / sussurro final),
sinal de chamada, vibração, respiração no armário, choro, toque do celular, maçaneta, dobradiça, drone grave, rasgo da fita, silêncio digital.
Os tempos vêm de events.json (window.EV da página)."""
import os, json, sys
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit

rng = np.random.default_rng(7)
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']; N = int(DUR * SR) + SR
ev = lambda ty: [e for e in EV if e['type'] == ty]
one = lambda ty: ev(ty)[0]
sec = lambda d: int(round(d * SR))
tt = np.arange(N) / SR
def nz(n): return rng.standard_normal(n)
def envl(n, a, r):
    x = np.ones(n); na = min(n, sec(a)); x[:na] = np.linspace(0, 1, na); nr = min(n, sec(r)); x[n - nr:] *= np.linspace(1, 0, nr); return x
def bus(): return np.zeros((N, 2))
def put(b, x, t, g=1., pan=0.): add(b, np.asarray(x, np.float64), t, g, pan)
def rms(x): return np.sqrt(np.mean(x ** 2) + 1e-12)
def reverb(x, dec=.35, mix=.25, pre=.012):
    n = sec(dec * 3); ir = nz(n) * np.exp(-np.arange(n) / SR / dec * 3.0); ir = lp(ir, 5000); ir[:sec(pre)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
    y = np.concatenate([x, np.zeros(n)]); w = np.pad(fftconvolve(x, ir), (0, 1))[:len(y)]; return (1 - mix) * y + mix * w * rms(x) / max(rms(w), 1e-9)

TON = one('recOn')['t'] + .25; TOFF = one('recOff')['t']
HU = one('hush'); H0, H1 = HU['t'], HU['t'] + HU['d']
alive = ((tt > TON) & (tt < TOFF)).astype(float); alive[(tt >= H0) & (tt < H1)] = 0

# ————— Vozes —————
def voice(i):
    y, sr = sf.read(os.path.join(HERE, 'voices', i + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    return soxr.resample(y, sr, SR)
def breathy(x, amt):
    """sussurro: ruído moldado pelo envelope e pelo espectro da voz"""
    e = np.convolve(np.abs(x), np.ones(sec(.02)) / sec(.02), 'same')
    n = bp(nz(len(x)), 900, 6500) * e * 2.2
    return (1 - amt) * x + amt * n
def through_door(x):      # abafado pela madeira, perto do batente
    y = breathy(x, .55); y = lp(y, 1700, 3); y = y + .4 * bp(y, 180, 420); return reverb(y, .25, .2)
def phone(x, hot=1.0):    # viva-voz do celular
    y = bp(x, 420, 3300, 4); y = np.tanh(y / max(np.abs(y).max(), 1e-9) * 2.2 * hot); y = y + .3 * bp(y, 1500, 2600); return reverb(y, .15, .08)
def closet(x):            # dentro do armário: caixa de madeira, ressonância grave, muito perto
    y = breathy(x, .5); y = lp(y, 2200, 2); y = y + .7 * bp(y, 260, 520); return reverb(y, .12, .35, .004)
def close_mic(x):         # Lucas, rente ao microfone da câmera
    y = x + .5 * lp(x, 220); return compress(y / max(np.abs(y).max(), 1e-9), .3, 3.0)
def last_whisper(x):      # a coisa, colada no ouvido: um pouco mais lenta e grave, seca
    y = soxr.resample(x, SR, int(SR / .9)); y = breathy(y, .62); return hp(y, 120)

V = bus()
for e in ev('line'):
    x = voice(e['id']); who = e['who']
    if who == 'DOOR': y, g, pan = through_door(x), .55, .08
    elif who == 'PHONE': y, g, pan = phone(x, 1.6 if e['id'] == 'm5' else 1.0), (.55 if e['id'] == 'm5' else .55), -.1
    elif who == 'CLOSET': y, g, pan = closet(x), .7, 0
    elif who == 'ME': y, g, pan = close_mic(x), .5, 0
    else: y, g, pan = last_whisper(x), .85, 0
    y = y / max(rms(y), 1e-9) * .08
    put(V, y, e['t'], g * 1.6, pan)

# ————— Ambiente —————
B = bus()
room = lp(np.cumsum(nz(N)) * .002, 180); room -= lp(room, 15); room /= rms(room)
hiss = hp(nz(N), 3500) * .3
fridge = (np.sin(2 * np.pi * 60 * tt) * .5 + np.sin(2 * np.pi * 120 * tt) * .3 + np.sin(2 * np.pi * 180 * tt) * .15) * (.8 + .2 * np.sin(2 * np.pi * .07 * tt))
motor = bp(nz(N), 900, 1400) * .25 + np.sin(2 * np.pi * 457 * tt) * .03
amb = (room * .035 + hiss * .02 + fridge * .006 + motor * .01) * alive
B[:, 0] += amb; B[:, 1] += amb * .97
# drone grave a partir da respiração no armário
dr = lp(np.cumsum(nz(N)) * .002, 55); dr /= rms(dr)
d_env = np.clip((tt - one('breath')['t']) / 15, 0, 1) ** 1.5
drone = (dr * .5 + np.sin(2 * np.pi * 41 * tt) * .5 + np.sin(2 * np.pi * 43.5 * tt) * .5 + .25 * np.sin(2 * np.pi * 82 * tt)) * d_env * .05 * alive
B[:, 0] += drone; B[:, 1] += drone

# ————— Foley —————
F = bus()
def knock():
    n = sec(.35); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 95 * t) * np.exp(-t / .05) + .6 * np.sin(2 * np.pi * 180 * t) * np.exp(-t / .03)
    hit = bp(nz(n), 300, 2400) * np.exp(-t / .012)
    return lp(body + hit * .7, 2500)
for e in ev('knock'): put(F, knock(), e['t'], .9, .05)
def clack(v=1):
    n = sec(.12); t = np.arange(n) / SR; return (bp(nz(n), 1500, 6000) * np.exp(-t / .006) + np.sin(2 * np.pi * 300 * t) * np.exp(-t / .02) * .5) * v
put(F, clack(), one('recOn')['t'], .5); put(F, clack(.8), TOFF, .5)
def rustle(v, d=.6):
    n = sec(d); x = bp(nz(n), 800, 5000) * (np.abs(lp(nz(n), 12)) * 6) * envl(n, .08, .3); return x * v * .25
for e in ev('rustle'): put(F, rustle(e['v']), e['t'], .5, rng.uniform(-.3, .3))
def tone(f, d, am=None):
    n = sec(d); t = np.arange(n) / SR; x = np.sin(2 * np.pi * f * t) * envl(n, .01, .02); return x
for e in ev('ringback'): put(F, phone(tone(425, .8)) * .3, e['t'], .25, -.1)
put(F, clack(.4), one('pickup')['t'], .4, -.1)
def buzz():
    n = sec(.55); t = np.arange(n) / SR; g = ((t % .27) < .2).astype(float)
    x = (np.sign(np.sin(2 * np.pi * 172 * t)) * .5 + bp(nz(n), 150, 900) * .3) * lp(g, 60); return lp(x, 1800)
for e in ev('buzz'): put(F, buzz(), e['t'], .35, -.1)
def servo(d):
    n = sec(d); t = np.arange(n) / SR; f = 2600 + 300 * np.sin(2 * np.pi * 1.3 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * envl(n, .05, .05) * .05 + bp(nz(n), 2000, 4000) * .02
for e in ev('zoom'): put(F, servo(e['d']), e['t'], .5)
def tick():
    n = sec(.03); t = np.arange(n) / SR; return bp(nz(n), 3000, 8000) * np.exp(-t / .003)
for e in ev('af'): put(F, tick(), e['t'], .12)
def knob(d):
    n = sec(d); t = np.arange(n) / SR
    rat = bp(nz(n), 1800, 5000) * (np.abs(np.sin(2 * np.pi * 9 * t)) ** 6) * .5
    sq = np.sin(2 * np.pi * (900 + 400 * t / d) * t) * .15 * envl(n, .2, .2)
    return (rat + sq) * envl(n, .1, .2)
for e in ev('knob'): put(F, knob(e['d']), e['t'], .45, .1)
def creak(d):
    n = sec(d); t = np.arange(n) / SR; out = np.zeros(n); k = 0.0
    while k < d:
        f = 180 + 120 * np.sin(k * 2.1); m = sec(.035); i = sec(k)
        if i + m < n: out[i:i + m] += np.sin(2 * np.pi * f * np.arange(m) / SR) * np.hanning(m)
        k += .02 + .05 * abs(np.sin(k * 3.3)) + rng.uniform(0, .03)
    return bp(out, 150, 2500) * envl(n, .3, .4) * .6
put(F, creak(one('creak')['d']), one('creak')['t'], .5)
def ring():
    n = sec(.8); t = np.arange(n) / SR; f = np.where(t < .4, 1318.5, 987.8)
    x = np.sign(np.sin(2 * np.pi * f * t)) * .3 + np.sin(2 * np.pi * f * t) * .4
    return phone(x * ((t % .4) < .32), 1.2)
for e in ev('ring'): put(F, ring(), e['t'], .2, -.15)
def tear(d):
    n = sec(d); return bp(nz(n), 400, 7000) * envl(n, .01, .03) * .6
put(F, tear(one('tear')['d']), one('tear')['t'], .5)

# respiração: Lucas (perto, segue o medo) e a coisa no armário (pesada, úmida)
R = bus()
FEARK = [(0, .15), (3, .2), (5.3, .55), (11, .45), (18, .6), (25, .85), (31.9, .9), (36.5, .9), (41.2, 1), (46.4, .8), (55, .8)]
fear = np.interp(tt, [a for a, _ in FEARK], [b for _, b in FEARK])
rate = .25 + .35 * fear; ph = np.cumsum(rate) / SR
br = np.maximum(0, np.sin(2 * np.pi * ph)) ** 2 * .6 + np.maximum(0, -np.sin(2 * np.pi * ph)) ** 2 * .35
lucas = bp(nz(N), 500, 4000) * br * (.012 + .02 * fear) * alive
talking = np.zeros(N)
for e in ev('line'):
    if e['who'] == 'ME': talking[sec(e['t']):sec(e['t'] + 2.2)] = 1
lucas *= 1 - .9 * talking
R[:, 0] += lucas; R[:, 1] += lucas
b0 = one('breath')['t']; bn = sec(TOFF - b0)
t2 = np.arange(bn) / SR; cyc = np.maximum(0, np.sin(2 * np.pi * t2 / 2.4)) ** 1.5
thing = (bp(nz(bn), 150, 1200) * cyc + .4 * bp(nz(bn), 60, 220) * cyc) * envl(bn, .6, .3) * .09
put(R, thing, b0, 1.0, .25)
so = one('sob'); n = sec(so['d'] + .6); t3 = np.arange(n) / SR
sob = bp(nz(n), 400, 3000) * (np.abs(np.sin(2 * np.pi * 3.2 * t3)) ** 3) * envl(n, .05, .4) * .12 + np.sin(2 * np.pi * (240 + 30 * np.sin(2 * np.pi * 5 * t3)) * t3) * (np.abs(np.sin(2 * np.pi * 1.6 * t3)) ** 4) * .015
put(R, sob, so['t'], 1.0)

# ————— Mixagem —————
mix = V * 1.0 + B * .6 + F * .9 + R * .9
gate = alive.copy(); gate[tt >= TOFF + .1] = 0
x1 = [e for e in ev('line') if e['id'] == 'x1'][0]
mix[:, 0] *= np.maximum(gate, 0); mix[:, 1] *= np.maximum(gate, 0)
# depois do REC desligar: zero digital, só o sussurro final
w = bus(); e = x1; y = last_whisper(voice('x1')); y = y / rms(y) * .08; put(w, y, e['t'], 1.6)
mix += w
mix[(tt >= H0) & (tt < H1)] = 0
mix = limit(mix / max(np.abs(mix).max(), 1e-9) * .9, .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix[:int(DUR * SR)].astype(np.float32), SR)
print('mix ok', mix.shape)
