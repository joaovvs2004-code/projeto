"""Linha do tempo do vídeo "A história do Palmeiras", presa à narração pronta (narracao/voz.mp3, sem cortes nem aceleração).
Cada trecho vai de uma respiração a outra (início e fim medidos por tools/transcreve.py, texto conferido com o Whisper).
Dentro do trecho, cada palavra recebe tempo proporcional às sílabas faladas. *palavra* = destaque amarelo na legenda.
Saída: src/timeline.json. Uso: python3 tools/timeline.py"""
import json, os, re, subprocess
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30; TAIL = 0.8

TRECHOS = [
    (0.09, 3.28, 'O *Palmeiras* está a dois jogos de conquistar o *mundo!*'),
    (3.81, 6.65, 'Mas você conhece a *história* do clube que chegou até aqui?'),
    (7.33, 8.62, 'Há mais de um *século,*'),
    (8.76, 10.33, 'em *1914,*'),
    (10.63, 12.34, 'nascia o *Palestra* *Italia.*'),
    (12.95, 14.69, 'Em meio a *desafios* históricos,'),
    (14.93, 16.59, 'o clube precisou mudar de *nome*'),
    (16.93, 18.81, 'e, em *1942,*'),
    (19.09, 22.47, 'nasceu oficialmente a Sociedade Esportiva *Palmeiras.*'),
    (23.07, 23.71, 'Desde então,'),
    (24.00, 26.40, 'construiu uma trajetória *gigantesca!*'),
    (26.84, 28.86, 'São *12* Campeonatos *Brasileiros,*'),
    (29.09, 30.75, '*cinco* Copas do *Brasil* e'),
    (30.96, 32.25, '*quatro* *Libertadores!*'),
    (32.70, 35.34, 'E *2026* já entrou para a *história!*'),
    (35.80, 38.06, 'O *Verdão* conquistou o Campeonato *Paulista,*'),
    (38.35, 40.20, 'voltou a levantar a *Libertadores*'),
    (40.45, 41.37, 'e também ergueu a'),
    (41.53, 42.97, 'taça da *Copa* do *Brasil!*'),
    (43.48, 46.97, '*Três* grandes *conquistas* em uma temporada *inesquecível!*'),
    (47.51, 49.50, 'Mas a *ambição* não terminou por aí!'),
    (50.01, 51.08, 'Nesta quarta-feira,'),
    (51.29, 53.59, 'o Palmeiras venceu o *Toluca* por *2* a *1,*'),
    (53.90, 56.26, 'com gols de *Flaco* *López* e *Ramón* *Sosa,*'),
    (56.57, 58.76, 'e avançou na Copa *Intercontinental!*'),
    (59.31, 59.76, 'Agora,'),
    (60.00, 62.13, 'terá o *Mamelodi* *Sundowns* pela frente.'),
    (62.69, 63.25, 'Se vencer,'),
    (63.53, 64.19, 'enfrentará o'),
    (64.33, 66.20, '*PSG* na grande *decisão!*'),
    (66.74, 69.37, 'Será que desta vez o *mundo* vai ficar *verde?*'),
    (70.00, 71.07, '*Comente* sua aposta,'),
    (71.36, 71.73, '*curta*'),
    (71.88, 72.72, 'e *siga* o canal!'),
]
# sílabas faladas dos números e siglas
FALA = {'1914': 9, '1942': 11, '2026': 7, '12': 2, '2': 1, '1': 1, 'psg': 4}

def norm(w): return re.sub(r'[^a-zà-ú0-9]', '', w.lower())
def silabas(w):
    n = norm(w)
    if n in FALA: return FALA[n]
    return max(1, len(re.findall(r'[aeiouáéíóúâêôãõà]+', n)))

words, segs = [], []
for a, b, txt in TRECHOS:
    ws = txt.split(' '); k = [silabas(w) + 0.6 for w in ws]; tot = sum(k); acc = 0
    i0 = len(words)
    for w, kk in zip(ws, k):
        t0 = a + (b - a) * acc / tot; acc += kk; t1 = a + (b - a) * acc / tot
        words.append({'w': w.replace('*', ''), 'hot': '*' in w, 't': round(t0, 3), 'e': round(t1, 3)})
    segs.append([i0, len(words), a, b])

def W(word, n=0, after=0.0):
    x = norm(word)
    for exact in (True, False):
        seen = 0
        for o in words:
            if o['t'] < after: continue
            y = norm(o['w'])
            if (y == x if exact else y.startswith(x)):
                if seen == n: return o['t']
                seen += 1
    raise SystemExit(f'palavra não encontrada: {word}')

voz = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(H, 'narracao', 'voz.mp3')], capture_output=True, text=True).stdout)
dur = round(voz + TAIL, 3)
S = {
    'abertura': 0.0, 'rewind': W('mas') - 0.15, 'origem': W('há') - 0.2, 'nome': W('em', after=12.9) - 0.2, 's1942': W('e', after=16.9) - 0.15,
    'grandeza': W('desde') - 0.2, 'tacas': W('são', after=26) - 0.2, 'ano2026': W('e', after=32.6) - 0.15, 'paulista': W('o', after=35.7) - 0.15,
    'liberta': W('voltou') - 0.15, 'copabr': W('e', after=40.4) - 0.15, 'tres': W('três') - 0.2, 'ambicao': W('mas', after=47) - 0.2,
    'toluca': W('nesta') - 0.2, 'avancou': W('e', after=56.5) - 0.15, 'proximo': W('agora') - 0.2, 'psg': W('se', after=62.5) - 0.15,
    'final': W('será') - 0.2, 'fim': dur,
}
S = {k: round(v, 3) for k, v in S.items()}
json.dump({'fps': FPS, 'dur': dur, 'voz': round(voz, 3), 'words': words, 'segs': segs, 'S': S}, open(os.path.join(H, 'src', 'timeline.json'), 'w'), ensure_ascii=False)
ks = list(S)
for a, b in zip(ks, ks[1:]): print(f'{S[a]:6.2f}-{S[b]:6.2f} {a}')
print('duração', dur, 'voz', round(voz, 2))
