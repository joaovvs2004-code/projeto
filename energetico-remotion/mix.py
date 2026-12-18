"""Som do filme Energético (sem narração): lápis + efeitos + trilha acústica. Rode: /root/lemo-opuscar/.venv/bin/python mix.py"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, thump

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'public')
FROM = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0
TO = 0.0
FULL = float(json.load(open(os.path.join(HERE, 'src', 'timeline.json')))['dur'])
D = json.load(open(os.path.join(HERE, 'sfx.json')))
DUR = float(D['dur']); EV = D['ev']; N = int(round(DUR * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(7)


# ---------------- pencil foley ----------------
def activity(kinds):
    a = np.zeros(N); pw = np.zeros(N)
    for e in EV:
        if e['type'] not in kinds: continue
        i0 = int(e['t'] * SR); i1 = min(N, int((e['t'] + max(e['d'], 0.035)) * SR))
        if i1 <= i0: continue
        n = i1 - i0; env = np.ones(n)
        r = min(n // 3, int(0.01 * SR))
        if r > 0: env[:r] = np.linspace(0, 1, r); env[-r:] = np.linspace(1, 0, r)
        a[i0:i1] += env; pw[i0:i1] += env * e.get('pan', 0)
    pan = np.where(a > 1e-6, pw / np.maximum(a, 1e-6), 0)
    level = 1 - np.exp(-a * 1.1)
    k = int(0.015 * SR); ker = np.ones(k) / k
    return np.convolve(level, ker, 'same'), np.convolve(pan, ker, 'same')


def tooth_noise(lo, hi, grain_hz, depth, seed):
    r = np.random.default_rng(seed)
    x = bp(r.standard_normal(N), lo, hi, 2)
    g = lp(np.abs(r.standard_normal(N)), grain_hz, 1); g = g / (np.percentile(g, 95) + 1e-9)
    return x * ((1 - depth) + depth * np.clip(g, 0, 2.5))


def hand(rate, seed, sharp=1.0):
    r = np.random.default_rng(seed)
    ph = np.cumsum(rate * (1 + 2.5 * lp(r.standard_normal(N), 3, 1)) / SR) * 2 * np.pi
    return (0.5 + 0.5 * np.abs(np.sin(ph))) ** sharp


def pan_st(x, pan):
    th = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1)


fol = np.zeros((N, 2))
lv, pn = activity(['pencil']); fol += pan_st(tooth_noise(700, 4200, 380, 0.9, 1) * hand(5, 2) * lv, pn * 0.55) * 0.28
lv, pn = activity(['light']); fol += pan_st(tooth_noise(1400, 5200, 500, 0.9, 3) * hand(7, 4) * lv, pn * 0.55) * 0.11
lv, pn = activity(['write']); fol += pan_st(tooth_noise(900, 4800, 450, 0.92, 5) * hand(10, 6, 1.6) * lv, pn * 0.55) * 0.27
lv, pn = activity(['color']); fol += pan_st(tooth_noise(320, 2600, 220, 0.75, 7) * hand(13, 8, 2.0) * lv, pn * 0.55) * 0.23
for e in EV:
    t, d, p = e['t'], e['d'], e.get('pan', 0)
    if e['type'] == 'tap':
        add(fol, hp(click(pitch=0.7 + rng.random() * 0.25, v=1.0), 1800) * 0.035, t, 1.0, p * 0.5)
    elif e['type'] in ('gesture', 'punch'):
        n = int(d * SR); x = lp(hp(rng.standard_normal(n), 150), 1300, 2)
        u = np.linspace(0, 1, n); env = np.sin(np.pi * u) ** 1.5
        g = np.stack([x * env, np.roll(x, 211) * env], 1) * (0.05 if e['type'] == 'gesture' else 0.07)
        i0 = int(t * SR); i1 = min(N, i0 + n); fol[i0:i1] += g[:i1 - i0]
    elif e['type'] == 'morph':   # an inhale into the cup, then the colour turning over
        n = int(d * SR); u = np.linspace(0, 1, n)
        nz = rng.standard_normal(n); x = (lp(nz, 400, 2) * (1 - u) + lp(nz, 2800, 2) * u) * u ** 2.5 * np.where(u < 0.33, 1, np.exp(-(u - 0.33) * 6))
        add(fol, x / (np.abs(x).max() + 1e-9) * 0.16, t, 1.0, 0)
        add(fol, thump(0.8, 62) * 0.22, t + 0.35, 1.0, 0)
        add(fol, hp(click(pitch=0.5, v=1.0), 600) * 0.08, t + 1.03, 1.0, -0.2)   # the colour lands as the cherry
    elif e['type'] == 'cut':
        add(fol, lp(whoosh(0.22, 1.0), 4000) * 0.07, t - 0.11, 1.0, 0)
    elif e['type'] == 'crack':   # first crack: a few dry pops, the first the loudest
        for k, (dt, v) in enumerate([(0, 1.0), (0.07, 0.6), (0.16, 0.75), (0.26, 0.45), (0.41, 0.55), (0.6, 0.35)]):
            c = hp(click(pitch=1.3 + rng.random() * 0.6, v=1.0), 900) * 0.6
            nb = lp(rng.standard_normal(int(0.012 * SR)), 5000) * np.exp(-np.arange(int(0.012 * SR)) / (0.003 * SR)); c[:len(nb)] += nb * 0.4
            add(fol, c * 0.34 * v, t + dt, 1.0, rng.uniform(-0.4, 0.4))
    elif e['type'] == 'grains':  # grounds pattering through the air into the cup
        for k in range(160):
            tk = t + rng.uniform(0, d) ** 1.2 * (d / d ** 1.2)
            g = hp(rng.standard_normal(int(0.004 * SR)), 2500) * np.exp(-np.arange(int(0.004 * SR)) / (0.0012 * SR))
            add(fol, g * 0.05 * rng.uniform(0.3, 1), tk, 1.0, np.clip(-0.2 + (tk - t) / d * 0.9 + rng.normal(0, 0.15), -1, 1))
    elif e['type'] == 'pour':
        n = int(d * SR); u = np.linspace(0, 1, n)
        x = bp(rng.standard_normal(n), 500, 3500, 2) * (0.6 + 0.4 * np.abs(np.sin(np.cumsum(9 + 4 * rng.standard_normal(n) * 0.01) / SR * 2 * np.pi)))
        env = np.minimum(1, u / 0.1) * np.minimum(1, (1 - u) / 0.3)
        add(fol, x / (np.abs(x).max() + 1e-9) * env * 0.09, t, 1.0, p * 0.6)
room = lp(rng.standard_normal(N), 420, 2) * 0.003
fol += np.stack([room, np.roll(room, 1013)], 1)


for e in EV:
    t, p = e['t'], e.get('pan', 0)
    if e['type'] == 'beat':   # heart thump
        add(fol, thump(0.7, 55) * 0.28, t, 1.0, 0); add(fol, thump(0.5, 48) * 0.18, t + 0.17, 1.0, 0)
    elif e['type'] in ('plic', 'plicC'):
        add(fol, hp(click(pitch=1.6 if e['type'] == 'plic' else 1.1, v=1.0), 900) * 0.12, t, 1.0, p * 0.5)
    elif e['type'] == 'cube':
        add(fol, hp(click(pitch=0.9 + rng.random() * 0.3, v=1.0), 500) * 0.14, t, 1.0, p * 0.5)
        add(fol, thump(0.25, 140) * 0.06, t, 1.0, 0)
    elif e['type'] == 'pop':  # can opening
        n = int(0.35 * SR); x = bp(rng.standard_normal(n), 2000, 8000, 2) * np.exp(-np.arange(n) / (0.08 * SR))
        add(fol, hp(click(pitch=0.6, v=1.0), 400) * 0.2, t, 1.0, 0); add(fol, x * 0.12, t + 0.02, 1.0, 0)

BEAT = 60 / 92; BAR = 4 * BEAT
CH = {'Dmaj7': ([50, 57, 61, 66], 38, 45), 'Bm7': ([47, 54, 57, 62], 35, 42), 'Gmaj7': ([55, 59, 62, 66], 31, 38),
      'A7sus': ([57, 62, 64, 67], 33, 40), 'Em7': ([52, 55, 59, 62], 40, 47), 'Dmaj9': ([54, 57, 61, 64], 38, 45)}
CHART = ['Dmaj7', 'Bm7', 'Gmaj7', 'A7sus', 'Dmaj7', 'Bm7', 'Em7', 'A7sus']
QUIET = []
quiet = lambda t: any(a <= t < b for a, b in QUIET)
END = float(json.load(open(os.path.join(HERE, 'src', 'timeline.json')))['capEnd'])
ev = []
gpat = [[1, 3, 4, 6], [1, 3, 5, 6]]
b = 0
while b * BAR < END:
    t0 = b * BAR; vo, root, fifth = CH[CHART[b % 8]]; sparse = b < 2
    if not sparse:
        for beat, pp in ((0, root), (2, fifth)):
            t = t0 + beat * BEAT
            if not quiet(t) and t < END: ev.append((t, 'jazz_bass', pp, BEAT * 1.6, 0.6, -0.05, 0.95))
    for k in gpat[b % 2]:
        t = t0 + k / 2 * BEAT
        if t < 0.6 or quiet(t) or t >= END or (sparse and k not in (1, 4)): continue
        for j, pp in enumerate(vo): ev.append((t + j * 0.011, 'guitar_nylon', pp, 0.32, 0.32 + 0.06 * (k % 2), -0.18 + j * 0.06, 0.62))
    b += 1
for i in range(int(END / (BEAT / 2))):
    t = i * BEAT / 2
    if t < 2 * BAR or quiet(t): continue
    ev.append((t, 'world_perc', 'egg_shaker_soft', 0.2, 0.18 + 0.1 * (i % 2), 0.3, 0.45))
for T in (END,):
    for j, pp in enumerate(CH['Dmaj9'][0] + [69]): ev.append((T + j * 0.03, 'guitar_nylon', pp, 2.2, 0.5, -0.25 + j * 0.08, 0.7))
    ev.append((T, 'jazz_bass', 38, 2.0, 0.7, 0, 1.0))
for t, pp in [(a, (74, 78, 76, 81, 79)[i % 5]) for i, (a, _) in enumerate(json.load(open(os.path.join(HERE, 'src', 'timeline.json')))['scenes'][1:])] + [(END, 81)]:
    ev.append((t, 'vibraphone', pp, 1.4, 0.34, 0.25, 0.55))
S.seed(11)
music = S.render(ev, dur=FULL + 2.5, master=False)
music = S.room(music, size=0.3, mix=0.16)[:N]
if len(music) < N: music = np.vstack([music, np.zeros((N - len(music), 2))])
music *= np.clip((FULL - tt) / 3.0, 0, 1)[:, None] ** 1.3
rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12)
music *= 0.07 / rms(music)
mix = music + fol
mix = np.stack([compress(mix[:, 0], thr=0.35, ratio=2.2), compress(mix[:, 1], thr=0.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)

sf.write(os.path.join(OUT, 'mix.wav'), mix.astype(np.float32), SR)
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3))
cr = S.credits(['guitar_nylon', 'jazz_bass', 'world_perc', 'vibraphone'])
open(os.path.join(HERE, 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
