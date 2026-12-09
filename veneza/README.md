# Construindo Veneza — animação 3D low-poly (9:16)

Vídeo vertical 1080x1920, 30 fps, preso à narração pronta (`narracao/voz.mp3`, sem cortes nem aceleração).
Um único plano 3D contínuo, em estilo de simulador de construção: o bloco de terreno com o corte das camadas do solo,
o apresentador (cabelo grisalho ondulado, bigode, óculos pretos retangulares, camisa xadrez sobre camiseta branca,
cinto com fivela dourada, jeans e botas) e a obra que vira cidade.

## Cenas (tempos da narração)

| cena | início | o que acontece no 3D |
|---|---|---|
| terreno | 0,00 | lagoa com ilhas; o apresentador marca o lote da casa |
| problema | 5,80 | um bloco de teste afunda na lama; o corte mostra lama, sedimentos e a camada firme |
| estacas | 11,79 | marretadas, depois centenas de estacas de madeira cravadas até a camada firme |
| plataforma | 18,07 | duas camadas cruzadas de tábuas sobre as estacas (a plataforma) |
| construcoes | 28,30 | pedras e tijolos; a água salgada sobe e ameaça as paredes; base de pedra resistente à umidade (tipo pedra da Ístria) protege a alvenaria |
| expansao | 42,52 | a casa fica pronta; novas casas, canais com barcos e pontes ligando as ilhas |
| revelacao | 55,36 | a cidade cresce ao longo de séculos; "Parabéns!"; o nome Veneza só aparece aqui (63,85 s) |

## Estrutura

- `tools/r3d/` — renderizador próprio: shaders GLSL por raymarching rodando no Chromium (WebGL2 por software) via
  Playwright, quadros enviados ao ffmpeg.
  - `scenes/veneza.glsl` — o mundo inteiro (terreno, corte do solo, estacas, plataforma, casa, cidade, canais, barcos, pontes).
  - `homem.glsl` — o apresentador low-poly; `lowpoly.glsl`, `light.glsl`, `lplight.glsl` — formas, luz e acabamento.
  - `scenes/estado.cjs` — linha do tempo do 3D (câmera, progresso de cada etapa) a partir de `src/timeline.json`.
  - `scenes/todo.cjs` — a linha do tempo inteira num plano só (usada no render final).
- `tools/timeline.py` — tempos de cada fala e palavra (`src/timeline.json`), a partir de `narracao/trechos.json`
  (feito por `tools/transcreve.py`, Whisper offline).
- `tools/camtrack.cjs` → `src/cam.json` (câmera quadro a quadro, para prender os rótulos aos objetos).
- `tools/eventos.cjs` → `src/eventos.json` (instantes de cada marretada, estaca, tábua, pedra, tijolo e casa, com as
  mesmas contas do shader; usados pelo contador e pelos efeitos sonoros).
- `src/` — composição Remotion: `Video.jsx` (rótulos, contador, notas, confete, título), `lib.jsx` (legendas palavra a
  palavra em grupos de 3, rótulo amarelo preso ao 3D), `proj.js` (projeção 3D → tela), `rotulos.json` (texto, ponto 3D e
  instante de cada rótulo).
- `tools/sfx.py` — efeitos e música discreta sintetizados (água, marretadas, estacas, tábuas, pedras, tijolos,
  enchente, casas surgindo, barcos, pontes, confete, revelação).
- `tools/mix.py` — narração + efeitos com abaixamento automático sob a voz, -14 LUFS (ganho linear).
- `tools/qc.py` — conferência final (formato, silêncios, narração alinhada, pretos/congelados, "Veneza" só no fim).

## Como gerar

Requisitos: Node 18+, ffmpeg, Python 3 com numpy, Playwright com Chromium, dependências do Remotion (`npm install`).

```bash
npm install
node tools/camtrack.cjs && node tools/eventos.cjs        # câmera e eventos (já vêm prontos em src/)
bash tools/render_todo.sh 720 1280                        # 3D: 2099 quadros em 20 pedaços paralelos -> public/clips/veneza3d.mp4
bash tools/finaliza.sh                                    # amplia, compõe, efeitos, mixagem e conferência -> out/veneza-final.mp4
```

O 3D é renderizado em 720x1280 (o Chromium por software leva de 4 a 10 s por quadro) e ampliado para 1080x1920 com
lanczos. Com uma GPU, `bash tools/render_todo.sh 1080 1920` renderiza direto na resolução final.
Para conferir quadros soltos: `cd tools/r3d && node render.cjs todo stills <pasta> 270 480 12.5 30 61.3`
(tempos globais em segundos) e `node tools/stills.cjs <pasta> 12.5 30` para a composição com rótulos e legendas.
`node tools/checa_rotulos.cjs` confere se cada rótulo fica dentro da tela e fora da faixa das legendas.

## Precisão histórica

- Veneza nasceu sobre ilhas e bancos de sedimentos de uma lagoa.
- Estacas de madeira cravadas na lama até a camada firme; na lama sem oxigênio a madeira submersa quase não apodrece
  (nota na tela). A madeira não vira pedra.
- Sobre as estacas, camadas de madeira (a plataforma); por cima, a base de pedra resistente à umidade (tipo pedra da
  Ístria), que protege a alvenaria de tijolos da água salgada.
- A cidade cresceu ao longo de séculos (nota na tela); as fundações variam de prédio a prédio.

## Duração

A narração tem 67,87 s; o vídeo tem 69,97 s (a voz inteira + 2,1 s de vista final da cidade). Não foi possível chegar a
75–85 s sem desacelerar a voz ou inserir silêncios, o que o pedido proíbe.
