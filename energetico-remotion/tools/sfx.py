"""Gera sfx.json a partir de src/timeline.json. Os tempos de efeito são locais a cada cena (por nome), então mudar
os inícios das cenas no timeline basta. Rode antes de mix.py."""
import json, os
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
S = dict((n, a) for a, n in TL['scenes'])
ev = []
E = lambda t, ty, d=0.3, pan=0: ev.append(dict(t=round(t, 3), type=ty, d=d, pan=pan))
for a, _ in TL['scenes'][1:]: E(a - 0.11, 'cut'); E(a, 'gesture', 0.35)
POPS = {'hook': [0.3, 1.3, 4.0, 7.2], 'intro': [0.9, 1.8], 'brain': [0.4, 3.0], 'receptor': [0.2, 4.2, 2.4], 'alert': [0.3, 2.6],
        'heart': [0.3, 4.8, 6.0, 11.8, 11.4], 'bed': [1.0, 6.0, 4.5], 'cycle': [0.5, 1.4, 2.3, 3.2, 3.6], 'sugar': [0.3, 5.6, 6.3, 7.0, 5.0],
        'kids': [0.2, 0.7], 'meter': [0.2, 0.8, 2.4, 4.0, 5.4], 'poll': [0.2, 0.6, 6.0], 'end': [0.3, 1.4]}
for n, l in POPS.items():
    if n in S:
        for p in l: E(S[n] + p, 'plic', 0.1, 0.2)
if 'heart' in S:
    for b in [3, 3.75, 4.45, 5.1, 5.7, 6.25, 6.8, 7.3, 7.8, 8.3, 8.75, 9.2, 9.65, 10.1, 10.55, 11, 11.4, 11.8, 12.25, 12.6, 13, 13.4, 13.8, 14.2, 14.6, 15]: E(S['heart'] + b, 'beat')
    E(S['heart'] + 11.8, 'plicC', 0.1)
if 'sugar' in S:
    for i in range(9): E(S['sugar'] + 2.55 + i * 0.32, 'cube')
    E(S['sugar'] + 1.0, 'pop')
if 'poll' in S:
    for i in range(3): E(S['poll'] + 2 + i * 1.6, 'tap')
if 'bed' in S:
    for k in range(12): E(S['bed'] + 0.5 + k * 0.45, 'tap', 0.05, -0.5)
for n, p in (('receptor', 4.2), ('kids', 0.2)):
    if n in S: E(S[n] + p, 'plicC', 0.1)
json.dump(dict(dur=TL['dur'], ev=sorted(ev, key=lambda e: e['t'])), open(os.path.join(H, 'sfx.json'), 'w'))
print(len(ev), 'efeitos')
