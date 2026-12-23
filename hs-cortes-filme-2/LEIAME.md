# HS Cortes: segundo filme de divulgação

`hs-cortes-2.mp4`: 1080x1920, 30 qps, 16 s, com som. Pronto para Reels, Stories e WhatsApp.

Um plano só, sem cortes. Tudo é azul; só o cabelo é preto.

| Trecho | O que acontece |
|---|---|
| 0 a 5 s | DIA 1, degradê em dia. O contador corre e o cabelo e a barba crescem até o DIA 90 |
| 5 a 6 s | Ele para, sopra a franja e a máquina liga |
| 6 a 10 s | A cabeça gira como num torno, a máquina sobe e o contador volta |
| 10 a 12 s | DIA 1 de novo: VOLTE PRO DIA 1 |
| 12 a 16 s | HS CORTES, agende no direct @hs.cortes |

Tudo é gerado por código. `render.sh` refaz o filme do zero e retoma de onde parou. Ele usa peças da pasta `hs-cortes-filme/`.

- Tempos e movimento: `cena2.py`
- Letreiro e chamada: `texto2.py`
- Cabeça: `cabeca.py` (esculpida aqui, não é de banco de modelos); cabelo: `cabelo.py`
- Trilha: `trilha.py` (toda sintetizada)

Crédito: fonte Anybody (SIL Open Font License, ver `OFL.txt`).
