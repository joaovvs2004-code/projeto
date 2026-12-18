"""Exporta os tempos exatos das falas e das legendas, com a mesma conta de src/Video.jsx
(legenda palavra a palavra em grupos de 3), arredondados ao quadro em que aparecem no vídeo (30 fps).
Saída em narracao/: falas.srt, legendas.srt e tempos.md. Uso: python3 tools/export_tempos.py"""
import json, math, os
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
FPS = 30; OUT = os.path.join(H, 'narracao'); os.makedirs(OUT, exist_ok=True)

def frame_at(t):  # primeiro quadro f com f/FPS >= t (é quando a legenda aparece ou some)
    f = math.ceil(t * FPS)
    while f > 0 and (f - 1) / FPS >= t: f -= 1
    while f / FPS < t: f += 1
    return f
def srt(f):
    ms = round(f / FPS * 1000); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
def seg(f): return f'{f / FPS:.2f}'.replace('.', ',')

cues = TL['cues']; falas = []; grupos = []
for i, (t0, text) in enumerate(cues):
    t1 = cues[i + 1][0] - 0.2 if i < len(cues) - 1 else TL['capEnd']
    ws = [{'w': w.replace('*', '')} for w in text.split(' ')]
    tot = sum(len(o['w']) + 3 for o in ws); span = min(t1 - t0, tot / 13); acc = t0
    for o in ws: o['t'] = acc; acc += (len(o['w']) + 3) / tot * span
    fa, fb = frame_at(t0), frame_at(t1)
    limpo = text.replace('*', '')
    falas.append((fa, fb, limpo))
    for g in range(0, len(ws), 3):
        ga = frame_at(ws[g]['t']); gb = frame_at(ws[g + 3]['t']) if g + 3 < len(ws) else fb
        grupos.append((ga, gb, ' '.join(o['w'] for o in ws[g:g + 3]), i + 1))

with open(os.path.join(OUT, 'falas.srt'), 'w') as f:
    for n, (a, b, t) in enumerate(falas, 1): f.write(f'{n}\n{srt(a)} --> {srt(b)}\n{t}\n\n')
with open(os.path.join(OUT, 'legendas.srt'), 'w') as f:
    for n, (a, b, t, _) in enumerate(grupos, 1): f.write(f'{n}\n{srt(a)} --> {srt(b)}\n{t}\n\n')

L = ['# Sr. SabeTudo: por que você esquece seus sonhos (tempos da narração)', '',
     f'Vídeo de {seg(round(TL["dur"] * FPS))} s, 30 quadros por segundo. Os tempos estão em segundos, contados a partir do começo do vídeo, '
     'exatamente como aparecem na tela. Cada fala termina 0,2 s antes da próxima começar.', '',
     '## Falas (para a ElevenLabs)', '',
     '| Nº | Início | Fim | Duração | Caracteres | Ritmo | Fala |', '|---|---|---|---|---|---|---|']
for n, (a, b, t) in enumerate(falas, 1):
    d = (b - a) / FPS
    L.append(f'| {n} | {seg(a)} | {seg(b)} | {d:.2f} s'.replace('.', ',') + f' | {len(t)} | {len(t) / d:.0f} car/s | {t} |')
L += ['', f'A narração termina em {seg(falas[-1][1])} s. Depois disso vem só a tela final (sem fala) até {seg(round(TL["dur"] * FPS))} s.', '',
      '## Legendas (grupos de até 3 palavras)', '',
      'Dentro de cada grupo, as palavras surgem uma a uma; o tempo abaixo é o do grupo inteiro na tela.', '',
      '| Nº | Fala | Início | Fim | Legenda |', '|---|---|---|---|---|']
for n, (a, b, t, k) in enumerate(grupos, 1): L.append(f'| {n} | {k} | {seg(a)} | {seg(b)} | {t} |')
open(os.path.join(OUT, 'tempos.md'), 'w').write('\n'.join(L) + '\n')
print(len(falas), 'falas,', len(grupos), 'legendas ->', OUT)
