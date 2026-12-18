"""Linha do tempo do vídeo "Construindo Veneza", presa à narração pronta (narracao/voz.mp3, sem cortes nem aceleração).

Cada trecho abaixo vai de uma respiração a outra da voz (início e fim medidos por tools/transcreve.py, texto conferido
com o Whisper). Dentro do trecho, cada palavra recebe uma parte do tempo proporcional às suas sílabas.
Legendas: o texto que a voz fala (*palavra* = destaque amarelo). Saída: src/timeline.json. Uso: python3 tools/timeline.py"""
import json, os, re, subprocess
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30; SR = 48000; TAIL = 2.1      # vista final da cidade depois da última palavra

# (cena, início, fim, texto do trecho)
TRECHOS = [
    ('terreno', 0.07, 3.37, 'Você encontra algumas pequenas *ilhas* no meio de uma *lagoa*'),
    ('terreno', 3.69, 5.50, 'e decide construir sua *casa* ali.'),
    ('problema', 5.95, 7.47, 'Mas existe um *problema:*'),
    ('problema', 7.94, 9.74, 'o terreno é formado por *lama*'),
    ('problema', 9.96, 11.53, 'e não suporta muito *peso.*'),
    ('estacas', 11.94, 12.30, 'Então,'),
    ('estacas', 12.47, 16.05, 'você começa a fincar *centenas* de *estacas* de madeira no solo'),
    ('estacas', 16.29, 17.80, 'para reforçar a *fundação.*'),
    ('plataforma', 18.22, 22.00, 'Só que ainda precisa criar uma *base* para sustentar sua construção.'),
    ('plataforma', 22.41, 25.70, 'Você coloca várias *camadas* de *madeira* sobre as estacas,'),
    ('plataforma', 26.02, 28.09, 'formando uma *plataforma* *resistente.*'),
    ('construcoes', 28.45, 28.92, 'Agora,'),
    ('construcoes', 29.13, 30.45, 'começa a construir com'),
    ('construcoes', 30.60, 31.71, '*pedras* e *tijolos.*'),
    ('construcoes', 32.11, 34.75, 'Mas a *água* *salgada* ameaça as *paredes.*'),
    ('construcoes', 35.11, 35.46, 'Então,'),
    ('construcoes', 35.64, 36.34, 'você utiliza'),
    ('construcoes', 36.47, 38.84, 'pedras *resistentes* à *umidade* na base'),
    ('construcoes', 39.11, 40.88, 'e desenvolve uma estrutura para'),
    ('construcoes', 41.00, 42.26, 'proteger a *alvenaria.*'),
    ('expansao', 42.67, 44.74, 'A primeira *casa* fica *pronta!*'),
    ('expansao', 45.15, 48.05, 'Mas você percebe que precisa de mais *espaço.*'),
    ('expansao', 48.47, 48.83, 'Então,'),
    ('expansao', 49.04, 50.51, 'constrói novas *casas,*'),
    ('expansao', 50.81, 53.08, 'abre *canais* para circulação de *barcos*'),
    ('expansao', 53.34, 55.15, 'e conecta as ilhas com *pontes.*'),
    ('revelacao', 55.51, 56.35, 'E, aos poucos,'),
    ('revelacao', 56.55, 58.19, 'aquela pequena construção'),
    ('revelacao', 58.45, 60.86, 'se transforma em uma *cidade* *inteira!*'),
    ('revelacao', 61.31, 61.95, '*Parabéns!*'),
    ('revelacao', 62.21, 64.42, 'Você acabou de construir *Veneza,*'),
    ('revelacao', 64.69, 67.66, 'uma das cidades mais *impressionantes* do mundo!'),
]


def silabas(w):
    w = re.sub(r'[^a-zà-ú]', '', w.lower())
    return max(1, len(re.findall(r'[aeiouáéíóúâêôãõà]+', w)))


def main():
    cues = {}
    for name, a, b, txt in TRECHOS:
        ws = txt.split(' '); k = np.array([silabas(w) + 0.6 for w in ws]); edges = a + (b - a) * np.concatenate([[0], np.cumsum(k) / k.sum()])
        c = cues.setdefault(name, {'text': [], 'times': []})
        c['text'] += ws; c['times'] += [[round(float(edges[i]), 3), round(float(edges[i + 1]), 3)] for i in range(len(ws))]
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(H, 'narracao', 'voz.mp3'), '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32); voz = len(y) / SR; dur = round(voz + TAIL, 3)
    n = SR // FPS; fr = len(y) // n; rms = np.sqrt((y[:fr * n].reshape(fr, n) ** 2).mean(1))
    m = np.clip(rms / (np.percentile(rms[rms > 0.01], 90) + 1e-9), 0, 1) ** 0.8
    m = np.convolve(m, [0.25, 0.5, 0.25], 'same'); m[m < 0.08] = 0
    names = list(cues)
    scenes = [[0.0 if i == 0 else round(cues[nm]['times'][0][0] - 0.15, 3), nm] for i, nm in enumerate(names)]
    TL = {'fps': FPS, 'dur': dur, 'voz': round(voz, 3), 'scenes': scenes,
          'cues': [[nm, cues[nm]['times'][0][0], cues[nm]['times'][-1][1], ' '.join(cues[nm]['text']), cues[nm]['times']] for nm in names],
          'mouth': [round(float(v), 2) for v in m]}
    json.dump(TL, open(os.path.join(H, 'src', 'timeline.json'), 'w'), ensure_ascii=False)
    for (t, nm), nx in zip(scenes, scenes[1:] + [[dur, 'fim']]):
        print(f'{t:6.2f}-{nx[0]:6.2f} {nm:12s} {" ".join(cues[nm]["text"]).replace("*", "")[:80]}')
    print('duração', dur, 'voz', round(voz, 2))


if __name__ == '__main__':
    main()
