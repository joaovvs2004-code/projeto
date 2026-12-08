# Sr. SabeTudo: O que acontece se um raio atingir você? (narração)

Cole o texto abaixo inteiro na ElevenLabs, com a voz de sempre do Sr. SabeTudo, e gere **um único áudio**.

- Use a leitura simples (texto para fala). Não use "composition" nem efeitos ou música: os efeitos já estão no vídeo.
- Não se preocupe com pausas: eu corto os silêncios entre as falas e encurto as pausas longas, sem acelerar a voz.
- Não precisa narrar o título.

## Texto para colar

Um raio pode ser cinco vezes mais quente que a superfície do Sol. Então... o que acontece se ele atingir você?
Em menos de um piscar de olhos, uma descarga de milhões de volts procura o caminho mais fácil até o chão... e esse caminho pode ser o seu corpo.
O maior perigo está no coração: a corrente pode bagunçar os sinais elétricos que controlam os batimentos e causar uma parada cardíaca.
Ela também pode atingir o sistema nervoso e até interromper a respiração.
Na pele, podem surgir queimaduras e marcas em forma de galhos, as figuras de Lichtenberg.
E a onda de choque pode até romper os tímpanos.
Mas aqui vai a surpresa: cerca de nove em cada dez pessoas atingidas sobrevivem.
Muitas vezes, boa parte da corrente passa por fora do corpo, pela superfície da pele.
Mesmo assim, muitos sobreviventes ficam com sequelas, como dor crônica e problemas de memória.
E se alguém for atingido? Pode tocar! O corpo não fica eletrificado.
Chame ajuda e, se a pessoa não respirar, comece a massagem cardíaca.
E lembre: se você consegue ouvir o trovão, já está perto o suficiente para ser atingido.
Você sabia disso? Comente aí qual deve ser o próximo tema!

## Depois

Mande o áudio aqui. Eu coloco em `narracao/voz.mp3` e rodo:

```
python3 tools/narracao_sync.py   # falas coladas, sem silêncio; legenda e boca no tempo real da voz
python3 tools/sfx_synth.py       # efeitos nos novos tempos
npx remotion render src/index.js Raio out/muted.mp4 --browser-executable=/opt/pw-browsers/chromium_headless_shell
python3 tools/mix.py             # out/final.mp4
```
