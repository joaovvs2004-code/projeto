# HS Cortes: filme de divulgação

`hs-cortes.mp4`: 1080x1920, 30 qps, 20,3 s, com som. Pronto para Reels, Stories e WhatsApp.

Tudo é gerado por código. `render.sh` refaz o filme do zero (horas em 4 núcleos) e retoma de onde parou.

| Trecho | Cena | Arquivos |
|---|---|---|
| 0 a 4 s | A máquina raspa e deixa HS em cabelo | `cena1.py`, `c1.py` |
| 4 a 6,5 s | A tesoura corta a cortina de fios com CORTE | `cena2.py`, `c2.py` |
| 6,5 a 9,3 s | A navalha tira a espuma e deixa BARBA | `cena3.py`, `c3.py` |
| 9,3 a 12 s | Do degradê ao pezinho, um objeto por batida | `cena4.py`, `c4.py` |
| 12 a 16 s | A capa sai e a cadeira gira: SENTA AÍ | `pano.py`, `cena5.py`, `c5.py` |
| 16 a 20 s | HS Cortes, agende no direct @hs.cortes | `monta.py`, `tipo.py` |

Textos e cores ficam em `monta.py`; a trilha, em `som.py` e `mix.py`.

Créditos: fontes Anybody e Archivo (SIL Open Font License, ver `OFL.txt`). Dois efeitos (whoosh e impacto) do Pixabay, licença Pixabay Content License. O resto do som é sintetizado aqui.
