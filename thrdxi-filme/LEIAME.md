# THRDXI: filme de divulgação

`thrdxi.mp4`: 1080x1920, 30 qps, 14,4 s, com som. Pronto para Reels, Stories e WhatsApp.

| Trecho | O que acontece |
|---|---|
| 0 a 1 s | Alguém digita "Você manda" e o cursor cai: era o primeiro dominó |
| 1 a 5 s | Uma tarefa por batida: E-mail, Planilha, Roteiro, Legenda, Post, Vídeo, Site, App |
| 5 a 8 s | A fila abre em 4 mil dominós, que escrevem "A IA faz." |
| 8 a 14 s | O cartaz: "Use IA para trabalhar melhor.", THRDXI, @thrdxi |

Tudo é gerado por código. `render.sh` refaz o filme do zero e retoma de onde parou. Ele usa peças da pasta `hs-cortes-filme/`.

- Tempos, queda dos dominós e câmera: `onda.py`
- Textos das peças e do cartaz: `arte.py`
- Cena 3D: `cena.py` (Blender); cor e acabamento: `cor.py` e `monta.py`
- Rastro nos dominós deitados, para a grade não tremer com a câmera rápida: `grade.py`
- Trilha: `trilha.py` (toda sintetizada)

Créditos: fontes Bricolage Grotesque e Instrument Serif (SIL Open Font License, ver `fontes/`).
