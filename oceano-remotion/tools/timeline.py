"""Linha do tempo do vídeo do oceano, presa ao áudio pronto (narracao/voz.mp3, sem cortes).

Texto das legendas: o roteiro enviado pelo usuário, cena por cena (*palavra* = destaque amarelo).
Tempo de cada palavra: narracao/palavras-whisper.json, alinhado ao roteiro por distância de edição. Palavras do roteiro
que o Whisper juntou ou separou ganham o tempo das vizinhas. Duas correções medidas na forma de onda: "Vem" começa em
16,40 s (antes é o suspiro) e "E aí" em 73,50 s (antes é a risada).
Saída: src/timeline.json com falas, cenas, duração e abertura da boca quadro a quadro (energia da voz).
Uso: python3 tools/timeline.py"""
import json, os, re, subprocess
import numpy as np

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30; SR = 48000

# (cena, texto da legenda); None = cena sem fala (suspiro, risada)
ROTEIRO = [
    ('chamado', 'Senhor *Sabe* *Tudo*'),
    ('pergunta', 'O que existe nas partes mais *profundas* do *oceano?*'),
    ('coragem', 'Você teria *coragem* de descer até o lugar *mais* *profundo* do oceano?'),
    ('criaturas', 'Porque lá embaixo existem *criaturas* tão *estranhas* que parecem ter saído de *outro* *planeta!*'),
    ('suspiro', None),
    ('mergulho', '*Vem* *comigo* descobrir!'),
    ('descida', 'Quanto mais fundo você desce, menos *luz* *do* *Sol* consegue chegar. Até que a *escuridão* se torna praticamente *completa.*'),
    ('pressao', 'E a *pressão* da água fica tão *absurda* que poderia *esmagar* estruturas que não foram feitas para suportá-la!'),
    ('vida', 'Mas é justamente nesse *ambiente* *extremo* que a *vida* continua existindo.'),
    ('dentes', 'Existem peixes com *dentes* *enormes,* criaturas *transparentes*'),
    ('biolum', 'e animais capazes de produzir a *própria* *luz* através de um fenômeno chamado *bioluminescência!*'),
    ('impressionante', 'E sabe o mais *impressionante?*'),
    ('milhares', 'Algumas dessas criaturas vivem a *milhares* *de* *metros* de profundidade, em condições que seriam *fatais* para muitos outros seres vivos.'),
    ('naopara', 'E *não* *para* *por* *aí!*'),
    ('fossa', 'No fundo do oceano existem regiões *tão* *profundas* que ainda *não* *conhecemos* completamente tudo o que existe nelas.'),
    ('cientistas', 'Os *cientistas* continuam descobrindo *novas* *espécies* e investigando esses ambientes *misteriosos.*'),
    ('coragem2', 'Agora me conta: você teria *coragem* de explorar o fundo do oceano sabendo que existem *criaturas* *assim* lá embaixo?'),
    ('risada', None),
    ('subida', 'E aí, o que você *achou?*'),
    ('comente', '*Comente* aí embaixo qual o *próximo* *tema* do próximo vídeo!'),
]
SUSPIRO = 14.80; RISADA = 72.65          # começo dos sons sem fala, medidos na forma de onda
FIX = {('mergulho', 0): 16.40, ('subida', 0): 73.50}   # (cena, palavra) -> início real


def norm(s):
    return re.sub(r'\W', '', s.replace('-', '')).lower()


def align(a, b):
    n, m = len(a), len(b)
    D = np.zeros((n + 1, m + 1)); T = np.zeros((n + 1, m + 1), dtype=int)
    D[:, 0] = np.arange(n + 1); D[0, :] = np.arange(m + 1); T[1:, 0] = 1; T[0, 1:] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            o = [D[i - 1, j - 1] + (0 if a[i - 1] == b[j - 1] else 1), D[i - 1, j] + 1, D[i, j - 1] + 1]
            k = int(np.argmin(o)); D[i, j] = o[k]; T[i, j] = k
    pairs = {}; i, j = n, m
    while i > 0 or j > 0:
        k = T[i, j]
        if k == 0: pairs[i - 1] = j - 1; i -= 1; j -= 1
        elif k == 1: i -= 1
        else: j -= 1
    return pairs


