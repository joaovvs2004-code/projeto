"""Linha do tempo do vídeo de Cristiano Ronaldo, presa à narração pronta (narracao/voz.mp3, sem cortes nem aceleração).
Cada trecho vai de uma respiração a outra (início e fim medidos por tools/transcreve.py, texto conferido com o Whisper).
Dentro do trecho, cada palavra recebe tempo proporcional às sílabas faladas. *palavra* = destaque amarelo na legenda.
Saída: src/timeline.json. Uso: python3 tools/timeline.py"""
import json, os, re, subprocess
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30; TAIL = 1.2

TRECHOS = [
    (0.07, 3.41, 'Você conhece a verdadeira *história* de Cristiano *Ronaldo?*'),
    (3.72, 5.50, 'O *lendário* *CR7.*'),
    (5.91, 7.34, 'Antes de conquistar o *mundo,*'),
    (7.59, 7.94, 'ele era'),
    (8.05, 9.30, 'apenas um *garoto* de uma'),
    (9.30, 10.81, '*pequena* *ilha* portuguesa.'),
    (11.14, 12.65, 'E essa é a história de'),
    (12.82, 15.21, 'como ele se tornou uma *lenda* do futebol.'),
    (15.90, 19.39, 'Cristiano Ronaldo nasceu em *1985,*'),
    (19.60, 20.71, 'na Ilha da *Madeira,*'),
    (20.86, 21.49, 'em *Portugal.*'),
    (21.89, 24.90, 'Desde pequeno, a *bola* era sua maior *paixão.*'),
    (25.24, 27.02, 'Mas, para realizar seu *sonho,*'),
    (27.33, 29.40, 'precisou tomar uma *decisão* difícil.'),
    (29.80, 30.74, 'Aos *12* anos,'),
    (31.00, 32.12, 'deixou sua *família*'),
    (32.32, 33.55, 'e partiu para *Lisboa,*'),
    (33.83, 37.50, 'onde começou sua trajetória nas categorias de base do *Sporting.*'),
    (37.88, 38.81, 'Em *2003,*'),
    (39.02, 41.03, 'chamou a atenção de *Alex* *Ferguson*'),
    (41.28, 43.63, 'e foi contratado pelo *Manchester* *United.*'),
    (44.05, 44.38, 'Ali,'),
    (44.68, 48.23, 'começou a mostrar ao *mundo* o jogador que estava se tornando.'),
    (48.60, 49.97, 'Mas foi no *Real* *Madrid*'),
    (50.21, 52.42, 'que CR7 alcançou números'),
    (52.56, 53.44, '*impressionantes.*'),
    (53.78, 55.90, '*451* *gols* em'),
    (55.95, 59.02, '*438* *partidas* oficiais'),
    (59.33, 61.43, 'e *4* títulos da *Champions* *League.*'),
    (61.92, 62.44, 'Depois,'),
    (62.66, 63.75, 'vieram a *Juventus,*'),
    (64.03, 65.70, 'o retorno ao *Manchester* *United*'),
    (66.00, 68.15, 'e uma nova aventura no *Al-Nassr.*'),
    (68.56, 69.42, 'E com *Portugal*'),
    (69.68, 72.23, 'conquistou a *Eurocopa* de *2016,*'),
    (72.44, 74.65, 'entrando para a *história* de seu país.'),
    (74.99, 76.33, 'De um *garoto* da *Madeira*'),
    (76.55, 78.09, 'a uma *lenda* *mundial.*'),
    (78.53, 79.29, 'Agora, me conta:'),
    (79.68, 82.87, 'você considera Cristiano Ronaldo o *maior* jogador de'),
    (83.04, 83.87, 'todos os *tempos?*'),
    (84.23, 85.18, '*Comente* aqui embaixo'),
    (85.34, 86.21, 'quem merece ser o'),
    (86.37, 88.23, '*próximo* personagem da nossa história.'),
    (88.58, 90.17, 'E *siga* o *canal* para conhecer'),
    (90.30, 91.86, 'outras *lendas* do futebol.'),
]
# sílabas faladas dos números e siglas
FALA = {'451': 10, '438': 9, '12': 2, '2003': 4, '1985': 10, 'cr7': 4, '4': 2, '2016': 6}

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
    'abertura': 0.0, 'antes': W('antes') - 0.15, 'funchal1': W('apenas') - 0.25, 'historia': W('essa') - 0.3,
    'madeira': W('cristiano', 1) - 0.35, 'mapa': W('na', after=19) - 0.15, 'paixao': W('desde') - 0.25, 'decisao': W('mas') - 0.2,
    'rota': W('aos') - 0.25, 'sporting': W('onde') - 0.2, 'manutd': W('em', after=37) - 0.25, 'mundo': W('ali') - 0.2,
    'real': W('mas', after=48) - 0.25, 'bolas': W('que', after=50) - 0.12, 'stats': W('451') - 0.2, 'depois': W('depois') - 0.15,
    'juve': W('vieram') - 0.12, 'mu2': W('o', after=64) - 0.12, 'nassr': W('e', after=65.9) - 0.12, 'portugal': W('e', after=68.4) - 0.15,
    'garoto': W('de', after=74.9) - 0.18, 'final': W('agora') - 0.25, 'fim': dur,
}
S = {k: round(v, 3) for k, v in S.items()}
json.dump({'fps': FPS, 'dur': dur, 'voz': round(voz, 3), 'words': words, 'segs': segs, 'S': S}, open(os.path.join(H, 'src', 'timeline.json'), 'w'), ensure_ascii=False)
ks = list(S)
for a, b in zip(ks, ks[1:]): print(f'{S[a]:6.2f}-{S[b]:6.2f} {a}')
print('duração', dur, 'voz', round(voz, 2))
