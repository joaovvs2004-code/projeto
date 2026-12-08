"""Tempos PLANEJADOS das falas do vídeo do raio (antes da narração real chegar).
Cada fala dura (caracteres / RITMO) e começa GAP segundos depois do fim da anterior: sem silêncios.
Quando a narração da ElevenLabs chegar, tools/narracao_sync.py troca estes tempos pelos tempos reais da voz
e o vídeo inteiro (cenas, animações, boca e legendas) se reajusta sozinho, porque tudo é marcado pelas falas.
Saída: src/timeline.json. Uso: python3 tools/plano.py"""
import json, os
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RITMO = 17.5      # caracteres por segundo, já contando as pausas naturais de vírgula e ponto
GAP = 0.12        # intervalo entre uma fala e a próxima
INICIO = 0.35     # a voz entra logo depois do primeiro raio
FIM = 1.6         # tela final depois da última palavra

# *palavra* = destaque amarelo na legenda
FALAS = [
    'Um raio pode ser *cinco* *vezes* mais quente que a superfície do *Sol.*',
    'Então... o que acontece se ele *atingir* *você?*',
    'Em menos de um *piscar* *de* *olhos,* uma descarga de *milhões* *de* *volts* procura o caminho mais fácil até o chão... e esse caminho pode ser o *seu* *corpo.*',
    'O maior perigo está no *coração:* a corrente pode bagunçar os *sinais* *elétricos* que controlam os batimentos e causar uma *parada* *cardíaca.*',
    'Ela também pode atingir o *sistema* *nervoso* e até interromper a *respiração.*',
    'Na pele, podem surgir *queimaduras* e marcas em forma de *galhos,* as figuras de *Lichtenberg.*',
    'E a *onda* *de* *choque* pode até romper os *tímpanos.*',
    'Mas aqui vai a surpresa: cerca de *nove* *em* *cada* *dez* pessoas atingidas *sobrevivem.*',
    'Muitas vezes, boa parte da corrente passa *por* *fora* do corpo, pela *superfície* *da* *pele.*',
    'Mesmo assim, muitos sobreviventes ficam com *sequelas,* como *dor* *crônica* e problemas de *memória.*',
    'E se alguém for atingido? *Pode* *tocar!* O corpo *não* fica eletrificado.',
    '*Chame* *ajuda* e, se a pessoa não respirar, comece a *massagem* *cardíaca.*',
    'E lembre: se você consegue ouvir o *trovão,* já está *perto* *o* *suficiente* para ser atingido.',
    'Você sabia disso? *Comente* *aí* qual deve ser o *próximo* *tema!*',
]
# cena -> fala em que ela começa
CENAS = [(0, 'hook'), (2, 'descarga'), (3, 'coracao'), (4, 'nervos'), (5, 'pele'), (6, 'ouvido'),
         (7, 'surpresa'), (8, 'superficie'), (10, 'socorro'), (12, 'trovao'), (13, 'final')]

t = INICIO; cues = []
for f in FALAS:
    d = len(f.replace('*', '')) / RITMO
    cues.append([round(t, 3), round(t + d, 3), f]); t += d + GAP
TL = {'fps': 30, 'end': FIM, 'dur': round(cues[-1][1] + FIM, 3), 'scenes': CENAS, 'cues': cues}
json.dump(TL, open(os.path.join(H, 'src', 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print(f'{len(cues)} falas, narração de {cues[0][0]:.2f} a {cues[-1][1]:.2f} s, vídeo de {TL["dur"]:.2f} s')
