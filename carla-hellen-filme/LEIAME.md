# Carla Hellen Studio: filme de divulgação

1080x1920, 30 qps, 17,4 s, com som. Para Reels, Stories e WhatsApp.

7,8 s de 3D feito por código, 6 s com as fotos reais do estúdio e 3,6 s de assinatura.

| Trecho | O que acontece |
|---|---|
| 0 a 3 s | 05:59 vira 06:00. O sol nasce atrás dos cílios, a câmera sobe e o horizonte vira um olho |
| 3 a 4 s | O olho 3D abre: Acorde pronta. |
| 4 a 5 s | Clique de câmera: o olho 3D vira um olho real, na mesma posição e com o mesmo anel de luz |
| 5 a 8 s | Pinça dourada, onda de cílios e "Pioneira em Fox Eyes" escrito no adesivo |
| 8 a 9 s | Foto real da aplicação: Feito à mão. |
| 9 a 14 s | O anel de luz vira aro de ouro e a câmera mergulha de foto em foto |
| 14 a 17 s | Logo, cidade e chamada para o direct |

Nas fotos mudaram recorte, giro, espelhamento, tamanho e cor, e saíram as marcas do Instagram (remendo só em pele e fundo). Olhos e cílios são os originais.

As fotos e o MP4 ficam fora daqui porque este repositório é público e as fotos são de clientes.
Para refazer, coloque em `fotos/` as imagens limpas `ambar`, `escuro`, `dupla`, `verde` e `pad` (.png) e rode `render.sh`.
O alinhamento foi medido nas capturas de 720 px. Se trocar por originais, reduza para o mesmo tamanho ou ajuste `FO` em `zoom.py` e as âncoras em `monta.py`.

- Olho, cílios e luz: `olho.cpp`, `forma.py`, `cena.py`, `tex.py`; planos 3D: `plano1.py`, `plano2.py`, `pinca.py`
- Fotos nos aros e logo redesenhada: `zoom.py`
- Tempos, textos, cor e cortes: `monta.py`, `letra.py`
- Trilha: `trilha.py`, `som.py` (toda sintetizada)
- Conferências: `contraste.py` (leitura dos textos) e `luz.py` (piscadas e degraus de luz), sobre os quadros de `q/`

Créditos: fonte Jost (SIL Open Font License, ver `fontes/OFL.txt`); ampliação das fotos com `@upscalerjs/esrgan-medium` (MIT).
