# THRDXI: filme de divulgação 2

`thrdxi-2-narrado.mp4` (com narração) e `thrdxi-2.mp4` (só trilha): 1080x1920, 30 qps, 19,6 s, com som. Prontos para Reels, Stories e WhatsApp. A imagem é a mesma nos dois.

A ideia: você escreve, aperta Enter e a frase vira a coisa.

| Trecho | O que acontece |
|---|---|
| 0 a 1,6 s | O cursor digita "uma máquina" num mar de letras |
| 1,6 a 6,6 s | As letras voam e montam a engrenagem do site da THRDXI. Ela vira metal, gira, e a câmera atravessa por dentro |
| 6,6 a 10 s | "um filme": as letras entram em formação e viram um quadro do primeiro filme ("A IA faz.") |
| 10 a 14 s | O quadro estava na tela de um celular. "um site": o site real abre e rola |
| 14 a 15,6 s | O celular vira o cursor, que escreve "a sua ideia" |
| 15,6 a 19,6 s | THRDXI, a engrenagem nasce no horizonte, "Aprenda a criar com IA.", @thrdxi |

Só entra material da THRDXI: a engrenagem do site (mesma geometria de `thrdxi-site/src/three/modelos.ts`), o primeiro filme (`thrdxi-filme/thrdxi.mp4`) e o site real, filmado quadro a quadro.

`render.sh` refaz o filme do zero e retoma de onde parou.

- Cenas, tempos e câmera: `cena1.py` (máquina), `cena2.py` (filme), `cena3.py` (celular, site e marca)
- A engrenagem, de metal e de letras: `maquina.py`
- Renderizador: `letras.cpp` e `lib.py`; composição, tela do celular e assinatura: `filme.py`
- Trilha: `trilha.py`, `som.py` (toda sintetizada, 120 BPM)
- Prova rápida de um trecho: `python fila.py 0 1 prova 270 4 200 300` (pasta, largura, amostras, do quadro ao quadro)

## Narração

"Uma máquina. Você escreve, e ela funciona. Um filme. Quem faz é a IA. Um site. No ar. Agora, a sua ideia. Aprenda a criar com IA."

- Mistura: `narra.py`; tempo de cada frase: `falas.py`. A trilha abaixa só enquanto a voz fala, e as batidas do Enter continuam inteiras.
- Voz: `voz.wav`, sintética. A fala vem do Piper (vozes brasileiras cadu e faber) e o timbre grave vem de `timbre.wav`, voz criada com o Qwen3-TTS a partir de uma descrição escrita, sem imitar ninguém. `troca_timbre.py` junta os dois.
- Para trocar uma frase: gere com o Piper, passe em `troca_timbre.py`, cole no fim de `voz.wav` e aponte o trecho em `falas.py`.

Créditos: Piper (vozes CC0), Qwen3-TTS (Apache 2.0), Chatterbox (MIT); fonte Bricolage Grotesque (SIL Open Font License, ver `fontes/`).
