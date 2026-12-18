"""Linha do tempo do vídeo do castelo medieval, presa à narração pronta (narracao/voz.mp3, sem cortes nem aceleração).

Cada trecho vai de uma respiração a outra da voz (início e fim medidos por tools/transcreve.py, texto conferido com o
Whisper e corrigido à mão: "fôso" -> "fosso"). Dentro do trecho, cada palavra recebe uma parte do tempo proporcional
às suas sílabas. Os cortes das 18 cenas são os do ROTEIRO.md (cenas.csv). Legendas: só o texto que a voz fala
(*palavra* = destaque amarelo). Saída: src/timeline.json. Uso: python3 tools/timeline.py"""
import csv, json, os, re, subprocess
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30; SR = 48000; TAIL = 0.0      # o vídeo termina junto com o áudio (sem cena extra depois da última palavra)

# (início, fim, texto do trecho) — a cena de cada trecho sai do corte em cenas.csv
TRECHOS = [
    (0.060, 2.747, 'Você constrói *muros* para proteger seu *castelo.*'),
    (3.123, 7.236, 'Mas percebe que eles são *vulneráveis* e não conseguem impedir uma *invasão.*'),
    (7.810, 8.177, 'Então...'),
    (8.424, 9.140, 'Você adiciona...'),
    (9.313, 12.700, '*Torres* para melhorar a *observação* e reforçar a *defesa.*'),
    (13.219, 16.629, 'Mas os *invasores* ainda conseguem se aproximar das *muralhas.*'),
    (17.141, 17.513, 'Então...'),
    (17.742, 19.977, 'você constrói um *fosso* ao redor do *castelo.*'),
    (20.504, 20.945, 'Agora...'),
    (21.170, 24.152, 'Atravessar as defesas ficou *muito* *mais* *difícil.*'),
    (24.734, 26.372, 'Mas ainda existe um *problema.*'),
    (26.758, 27.404, 'a *entrada*'),
    (27.548, 28.153, '*principal.*'),
    (28.728, 29.084, 'Então...'),
    (29.311, 30.184, 'você constrói uma'),
    (30.336, 34.830, '*ponte* *levadiça,* que pode ser *levantada* para impedir a passagem dos invasores.'),
    (35.371, 37.755, 'Mas o *portão* ainda precisa de *proteção.*'),
    (38.246, 38.602, 'Então...'),
    (38.817, 42.333, 'Você adiciona um *portão* *reforçado* e uma *entrada* *defensiva.*'),
    (42.910, 43.368, 'Depois,'),
    (43.637, 45.192, 'constrói *muralhas* *internas,*'),
    (45.420, 46.480, '*torres* *adicionais,*'),
    (46.688, 51.113, 'e uma *fortaleza* *central* para proteger as partes mais importantes do castelo.'),
    (51.654, 53.578, 'Agora chegou a hora do *teste.*'),
    (53.737, 56.781, 'Os invasores tentam atravessar o *fosso,*'),
    (56.983, 59.574, 'alcançar as *muralhas* e passar pela *entrada.*'),
    (60.003, 63.912, 'Mas cada *camada* de defesa dificulta ainda mais a invasão.'),
    (64.285, 65.042, '*Parabéns!*'),
    (65.268, 67.380, 'Você construiu um *castelo* *medieval*'),
    (67.585, 69.881, 'com um verdadeiro *sistema* de *defesa.*'),
    (70.337, 71.697, '*Comente* aí o que você achou.'),
    (71.953, 74.915, '*Siga* e se *inscreva* para mais construções como essa.'),
]


def silabas(w):
    w = re.sub(r'[^a-zà-ú]', '', w.lower())
    return max(1, len(re.findall(r'[aeiouáéíóúâêôãõà]+', w)))


def main():
    cortes = [(f"c{r['cena']}", float(r['inicio_s']), float(r['fim_s']), r['titulo']) for r in csv.DictReader(open(os.path.join(H, 'cenas.csv')))]
    cues = {}
    for a, b, txt in TRECHOS:
        name = next(c for c, t0, t1, _ in cortes if t0 <= a < t1)
        ws = txt.split(' '); k = np.array([silabas(w) + 0.6 for w in ws]); edges = a + (b - a) * np.concatenate([[0], np.cumsum(k) / k.sum()])
        c = cues.setdefault(name, {'text': [], 'times': []})
        c['text'] += ws; c['times'] += [[round(float(edges[i]), 3), round(float(edges[i + 1]), 3)] for i in range(len(ws))]
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(H, 'narracao', 'voz.mp3'), '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32); voz = len(y) / SR
    dur = round(max(voz + TAIL, cortes[-1][2]), 3)   # fim do roteiro (75,08 s): respiro final do próprio áudio
    n = SR // FPS; fr = len(y) // n; rms = np.sqrt((y[:fr * n].reshape(fr, n) ** 2).mean(1))
    m = np.clip(rms / (np.percentile(rms[rms > 0.01], 90) + 1e-9), 0, 1) ** 0.8
    m = np.convolve(m, [0.25, 0.5, 0.25], 'same'); m[m < 0.08] = 0
    m = np.concatenate([m, np.zeros(int(dur * FPS) + 2 - len(m))]) if len(m) < int(dur * FPS) + 2 else m
    scenes = [[t0, c] for c, t0, t1, _ in cortes]
    names = [c for c, *_ in cortes if c in cues]
    TL = {'fps': FPS, 'dur': dur, 'voz': round(voz, 3), 'scenes': scenes, 'titulos': {c: t for c, _, _, t in cortes},
          'cues': [[nm, cues[nm]['times'][0][0], cues[nm]['times'][-1][1], ' '.join(cues[nm]['text']), cues[nm]['times']] for nm in names],
          'mouth': [round(float(v), 2) for v in m]}
    json.dump(TL, open(os.path.join(H, 'src', 'timeline.json'), 'w'), ensure_ascii=False)
    assert abs(cortes[-1][2] - dur) < 0.02, (cortes[-1][2], dur)
    for c, t0, t1, tit in cortes:
        print(f'{t0:6.2f}-{t1:6.2f} {c} {tit[:28]:28s} {" ".join(cues.get(c, {"text": []})["text"]).replace("*", "")[:70]}')
    print('duração', dur, 'voz', round(voz, 3), 'quadros', round(dur * FPS))


if __name__ == '__main__':
    main()