def main():
    W = json.load(open(os.path.join(H, 'narracao', 'palavras-whisper.json')))
    spoken = [(name, txt) for name, txt in ROTEIRO if txt]
    toks = [(si, k, w) for si, (_, txt) in enumerate(spoken) for k, w in enumerate(txt.split(' '))]
    pairs = align([norm(w.replace('*', '')) for _, _, w in toks], [norm(w[2]) for w in W])
    used = sorted(pairs.values())
    tt = {}
    for i, j in pairs.items():
        # o fim da palavra vai até o fim das palavras do Whisper sem par que vêm logo depois (ex.: "suportá" + "-la")
        e = W[j][1]; q = j + 1
        while q < len(W) and q not in pairs.values(): e = W[q][1]; q += 1
        tt[i] = [W[j][0], e]
    for i in range(len(toks)):              # palavra do roteiro sem par: entre as vizinhas
        if i in tt: continue
        p = next(k for k in range(i - 1, -1, -1) if k in tt); n = next((k for k in range(i + 1, len(toks)) if k in tt), None)
        a = tt[p][1]; b = tt[n][0] if n is not None else a + 0.25
        tt[i] = [a, max(a + 0.05, min(b, a + 0.25))]
    cues = []
    for si, (name, txt) in enumerate(spoken):
        idx = [i for i, t in enumerate(toks) if t[0] == si]
        times = [list(tt[i]) for i in idx]
        if (name, 0) in FIX:
            times[0][0] = FIX[(name, 0)]; times[0][1] = max(times[0][1], times[0][0] + 0.12)
        times = [[round(a, 3), round(b, 3)] for a, b in times]
        cues.append({'name': name, 't0': times[0][0], 't1': times[-1][1], 'text': txt, 'times': times})
    by = {c['name']: c for c in cues}
    scenes = []
    for name, txt in ROTEIRO:
        if name == 'chamado': t = 0.0
        elif name == 'suspiro': t = SUSPIRO
        elif name == 'risada': t = RISADA
        else: t = by[name]['t0'] - 0.1
        scenes.append([round(t, 3), name])
    # abertura da boca por quadro: energia da voz, suavizada, 0..1 (mesma regra do vídeo do Raio)
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(H, 'narracao', 'voz.mp3'), '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32); dur = len(y) / SR
    n = SR // FPS; fr = len(y) // n; rms = np.sqrt((y[:fr * n].reshape(fr, n) ** 2).mean(1))
    m = np.clip(rms / (np.percentile(rms[rms > 0.01], 90) + 1e-9), 0, 1) ** 0.8
    m = np.convolve(m, [0.25, 0.5, 0.25], 'same'); m[m < 0.08] = 0
    TL = {'fps': FPS, 'dur': round(dur, 3), 'scenes': scenes,
          'cues': [[c['name'], c['t0'], c['t1'], c['text'], c['times']] for c in cues],
          'mouth': [round(float(v), 2) for v in m]}
    json.dump(TL, open(os.path.join(H, 'src', 'timeline.json'), 'w'), ensure_ascii=False)
    print(f'{len(cues)} falas, {len(scenes)} cenas, {len(pairs)} de {len(toks)} palavras pareadas, áudio de {dur:.2f} s')
    for (t, name), nxt in zip(scenes, scenes[1:] + [[dur, 'fim']]):
        c = by.get(name)
        print(f'{t:6.2f}-{nxt[0]:6.2f} {name:15s} {c["text"].replace("*", "")[:70] if c else "(sem fala)"}')


if __name__ == '__main__':
    main()
