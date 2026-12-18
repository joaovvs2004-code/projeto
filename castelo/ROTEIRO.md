# Construindo um Castelo Medieval — roteiro de animação 3D (9:16)

Narração: `narracao/voz.mp3` (ElevenLabs, **75,08 s**). O vídeo tem a mesma duração da voz: nada de introdução, encerramento extra, silêncio ou voz acelerada. A maior pausa da narração é de 0,58 s.

São **18 cenas** encadeadas num único lugar e num único dia: o castelo cresce peça por peça, sempre na mesma posição, com o mesmo apresentador. Cada erro tem uma cena própria, e a solução vem logo em seguida.

Arquivos deste pacote:

- `ROTEIRO.md`: este documento (direção, continuidade e as 18 cenas).
- `PROMPTS_PRONTOS.txt`: os 18 prompts completos, já com os blocos fixos colados, prontos para copiar no gerador de vídeo.
- `cenas.csv`: tempos de corte em segundos e em quadros (30 fps), para a montagem.
- `planta_castelo.png`: planta fixa do terreno e do castelo (uso interno de continuidade).
- `ref/`: as 11 referências de estilo, a imagem original do personagem e a referência oficial dele com a roupa de soldado (`apresentador_soldado.png`).

Os prompts estão em inglês, que é a língua em que os geradores de vídeo respondem melhor. Todo o resto está em português.

---

## 1. O que cada referência define

| Ref. | O que aproveitar | O que não copiar |
|---|---|---|
| ref01 (castelo violeta, estandartes vermelhos) | Vista aérea 3/4 de jogo de estratégia, pinheiros escuros sobre grama clara com flores, estandartes compridos nas torres | A pedra violeta (o castelo daqui é cinza-claro) |
| ref02 (castelo de telhado azul com fosso) | Fosso com margens de pedra, ponte levadiça, torres com coberturas cônicas, leitura de maquete | O fundo escuro de vitrine e o telhado azul |
| ref03 (muralha com portaria e galeria de madeira) | Portaria com galeria de madeira sobre o portão, torres quadradas na muralha, torre redonda de canto | O chão bege vazio e o acabamento realista |
| ref04 (muralha branca, vila, torres de cerco) | Luz quente de sol, muralha com torres e portão, vida dentro dos muros, escala da vila | As torres de cerco (o vídeo não tem combate) |
| ref05 (muralha acompanhando o penhasco) | Muralha que respeita o relevo, leitura de cima para baixo | O realismo de jogo de estratégia antigo |
| ref06 (castelo na colina com paliçada) | Castelo no alto de um morro, água ao fundo, paleta simples | A paliçada de madeira como muralha principal |
| ref07 (castelo de telhados laranja sobre água turquesa) | **Paleta principal:** pedra cinza, telhados cônicos laranja-terracota, água turquesa, montanhas facetadas cinza-lilás, pinheiros | As montanhas encostadas no castelo (aqui ficam ao fundo) |
| ref08 (torre de menagem com pisos de madeira) | Volume e espessura da fortaleza central, mistura de pedra e madeira | A floresta realista |
| ref09 (torres redondas na ilha com pontes) | Torres redondas de canto, fosso largo envolvendo tudo, ponte de acesso única | O castelo de planta irregular |
| ref10 (muralha em obra com andaimes e trabalhadores) | **Como mostrar a obra:** andaimes de madeira, trabalhadores carregando blocos, caixotes de pedra, luz dourada | Os estandartes roxos (os daqui são carmim) |
| ref11 (portão com grade sobre a ponte de pedra) | Câmera baixa na altura do chão, grade de ferro (rastrilho) no portão, água e grama em primeiro plano | A pedra escura |
| personagem | O apresentador: rosto, cabelo, bigode, óculos, sobrancelhas e proporções | O cenário da imagem (andaime à beira-mar) e as roupas modernas, trocadas pela roupa de soldado medieval da seção 3 |

**Resumo do estilo:** 3D low-poly estilizado, com cara de jogo de construção e estratégia visto como maquete. Pedra cinza-clara em blocos chanfrados, telhados cônicos laranja-terracota, madeira quente, estandartes carmim com uma flor-de-lis dourada, grama verde saturada, pinheiros escuros, água turquesa e montanhas facetadas ao fundo. A luz é solar e suave.

---

## 2. Blocos fixos (vão no fim de todos os prompts)

Em cada prompt de cena aparecem as etiquetas `[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]`. Elas são substituídas pelos blocos abaixo, sempre com as mesmas palavras. Em `PROMPTS_PRONTOS.txt` isso já está feito. Repetir o mesmo texto em todas as cenas é o que segura a continuidade no gerador.

```lock ESTILO
Style: stylized low-poly 3D animation that looks like a high-end medieval city-builder / strategy video game, with a handcrafted diorama feel. Chunky beveled geometry; stone blocks with visible courses and subtle color variation in warm light gray and beige; terracotta-orange conical roofs on towers; warm brown timber, scaffolding and planks; crimson banners with a simple gold fleur-de-lis emblem; saturated green grass with tiny wildflower patches; dark-green faceted pine trees; clear turquoise water with soft stylized reflections; faceted gray-lavender low-poly mountains on the horizon. Soft global illumination, warm sunlight, clean soft shadows, gentle ambient occlusion, light atmospheric haze in the distance, subtle tilt-shift depth of field on aerial shots. Vertical 9:16 frame, smooth cinematic camera, 30 fps, rich detail, consistent scale. No photorealism, no live action, no text, no letters, no UI, no watermark. If the model generates audio: only ambient and construction sounds, no music, no speech.
```

```lock APRESENTADOR
The presenter: exactly the character of the official soldier reference image, the same in every shot. Blocky low-poly / voxel game style with a slightly oversized head; voluminous wavy gray hair, always uncovered; big bushy gray mustache; black rectangular glasses; thick dark eyebrows; warm friendly smile. Outfit of a late-13th-century foot soldier: thigh-length dark charcoal gambeson with square quilting and short sleeves, with a small slit at the front hem; a mail shirt underneath, visible on the upper arms down to the elbows and as a mail hem below the gambeson; a white linen shirt collar at the neck; a brown leather belt with a square gold buckle; a sword in a brown leather scabbard with a gold pommel and crossguard at his left hip; a round riveted steel kettle helmet hanging from the belt at his right hip, never worn, so his hair is always visible; dark navy blue trousers; tall brown leather boots with folded cuffs just below the knee. No emblem on his chest. Same face, proportions and outfit from every angle (front, profile, back). He never talks: mouth closed or smiling, no lip-sync. He never draws the sword.
```

```lock MUNDO
Location, identical in every shot: a gently raised grassy mound in a green valley; a turquoise river curving along the west side; dense pine forest to the east and south-east; faceted gray-lavender mountains to the north; a dirt road arriving from the south straight to the castle's main entrance; a small gray rocky knoll south-west of the castle, used as the presenter's lookout. The castle is square and keeps exactly the same layout in every shot, with its main entrance in the middle of the south wall, facing the road.
```

```lock PERSONAGENS
Other characters: castle workers in tan and brown tunics; castle guards in crimson tabards with gold trim and round steel kettle helmets, spears held upright (they never attack). Invaders: a band of low-poly soldiers in dark purple tunics, black hoods and brown leather, with plain dark-purple pennants and sheathed swords; they carry ladders, planks, wooden shields and, later, a small covered battering ram. Nobody fights and nobody gets hurt: the invaders only try, fail and retreat.
```

```lock NEGATIVO
Negative prompt: photorealistic, live action, realistic human skin, different presenter, changed face, changed hairstyle, missing glasses, beard, helmet covering the presenter's hair, closed helmet, visor, full plate armor, modern clothes on the presenter, T-shirt, jeans, drawn sword, talking mouth, text, letters, subtitles, numbers, logo, watermark, UI, HUD, blood, gore, fighting, battle, weapons drawn, arrows flying, fire on buildings, explosions, smoke clouds of war, deformed or melting buildings, flickering geometry, objects popping in or out without construction, castle layout changing, extra towers, missing towers, modern objects, cars, power lines, fisheye distortion, split screen, music.
```

---

## 3. Personagem: regras de continuidade

- **Referência oficial: `ref/apresentador_soldado.png`** (a imagem que você enviou). Use essa imagem como referência de personagem em **todas** as cenas em que ele aparece. A imagem original, `ref/personagem.png`, fica só como registro: se o gerador a receber, tende a voltar para a camisa xadrez e o jeans.
- Da original continuam iguais o rosto, o cabelo grisalho ondulado e volumoso, o bigode grande, os óculos pretos retangulares, as sobrancelhas grossas e as proporções.
- **Roupa: soldado de infantaria do fim do século XIII**, a época dos castelos concêntricos como este. É exatamente a da imagem oficial:

| Peça | Como é na imagem oficial |
|---|---|
| Gibão | Acolchoado em quadrados, cinza-chumbo, até a coxa, de mangas curtas e com uma pequena abertura na frente da barra. Sem emblema no peito |
| Cota de malha | Por baixo do gibão, aparecendo nos braços até os cotovelos e como barra abaixo do gibão |
| Gola | Gola de linho branco em pé, no pescoço |
| Cinto | Couro marrom com fivela dourada quadrada (o mesmo da roupa original) |
| Espada | Na bainha de couro marrom, com pomo e guarda dourados, do lado esquerdo do corpo. Nunca é desembainhada |
| Capacete | Chapéu de ferro redondo com rebites, pendurado no cinto do lado direito. Nunca vai na cabeça, para o cabelo ficar sempre à mostra |
| Calça | Azul-marinho |
| Botas | Couro marrom, altas até abaixo do joelho, com o cano dobrado |

- Ele se distingue dos guardas, que usam túnica carmim e o capacete na cabeça.
- Ele não fala: a voz é só narração. Ele reage com gestos e expressões que acompanham o que a narração diz.
- Para não ficar parado no mesmo canto, ele percorre o castelo à medida que a obra avança:

| Cenas | Onde ele está | O que faz |
|---|---|---|
| 1 | Mirante (morro rochoso a sudoeste) | Estende a mão para a muralha que sobe (o gesto da imagem de referência) |
| 2 | Pequeno, no mirante, ao fundo | Leva a mão à testa |
| 3 | Mirante | Estala os dedos na palavra "Então" e aponta os cantos |
| 4–5 | Topo da torre sudeste, ao lado de um guarda | Debruça-se, franze a testa; depois aponta para o chão em volta |
| 6 | Caminho de ronda da muralha leste | Braços cruzados, acena com a cabeça, satisfeito |
| 7 | Caminho de ronda sobre a entrada sul | Coça a cabeça, olhando a ponte de tábuas |
| 8 | Sarilho (roda das correntes) sobre o portão | Gira a roda e a ponte levadiça sobe |
| 9 | Corredor do portão, atrás da porta | Dá um pulo para trás quando a porta treme |
| 10 | Sobre a ponte levadiça, de frente para a portaria | Abre os dois braços apresentando a portaria |
| 11 | Caminho de ronda ao lado da portaria | Varre o braço em direção ao pátio |
| 12 | Pátio interno | Olha para cima segurando os óculos enquanto a fortaleza sobe |
| 13–16 | Topo da fortaleza central | Esfrega as mãos, dá o sinal, acompanha o teste e sorri |
| 17–18 | Mirante, ao entardecer | Braços abertos para o castelo; depois aponta para a câmera e faz joinha |

---

## 4. Terreno e planta: o que nunca muda

![Planta fixa](planta_castelo.png)

- **Norte:** montanhas facetadas cinza-lilás, sempre ao fundo dos planos voltados para o norte.
- **Oeste:** o rio turquesa. A comporta e o canal a noroeste alimentam o fosso, e um canal de saída a sudoeste devolve a água ao rio.
- **Leste e sudeste:** floresta de pinheiros. O acampamento dos invasores (tendas roxas) fica na borda sudeste.
- **Sul:** a estrada de terra que chega em linha reta à entrada principal, no meio da muralha sul.
- **Sudoeste:** o mirante do apresentador, um pequeno morro de pedra cinza de onde se vê a fachada sul inteira.
- **Castelo:** planta quadrada. Muralha externa de cerca de 64 m de lado, fosso de 8 m de largura, muralha interna de cerca de 36 m e fortaleza central de 14 m de base. O portão da muralha interna fica **desalinhado** para leste, o que obriga quem entra a fazer uma curva (detalhe defensivo real).

### Evolução do castelo, cena a cena

| Estado | Depois da cena | O que existe |
|---|---|---|
| E0 | antes da 1 | Monte com o núcleo modesto: salão de pedra com telhado terracota, celeiro de madeira, poço, 4 casinhas, pilhas de pedra, madeira e andaimes |
| E1 | 1 | + muralha externa quadrada (6 m), com ameias e caminho de ronda, e uma abertura em arco com porta simples de madeira no meio da face sul |
| E2 | 3 | + 4 torres redondas de canto (10 m), salientes, com seteiras, ameias, telhado cônico terracota e estandarte carmim |
| E3 | 5 | + fosso turquesa em volta de tudo, comporta e canal a noroeste, ponte fixa de tábuas na entrada sul |
| E4 | 8 | Ponte de tábuas trocada por ponte levadiça de carvalho com cintas de ferro, duas correntes e um sarilho de madeira coberto sobre o portão |
| E5 | 10 | Porta simples trocada por portão de carvalho cravejado de ferro com rastrilho, e uma portaria: 2 torres em D flanqueando a entrada, bloco sobre o corredor com mata-cães e uma galeria de madeira |
| E6 | 11 | + muralha interna (8 m) em volta do salão, do celeiro e do poço, com portão desalinhado a leste e 4 torres quadradas nos cantos, + 3 torres quadradas no meio das faces leste, oeste e norte da muralha externa |
| E7 | 12 | + fortaleza central quadrada (18 m) com 4 torreões de telhado cônico, seteiras, escada externa de madeira até a porta alta e grande estandarte carmim |
| E8 | 17 | Castelo completo e habitado: tochas e janelas acesas, fumaça das chaminés, moradores e guardas circulando, ponte baixada |

### Cada erro e sua solução

| Erro (cena) | Como aparece | Solução (cena) | Como aparece |
|---|---|---|---|
| Muros vulneráveis (2) | Invasores encostam escadas num trecho longo sem vigia, sobem e fincam um estandarte roxo nas ameias | Torres (3) | Torres de canto salientes, com guardas olhando ao longo das muralhas; os invasores descem e fogem |
| Invasores ainda chegam às muralhas (4) | Avançam sob grandes escudos de madeira até o pé do muro, onde ficam fora da vista | Fosso (5–6) | Valeta cavada em volta do castelo e inundada pelo rio; os invasores param na beira e a escada não alcança |
| A entrada principal (7) | A ponte fixa de tábuas leva direto à porta, sem barreira nenhuma | Ponte levadiça (8) | Correntes e sarilho erguem a ponte diante dos invasores |
| O portão sem proteção (9) | Com a ponte baixada para uma carroça passar, um aríete coberto chega à porta simples; uma pancada faz a porta vergar | Portão reforçado e entrada defensiva (10) | Portão de carvalho com ferro, rastrilho e portaria com duas torres; o rastrilho desce com estrondo |
| Proteção em camadas (11–12) | — | Muralhas internas, torres adicionais e fortaleza central | O castelo ganha anéis concêntricos |
| Teste (13–16) | Balsa e tábuas, escadas, aríete | Cada camada barra uma tentativa | Fosso barra a travessia, muralha e torres barram as escadas, ponte erguida e rastrilho barram a entrada; os invasores desistem e voltam para a floresta |

### Luz ao longo do vídeo (um só dia)

- Cenas 1–4: manhã. Sol branco-quente vindo de leste-sudeste e névoa leve sobre o rio.
- Cenas 5–10: meio-dia. Luz nítida e sombras curtas.
- Cenas 11–12: começo da tarde.
- Cenas 13–16: fim de tarde. Luz mais quente, sombras longas e algumas nuvens.
- Cenas 17–18: pôr do sol, depois anoitecer, com tochas e janelas acesas.

---

## 5. As 18 cenas

Os tempos são da narração real. Cada corte cai numa respiração da voz, de modo que a imagem muda junto com a frase. "Gerar" é a duração mínima a pedir ao gerador (a cena mais uma folga para cortar).

---

### Cena 01 — Os muros · 0,00–3,00 s (3,0 s · gerar 4 s)

**Narração:** "Você constrói muros para proteger seu castelo." (0,06–2,75)
**Sincronia:** em "muros" (0,8 s) começa a onda de pedras; em "castelo" (2,2 s) o anel se fecha.
**Estado:** E0 → E1.

```prompt
SCENE 01 — THE WALLS (3 seconds). Morning. Opening aerial 3/4 view from the south-west, high above the valley, slowly descending and orbiting clockwise. On the grassy mound stands only the modest core of the castle: a stone great hall with a terracotta roof, a timber granary, a stone well and four small houses, with piles of cut stone, timber and wooden scaffolding ready around the edge of the mound. Workers in tan tunics carry stone blocks. At 0.8 s a square outer curtain wall starts rising around the mound: a fast time-lapse wave of light-gray stone courses sweeping clockwise from the south-west corner, wooden scaffolding appearing just ahead of the wave and disappearing behind it, small dust puffs at each course. By 2.2 s the ring closes: a 6-meter wall with crenellated parapet and wall-walk, and a simple arched opening with a plain wooden double door in the middle of the south wall, facing the dirt road. In the left foreground, on the small gray rocky knoll south-west of the castle, the presenter stands with his open hand extended toward the rising wall, smiling proudly. Last frame: medium-high angle on the finished south wall and its plain door, the presenter in the left foreground.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** grande plano aéreo 3/4 a partir do sudoeste. Desce em órbita lenta no sentido horário, acompanhando a onda de pedras, e termina num ângulo médio-alto sobre a face sul.
**Apresentador:** no mirante, com a mão estendida para a muralha (o gesto da referência) e um sorriso orgulhoso.
**Outros personagens:** trabalhadores carregando blocos e subindo nos andaimes.
**Cenário:** a muralha externa sobe fiada por fiada. Os andaimes aparecem à frente da onda e somem atrás dela.
**Efeitos sonoros:** ambiente da manhã (pássaros, vento nos pinheiros, rio ao longe) desde 0,0 s; pancadas de blocos no ritmo da onda (0,8–2,4 s); cinzel na pedra; rangido de andaime; roldana de corda; um baque grave quando o anel fecha (2,2 s).
**Último quadro:** face sul pronta com a porta simples; o apresentador em primeiro plano à esquerda.
**Transição:** a câmera segue em frente, rasante sobre o campo, em direção à borda da floresta a sudeste. O corte acontece em movimento e entra na cena 2.

---

### Cena 02 — Muros vulneráveis · 3,00–7,70 s (4,7 s · gerar 6 s)

**Narração:** "Mas percebe que eles são vulneráveis e não conseguem impedir uma invasão." (3,12–7,24)
**Sincronia:** em "vulneráveis" (4,5 s) as escadas tocam o muro; em "invasão" (6,8 s) o estandarte roxo é fincado nas ameias.
**Estado:** E1.

```prompt
SCENE 02 — VULNERABLE WALLS (4.7 seconds). Morning. Low tracking shot just above the grass, behind a band of about twelve invaders in dark purple tunics and black hoods who step out of the pine forest at the south-east edge (their purple tents visible among the trees) and jog across the open field carrying long wooden ladders. Ahead of them stands the plain square castle wall with no towers: long straight stretches of light-gray stone, nobody watching. A faint red glow pulses along the blind stretch of the east wall where they head. At 1.5 s the ladders thump against the east wall; the invaders climb quickly. The camera cranes up along a ladder as an invader peeks over the crenellated parapet, and at 3.8 s he plants a plain dark-purple pennant on top of the wall, which snaps open in the wind against the blue sky. Tiny in the far background, on the rocky knoll, the presenter slaps his palm to his forehead. No fighting, swords stay sheathed. Last frame: the purple pennant flapping on the castle parapet, sky behind.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** travelling baixo atrás dos invasores. Quando as escadas tocam o muro, uma grua sobe junto à escada até o estandarte contra o céu.
**Apresentador:** pequeno, ao fundo, no mirante, levando a mão à testa em "vulneráveis".
**Outros personagens:** os invasores saem da floresta, cruzam o campo, encostam as escadas no trecho leste sem vigia, sobem e fincam o estandarte. Ninguém luta.
**Cenário:** a muralha está igual à da cena 1. Um brilho vermelho discreto pulsa no trecho cego para mostrar a falha (é um recurso visual, não um texto).
**Efeitos sonoros:** passos rápidos na grama; couro e fivelas; o claque de cada escada batendo na pedra (4,5 s); degraus rangendo; o pano estalando ao abrir (6,8 s); vento mais forte no alto; um corvo ao longe.
**Último quadro:** o estandarte roxo tremulando nas ameias.
**Transição:** chicote de câmera para cima, até o sol. Um brilho de lente cobre o quadro e se abre já no plano alto da cena 3.

---

### Cena 03 — As torres · 7,70–13,10 s (5,4 s · gerar 6 s)

**Narração:** "Então... Você adiciona... Torres para melhorar a observação e reforçar a defesa." (7,81–12,70)
**Sincronia:** "Então" (7,8 s), estalo de dedos; "adiciona" (8,7 s), surgem os andaimes nos cantos; "Torres" (9,3 s), as torres sobem; "observação" (10,7 s), os guardas olham ao longe; "reforçar a defesa" (11,5–12,2 s), os estandartes se abrem.
**Estado:** E1 → E2.

```prompt
SCENE 03 — THE TOWERS (5.4 seconds). Late morning. Start top-down, high above the square walled castle, then descend while rotating 90 degrees. At 0.1 s, on the rocky knoll, the presenter snaps his fingers with a bright idea and points at the corners. The invaders climb down their ladders, pull the purple pennant and run back to the forest. At 1.0 s round wooden scaffolds appear at the four corners of the wall; at 1.6 s four round corner towers rise one after another (south-west, south-east, north-east, north-west) in a fast construction time-lapse: circular foundations, stone courses spiraling up, workers on scaffolding, then crenellated tops with arrow slits and terracotta-orange conical roofs. The towers are 10 meters tall and project outward from the wall line, so each one sees along two walls. At 3.0 s guards in crimson tabards appear on the tower tops, one shading his eyes and scanning the forest. At 3.8 s crimson banners with a gold fleur-de-lis unfurl on each tower. Last frame: medium shot of the south-east tower top, a guard looking toward the forest, the long east wall visible below.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** começa de cima, a pino. Desce girando 90° enquanto as torres sobem uma depois da outra e termina em plano médio no topo da torre sudeste.
**Apresentador:** no mirante, estala os dedos em "Então" e aponta para os cantos em "adiciona".
**Outros personagens:** os invasores descem e fogem levando o estandarte; trabalhadores nos andaimes circulares; guardas assumem o topo das torres.
**Cenário:** quatro torres redondas de canto, salientes, com seteiras, ameias, telhado cônico terracota e estandarte carmim. A muralha não muda.
**Efeitos sonoros:** estalo de dedos (7,8 s, curto e discreto); invasores correndo para longe; uma sequência de pancadas de pedra em quatro grupos, um por torre (9,3–11,0 s); colher de pedreiro raspando; andaime batendo; um assentamento grave ao fim de cada torre; o pano dos estandartes se abrindo (11,5 s); vento.
**Último quadro:** o guarda no topo da torre sudeste olhando a floresta.
**Transição:** corte pelo olhar. O plano seguinte é o ponto de vista desse guarda, para baixo, sobre o campo.

---

### Cena 04 — Eles ainda chegam às muralhas · 13,10–17,00 s (3,9 s · gerar 5 s)

**Narração:** "Mas os invasores ainda conseguem se aproximar das muralhas." (13,22–16,63)
**Sincronia:** "invasores" (13,6 s), os escudos saem da floresta; "aproximar" (15,3 s), chegam ao pé do muro; "muralhas" (16,1 s), uma mão encosta na pedra.
**Estado:** E2.

```prompt
SCENE 04 — THEY STILL REACH THE WALLS (3.9 seconds). Late morning. Start from the guard's point of view on top of the south-east round tower, looking down at the field: the invaders advance from the forest crouched under large wooden pavise shields, like a moving wooden turtle. On the tower top, next to the guard, the presenter leans over the parapet and frowns. The camera drops off the tower and glides down along the east wall to ground level as the invaders reach the very foot of the wall, right below the towers where the guards cannot see them. At 3.0 s an invader's gloved hand presses flat against the light-gray stone blocks. No fighting. Last frame: low close-up of the hand on the stone at the base of the wall, the shields behind, a strip of grass at the bottom of the frame.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** ponto de vista do guarda, de cima para baixo. Depois a câmera "salta" da torre e desce rente à muralha leste até o chão, terminando em close na mão sobre a pedra.
**Apresentador:** no topo da torre sudeste, debruçado na ameia, franzindo a testa e coçando o bigode.
**Outros personagens:** os invasores avançam sob grandes escudos de madeira e se encostam no pé do muro, fora da vista dos guardas.
**Cenário:** nada muda: a muralha com as quatro torres (E2).
**Efeitos sonoros:** escudos de madeira rangendo; passos arrastados em grupo; cota de malha tilintando; o raspar da luva na pedra (16,1 s); vento contra a muralha.
**Último quadro:** a mão encostada na pedra, no pé do muro.
**Transição:** a câmera continua descendo e "entra" no chão. Uma pá cortando a terra preenche o quadro e abre a cena 5.

---

### Cena 05 — O fosso · 17,00–20,40 s (3,4 s · gerar 4 s)

**Narração:** "Então... você constrói um fosso ao redor do castelo." (17,14–19,98)
**Sincronia:** "Então" (17,1 s), os invasores recuam; "fosso" (18,6 s), a comporta abre; "ao redor" (18,9 s), a água corre em volta; "castelo" (19,5 s), o anel de água se fecha.
**Estado:** E2 → E3.

```prompt
SCENE 05 — THE MOAT (3.4 seconds). Midday. Start on a close-up of a shovel biting into the grass at the foot of the wall; the invaders pull back toward the forest with their shields. The camera cranes up fast to a high aerial 3/4 view. In a construction time-lapse, workers dig a wide trench (8 meters) all around the square wall, earth piling up and wheelbarrows moving, while a simple fixed wooden plank bridge is laid across the trench at the south entrance. On top of the south-east tower the presenter points down at the ground around the walls. At 1.6 s, at the north-west, a short channel to the river is opened by lifting a wooden sluice gate: turquoise water gushes in and races clockwise around the castle, filling the trench. At 2.5 s the ring of water closes and settles, reflecting the towers and banners. Last frame: high aerial of the whole castle surrounded by sparkling turquoise water, the plank bridge at the south entrance.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** close na pá, depois grua rápida para o alto. A câmera gira junto com a frente de água em volta do castelo.
**Apresentador:** no topo da torre sudeste, apontando para o chão em volta dos muros.
**Outros personagens:** trabalhadores com pás e carrinhos de mão; um deles ergue a comporta; os invasores recuam.
**Cenário:** valeta cavada em volta de todo o castelo, ponte fixa de tábuas na entrada sul, canal e comporta a noroeste. A água do rio enche o fosso.
**Efeitos sonoros:** pá na terra (17,0 s); terra caindo; rodinha de carrinho rangendo; o tranco de madeira da comporta (18,6 s); água jorrando e correndo (18,6–19,8 s); depois a água assenta e marulha.
**Último quadro:** o castelo inteiro cercado de água, com a ponte de tábuas ao sul.
**Transição:** plano contínuo. A câmera desliza do alto até a beira do fosso, no lado leste (cena 6).

---

### Cena 06 — Atravessar ficou difícil · 20,40–24,60 s (4,2 s · gerar 5 s)

**Narração:** "Agora... Atravessar as defesas ficou muito mais difícil." (20,50–24,15)
**Sincronia:** "Atravessar" (21,2 s), a escada não alcança; "muito mais difícil" (23,0–23,6 s), o plano abre e mostra os invasores pequenos diante do fosso e da muralha.
**Estado:** E3.

```prompt
SCENE 06 — CROSSING IS NOW MUCH HARDER (4.2 seconds). Midday. Low glide just above the turquoise moat surface on the east side, the castle wall and round towers reflected in the water. The invaders arrive at the outer bank and stop abruptly at the edge. At 0.8 s one of them pushes a wooden ladder out over the water: it is too short, tips and floats away; another tosses a plank that splashes into the moat. They look up at the tall wall and the guards watching from the towers, then look at each other and hesitate. On the east wall-walk the presenter stands with arms crossed and gives a satisfied nod. At 2.6 s the camera pulls back and rises slightly to a wide low angle: the invaders small on the bank, the wide water and the high wall with towers dominating the frame. No fighting. Last frame: wide low angle, invaders hesitating on the bank, their heads turning toward the south.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** voo rasante sobre a água em direção aos invasores, com o foco passando para a muralha. Termina num plano aberto baixo em que água e muralha dominam.
**Apresentador:** no caminho de ronda leste, de braços cruzados, acenando com a cabeça.
**Outros personagens:** os invasores param na margem. A escada curta cai e boia para longe, a tábua afunda, e eles hesitam e se entreolham.
**Cenário:** nada muda (E3).
**Efeitos sonoros:** marulho do fosso; passos que param na grama úmida; o splash da escada (21,2 s) e o da tábua (21,8 s); madeira batendo na água; sapos discretos; vento.
**Último quadro:** os invasores virando a cabeça para o sul.
**Transição:** a câmera dá um chicote na direção do olhar deles, ao longo do fosso, e entra na cena 7.

---

### Cena 07 — A entrada principal · 24,60–28,60 s (4,0 s · gerar 5 s)

**Narração:** "Mas ainda existe um problema. A entrada principal." (24,73–28,15)
**Sincronia:** "problema" (25,9 s), a ponte de tábuas entra no quadro; "a entrada" (26,8 s), começa o avanço pela estrada; "principal" (27,5 s), a porta enche o quadro.
**Estado:** E3.

```prompt
SCENE 07 — THE MAIN ENTRANCE (4.0 seconds). Midday. A fast whip pan along the moat to the south side of the castle reveals the weak point: the dirt road runs straight onto the simple fixed wooden plank bridge across the moat and directly to the plain wooden double door in the arched opening of the south wall, with no barrier at all. A faint red glow pulses on the plank bridge. The invaders walk along the outer bank toward the bridge. On the wall-walk just above the door, the presenter looks down at the plank bridge and scratches his head, thinking. At 2.2 s the camera pushes in low along the road, over the plank bridge, toward the door; at 2.9 s the plain wooden door fills the frame. Last frame: the wood grain of the plain door filling the screen.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** chicote ao longo do fosso até a face sul. Depois um avanço baixo pela estrada e pela ponte de tábuas até a porta encher o quadro.
**Apresentador:** no caminho de ronda acima da porta, coçando a cabeça.
**Outros personagens:** os invasores caminham pela margem em direção à ponte.
**Cenário:** a ponte fixa de tábuas e a porta simples ficam em evidência, com um brilho vermelho discreto na ponte.
**Efeitos sonoros:** o sopro do chicote de câmera (24,6 s); tábuas da ponte rangendo ao vento; passos se aproximando na madeira (27,0 s); uma rajada de vento grave em "principal" (27,5 s).
**Último quadro:** a madeira da porta preenchendo a tela.
**Transição:** corte por textura. Da madeira da porta para a madeira das tábuas sendo arrancadas, no plano seguinte.

---

### Cena 08 — A ponte levadiça · 28,60–35,20 s (6,6 s · gerar 8 s)

**Narração:** "Então... você constrói uma ponte levadiça, que pode ser levantada para impedir a passagem dos invasores." (28,73–34,83)
**Sincronia:** "Então" (28,7 s), as tábuas são arrancadas; "ponte levadiça" (30,3–30,7 s), a ponte é montada; "levantada" (32,0 s), o apresentador gira o sarilho e a ponte sobe; "impedir a passagem" (32,9–33,6 s), os invasores param; "invasores" (34,2 s), a ponte bate na vertical.
**Estado:** E3 → E4.

```prompt
SCENE 08 — THE DRAWBRIDGE (6.6 seconds). Midday. Close-up: workers pry up the planks of the fixed wooden bridge while the invaders back off to the tree line. The camera pulls back to a low side profile of the south entrance, near water level on the west side of the bridge. In a quick construction time-lapse, workers build a stone abutment on the outer bank and install a heavy oak drawbridge with iron bands, hinged at the gate threshold; two iron chains run from its outer end up through slots in the wall to a wooden windlass with a large wheel under a small timber roof on the wall-walk above the gate. At 1.7 s the drawbridge lies lowered across the moat. The invaders march back toward it. At 3.4 s the presenter, standing at the windlass, turns the big wheel with both hands: the chains tighten and the drawbridge swings up until it stands vertical against the wall, sealing the opening. At 4.3 s the invaders stop at the edge of the moat, facing the raised bridge with water between them; one shrugs. No fighting. Last frame: side profile of the raised drawbridge, invaders stopped on the outer bank.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** começa em close nas tábuas, recua e se fixa num perfil baixo da entrada, junto à água. É o melhor ângulo para ver a ponte subir.
**Apresentador:** no sarilho, sobre o portão, girando a roda com as duas mãos em "levantada".
**Outros personagens:** trabalhadores arrancam as tábuas, montam o encontro de pedra, a ponte e as correntes; os invasores voltam e param na beira.
**Cenário:** a ponte fixa vira ponte levadiça de carvalho com cintas de ferro, com duas correntes e um sarilho coberto sobre o portão.
**Efeitos sonoros:** pé-de-cabra arrancando pregos (28,7 s); marteladas em ferro (30,3 s); correntes tilintando; a catraca do sarilho em cliques ritmados (32,0–34,2 s); roda de madeira rangendo; o gemido da madeira pesada subindo; um baque seco quando a ponte encosta na muralha (34,2 s); passos que param.
**Último quadro:** a ponte erguida e os invasores parados na margem.
**Transição:** a ponte volta a baixar para o uso do dia a dia, e a câmera avança por cima dela em direção ao portão (cena 9).

---

### Cena 09 — O portão sem proteção · 35,20–38,10 s (2,9 s · gerar 4 s)

**Narração:** "Mas o portão ainda precisa de proteção." (35,37–37,76)
**Sincronia:** "portão" (35,8 s), close na porta simples; "proteção" (37,3 s), uma pancada do aríete e a porta enverga.
**Estado:** E4.

```prompt
SCENE 09 — THE GATE STILL NEEDS PROTECTION (2.9 seconds). Midday. The drawbridge is lowered for daily traffic and a merchant's cart pulled by a horse rolls across it into the castle. The camera dollies forward over the lowered drawbridge toward the plain wooden double door in the simple arched opening. Behind the cart, the invaders quickly push a small covered battering ram (a log under a little wooden roof on wheels) across the bridge up to the door. Inside the gate passage, behind the door, the presenter jumps back startled. At 2.1 s the ram knocks the door once: the plain door bends inward, splinters and dust trickle from its frame. No fighting, nobody is hurt. Last frame: close-up of the bent plain door with dust in the air.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** avanço sobre a ponte baixada até a porta. Um tremor curto de câmera na pancada.
**Apresentador:** no corredor do portão, atrás da porta; pula para trás quando ela verga (reação cômica).
**Outros personagens:** uma carroça com cavalo atravessa a ponte; os invasores empurram um pequeno aríete coberto até a porta. É uma única pancada.
**Cenário:** nada muda (E4). A porta simples verga e solta poeira.
**Efeitos sonoros:** rodas de carroça na madeira e cascos de cavalo (35,2 s); o rolar pesado do aríete; uma pancada grave de madeira (37,3 s); estalo de madeira; poeira escorrendo.
**Último quadro:** a porta envergada com poeira no ar.
**Transição:** a poeira da pancada cobre o quadro e, ao assentar, revela a portaria subindo (cena 10).

---

### Cena 10 — Portão reforçado e entrada defensiva · 38,10–42,80 s (4,7 s · gerar 6 s)

**Narração:** "Então... Você adiciona um portão reforçado e uma entrada defensiva." (38,25–42,33)
**Sincronia:** "Então" (38,2 s), o aríete recua; "portão reforçado" (39,9–40,2 s), entram o portão de ferro e o rastrilho; "entrada defensiva" (41,3–41,8 s), sobem as torres da portaria; o rastrilho desce em 42,3 s.
**Estado:** E4 → E5.

```prompt
SCENE 10 — REINFORCED GATE AND DEFENSIVE ENTRANCE (4.7 seconds). Midday. The dust clears into a symmetrical frontal low angle across the lowered drawbridge, centered on the south entrance. The ram rolls back and the invaders retreat across the bridge to the forest. At 1.8 s, in a fast construction time-lapse, the plain door is replaced by thick oak double doors covered with iron bands and studs, and an iron portcullis slides into stone grooves in front of them. At 3.2 s a fortified gatehouse rises around the entrance: two half-round towers flanking the gate and projecting toward the moat, a stone block over the passage with machicolations and a wooden hoarding gallery, arrow slits aimed at the bridge, crimson banners with the gold emblem; guards take position on top. The presenter walks out onto the drawbridge, turns and opens both arms to present the gatehouse. At 4.2 s the iron portcullis slams down. The camera booms up slowly as the towers rise on both sides. Last frame: heroic frontal view of the finished gatehouse with the portcullis down, the presenter on the bridge.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** plano frontal, baixo e simétrico, que sobe devagar junto com as torres da portaria, revelando a estrutura de forma simétrica.
**Apresentador:** sai pela ponte, vira de frente e abre os braços apresentando a portaria.
**Outros personagens:** o aríete recua e os invasores fogem; trabalhadores nos andaimes; guardas sobem à galeria.
**Cenário:** a porta simples vira portão de carvalho cravejado de ferro, com rastrilho, e em volta dele sobe a portaria (duas torres em D, mata-cães e galeria de madeira).
**Efeitos sonoros:** o aríete rolando para longe (38,2 s); bigornas e marteladas em ferro (39,9 s); dobradiças pesadas; pancadas de pedra subindo (41,3 s); a corrente do rastrilho correndo e o estrondo de ferro na descida (42,3 s).
**Último quadro:** a portaria pronta, com o rastrilho baixado e o apresentador na ponte.
**Transição:** a câmera continua subindo por cima da portaria e mergulha para dentro dos muros (cena 11).

---

### Cena 11 — Muralhas internas e torres adicionais · 42,80–46,60 s (3,8 s · gerar 5 s)

**Narração:** "Depois, constrói muralhas internas, torres adicionais," (42,91–46,48)
**Sincronia:** "Depois" (42,9 s), a câmera passa sobre a portaria; "muralhas internas" (44,0–44,6 s), sobe o anel interno; "torres adicionais" (45,4–45,8 s), surgem as sete torres novas.
**Estado:** E5 → E6.

```prompt
SCENE 11 — INNER WALLS AND ADDITIONAL TOWERS (3.8 seconds). Early afternoon. Crane up and back from above the gatehouse to a high 3/4 aerial from the south, so the castle reads as rings: moat, outer wall, and the courtyard inside. On the outer wall-walk next to the gatehouse, the presenter sweeps his arm toward the courtyard. At 1.2 s a taller inner curtain wall (8 meters) rises in a square ring around the great hall, the granary and the well, in a fast time-lapse with scaffolding and workers; its gate is offset to the east of the main entrance axis, so anyone entering must turn. At 2.6 s additional towers pop up in a staggered sequence: four square towers on the corners of the inner wall, then three square towers in the middle of the outer east, west and north walls, each with crenellations and a crimson banner. The center of the inner ward stays an empty paved plot. Last frame: high 3/4 aerial of the concentric castle, the camera beginning to push in toward the empty central plot.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** grua para cima e para trás, até um aéreo alto 3/4 visto do sul em que os anéis do castelo ficam legíveis. Termina começando um avanço para o centro.
**Apresentador:** no caminho de ronda ao lado da portaria, varrendo o braço em direção ao pátio.
**Outros personagens:** trabalhadores nos andaimes do anel interno.
**Cenário:** muralha interna (8 m) com portão desalinhado a leste e 4 torres quadradas nos cantos, mais 3 torres quadradas no meio das faces leste, oeste e norte da muralha externa. O centro fica vazio, reservado à fortaleza.
**Efeitos sonoros:** uma onda de pancadas de pedra mais rápida (44,0–44,8 s); andaimes; sete assentamentos graves escalonados, um por torre (45,4–46,4 s); marteladas ao fundo; vento.
**Último quadro:** o castelo em anéis e o lote vazio no centro.
**Transição:** o avanço continua até o lote central. A câmera desce ao nível do pátio para a cena 12.

---

### Cena 12 — A fortaleza central · 46,60–51,50 s (4,9 s · gerar 6 s)

**Narração:** "e uma fortaleza central para proteger as partes mais importantes do castelo." (46,69–51,11)
**Sincronia:** "fortaleza central" (47,2–47,9 s), a fortaleza começa a subir; "proteger" (48,6 s), baús e sacos entram; "partes mais importantes" (49,2–49,8 s), o salão e o celeiro ficam ao lado dela; "castelo" (50,6 s), o grande estandarte se abre no topo.
**Estado:** E6 → E7.

```prompt
SCENE 12 — THE CENTRAL KEEP (4.9 seconds). Early afternoon. Low angle from the paved courtyard of the inner ward, looking up. At 0.6 s a massive square central keep rises in the middle of the inner ward, next to the great hall, in a construction time-lapse: thick stone courses, wooden scaffolding and a big wooden treadwheel crane lifting blocks, until it reaches 18 meters, with four corner turrets topped by terracotta-orange conical roofs, narrow arrow slits and an external wooden staircase leading to a high door. The camera rises together with the courses. At 2.0 s workers carry the most important things of the castle into the keep: iron-bound treasure chests, grain sacks from the granary, barrels from the well. In the courtyard, the presenter looks up, holding his glasses, amazed. At 4.0 s the camera reaches the top as a large crimson banner with the gold fleur-de-lis emblem unfurls against the sky, then turns to reveal the whole castle below: inner wall, outer wall with towers, gatehouse and moat. Last frame: from the top of the keep, the concentric castle below and the forest on the horizon.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** contra-plongée no pátio. A câmera sobe junto com as fiadas até o topo, onde o estandarte se abre, e gira para revelar o castelo inteiro lá embaixo.
**Apresentador:** no pátio interno, olhando para cima e segurando os óculos, maravilhado.
**Outros personagens:** trabalhadores no guindaste de roda (pisando dentro da roda) e carregando baús, sacos de grão e barris para dentro da fortaleza.
**Cenário:** a fortaleza central quadrada (18 m), com 4 torreões de telhado cônico, seteiras, escada externa e estandarte.
**Efeitos sonoros:** pancadas de pedra mais graves e pesadas (47,2–49,5 s); o guindaste de roda rangendo; roldanas; baús arrastados; sacos caindo; o pano grande se abrindo (50,6 s); vento mais forte no alto.
**Último quadro:** do topo da fortaleza, o castelo em anéis e a floresta no horizonte.
**Transição:** a câmera gira para a floresta a sudeste. A luz já é de fim de tarde quando entra a cena 13.

---

### Cena 13 — A hora do teste · 51,50–53,70 s (2,2 s · gerar 4 s)

**Narração:** "Agora chegou a hora do teste." (51,65–53,58)
**Sincronia:** "Agora" (51,7 s), o apresentador esfrega as mãos; "teste" (53,2 s), o sinal, a trompa, e os invasores saem da floresta.
**Estado:** E7.

```prompt
SCENE 13 — TIME FOR THE TEST (2.2 seconds). Late afternoon, warmer light and longer shadows. Over-the-shoulder shot from behind the presenter standing on top of the central keep, looking south-east over the finished castle toward the forest. He rubs his hands together, then raises one arm as a signal; a guard beside him blows a long horn. Along the walls guards take their positions, the drawbridge swings up on its chains and the portcullis drops. At 1.6 s a quick telephoto zoom toward the forest edge: a larger band of about thirty invaders steps out of the trees in a line, carrying a small makeshift raft, planks, long ladders and the covered battering ram. Last frame: telephoto view of the invaders marching out of the forest toward the castle.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** por cima do ombro do apresentador no topo da fortaleza. Um zoom rápido de teleobjetiva até a borda da floresta.
**Apresentador:** esfrega as mãos em "Agora" e ergue o braço dando o sinal.
**Outros personagens:** um guarda toca a trompa; os guardas tomam posição; os invasores (cerca de 30) saem da floresta com balsa, tábuas, escadas longas e aríete.
**Cenário:** ponte erguida e rastrilho baixado. O castelo está completo (E7).
**Efeitos sonoros:** mãos esfregando (51,7 s); a trompa longa (52,6 s); correntes e catraca da ponte subindo; o estrondo distante do rastrilho; estandartes batendo ao vento; marcha distante dos invasores (53,2 s).
**Último quadro:** os invasores marchando para fora da floresta.
**Transição:** o zoom continua e corta para um plano baixo atrás dos invasores, já na beira do fosso (cena 14).

---

### Cena 14 — Tentam atravessar o fosso · 53,70–56,90 s (3,2 s · gerar 4 s)

**Narração:** "Os invasores tentam atravessar o fosso," (53,74–56,78)
**Sincronia:** "invasores" (54,0 s), a balsa entra na água; "atravessar" (55,3 s), a balsa balança e vira; "fosso" (56,3 s), as tábuas escorregam para a água.
**Estado:** E7.

```prompt
SCENE 14 — THEY TRY TO CROSS THE MOAT (3.2 seconds). Late afternoon. Low shot from behind the invaders at the outer bank of the moat on the south-east side. They push a small makeshift wooden raft into the turquoise water and two of them climb on; at 1.6 s the raft wobbles and tips over, and they fall into the water with a big splash, then paddle comically back to the bank, unhurt. Others lay planks out over the water, but the planks are too short and slide into the moat. The camera tracks sideways along the water at surface level, droplets splashing toward the lens. No fighting, nobody hurt. Last frame: a soaked invader climbing out onto the bank and looking up at the walls.
[ESTILO] [PERSONAGENS] [MUNDO]
```

**Câmera:** plano baixo atrás dos invasores, depois um travelling lateral rente à água, com respingos na lente.
**Apresentador:** não aparece (o foco fica na tentativa).
**Outros personagens:** a balsa entra na água, balança e vira; dois invasores caem na água e voltam nadando (é cômico, ninguém se machuca); as tábuas escorregam para o fosso.
**Cenário:** nada muda.
**Efeitos sonoros:** balsa de madeira rangendo; água agitada; um splash grande (55,3 s); borbulhar e braçadas, sem vozes; tábuas batendo e afundando (56,3 s).
**Último quadro:** um invasor encharcado saindo da água e olhando para a muralha.
**Transição:** inclinação de câmera para cima, seguindo o olhar dele até o alto da muralha (cena 15).

---

### Cena 15 — Alcançar as muralhas e passar pela entrada · 56,90–59,85 s (2,95 s · gerar 4 s)

**Narração:** "Alcançar as muralhas e passar pela entrada." (56,98–59,57)
**Sincronia:** "muralhas" (57,7 s), a escada longa não alcança o topo; "entrada" (59,1 s), o aríete para diante da ponte erguida.
**Estado:** E7.

```prompt
SCENE 15 — REACH THE WALLS AND GET THROUGH THE ENTRANCE (2.95 seconds). Late afternoon. Fast tilt up from the soaked invader to the towering outer wall: a few invaders have pushed a very long ladder across the moat, but it ends far below the parapet, while guards in the flanking towers on both sides calmly watch, spears upright. At 1.2 s a whip pan along the wall to the front of the gatehouse: the covered battering ram rolls up to the edge of the moat and stops, facing the raised drawbridge standing vertical against the gatehouse, the iron portcullis visible through the gap above it; the chains are taut. The ram cannot reach anything. No fighting. Last frame: the ram stopped at the water's edge in front of the raised drawbridge.
[ESTILO] [PERSONAGENS] [MUNDO]
```

**Câmera:** inclinação rápida para cima até a muralha, depois um chicote ao longo dela até a portaria.
**Apresentador:** não aparece.
**Outros personagens:** a escada longa fica curta demais; os guardas observam das torres dos dois lados, sem atacar; o aríete para na beira da água.
**Cenário:** a ponte levadiça erguida e o rastrilho baixado. Nada muda.
**Efeitos sonoros:** escada batendo e raspando na pedra (57,7 s); o sopro do chicote (58,1 s); rodas do aríete rangendo e parando (59,1 s); correntes tensas da ponte; passos dos guardas.
**Último quadro:** o aríete parado diante da ponte erguida.
**Transição:** a câmera sobe na vertical, a partir da portaria, até a vista geral (cena 16).

---

### Cena 16 — Cada camada de defesa · 59,85–64,15 s (4,3 s · gerar 5 s)

**Narração:** "Mas cada camada de defesa dificulta ainda mais a invasão." (60,00–63,91)
**Sincronia:** "cada camada" (60,2–60,6 s), as camadas se iluminam de fora para dentro (fosso, muralha externa, muralha interna, fortaleza, até 61,4 s); "dificulta" (61,9 s), os invasores se reagrupam; "invasão" (63,4 s), recuam e baixam o estandarte.
**Estado:** E7.

```prompt
SCENE 16 — EVERY LAYER OF DEFENSE (4.3 seconds). Late afternoon. The camera rises straight up from the gatehouse to a high, almost top-down overview of the whole square castle. From 0.3 s to 1.6 s a soft golden rim light sweeps inward across each defensive layer in sequence, making it glow briefly: first the ring of moat water, then the outer wall with its towers and gatehouse, then the inner wall with its towers and offset gate, and finally the central keep. Outside the moat the invaders stall, regroup, look at the layers in front of them and give up. At 3.4 s they turn around, lower their dark-purple pennant and walk back into the forest, leaving the planks and the ram behind. Tiny on top of the keep, the presenter nods with a satisfied smile. No fighting. Last frame: high overview of the intact castle, the last invaders disappearing into the trees, long late-afternoon shadows.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** sobe na vertical a partir da portaria até uma vista quase a pino do castelo inteiro, onde as quatro camadas aparecem juntas.
**Apresentador:** pequeno, no topo da fortaleza, acenando satisfeito.
**Outros personagens:** os invasores param, se reagrupam, desistem e voltam para a floresta com o estandarte baixado. Os guardas continuam em posição.
**Cenário:** uma luz dourada percorre cada camada, de fora para dentro (é um recurso visual, não um texto). O castelo segue intacto.
**Efeitos sonoros:** vento de altitude; quatro batidas graves e suaves de "whoosh", uma para cada camada que se ilumina (60,2 / 60,6 / 61,0 / 61,4 s). Não pode soar como música. Passos dos invasores se afastando (61,9–63,9 s) e os pássaros voltando no fim.
**Último quadro:** o castelo intacto visto do alto e os últimos invasores sumindo nas árvores.
**Transição:** passagem de tempo. O sol desce até o dourado do pôr do sol, as sombras atravessam o quadro e as tochas acendem (cena 17).

---

### Cena 17 — A revelação · 64,15–70,20 s (6,05 s · gerar 7 s)

**Narração:** "Parabéns! Você construiu um castelo medieval com um verdadeiro sistema de defesa." (64,28–69,88)
**Sincronia:** "Parabéns!" (64,3 s), um bando de pássaros levanta voo e os estandartes se erguem; "castelo medieval" (66,3–66,8 s), a câmera atravessa o fosso; "sistema de defesa" (68,7–69,4 s), assenta no plano heroico.
**Estado:** E8.

```prompt
SCENE 17 — THE CINEMATIC REVEAL (6.05 seconds). Golden hour at sunset, warm orange and pink sky, long soft shadows. The castle is complete and alive: the moat reflects the sky, the drawbridge is lowered in peace, crimson banners wave on every tower, torches and windows glow warm, thin smoke rises from chimneys, villagers and guards move along the walls and courtyards. The shot starts low behind the presenter on the rocky knoll, silhouetted against the castle, as he opens both arms wide toward it; at 0.2 s a flock of birds lifts off. The camera cranes up and over him and flies toward the castle, crosses the moat at 2.2 s, rises over the gatehouse, glides over the outer and inner wards and circles the central keep in a slow half orbit. At 4.6 s it settles into a wide 3/4 aerial hero shot of the whole castle at sunset, every layer readable: moat, outer wall with towers and gatehouse, inner wall, central keep. Last frame: the hero shot of the finished castle at sunset.
[ESTILO] [APRESENTADOR] [MUNDO] [PERSONAGENS]
```

**Câmera:** voo contínuo de drone. Sai baixo, por trás do apresentador, passa por cima dele, cruza o fosso, sobe pela portaria, plana sobre os pátios, faz meia órbita na fortaleza e assenta no plano heroico 3/4.
**Apresentador:** no mirante, de costas e em silhueta, abre os dois braços para o castelo.
**Outros personagens:** moradores e guardas circulando, um bando de pássaros e um guarda acendendo tochas.
**Cenário:** castelo completo e habitado (E8), com ponte baixada, janelas acesas e fumaça nas chaminés.
**Efeitos sonoros:** ambiente de entardecer; grilos começando; asas de pássaros batendo em "Parabéns!" (64,3 s); estandartes estalando ao vento; tochas crepitando; marulho do fosso; vida ao longe na vila (um martelo que para, um cavalo), sem vozes.
**Último quadro:** o castelo completo ao pôr do sol, em plano heroico.
**Transição:** a câmera desce do plano heroico de volta ao mirante, em direção ao apresentador (cena 18).

---

### Cena 18 — Chamada para ação · 70,20–75,08 s (4,88 s · gerar 6 s)

**Narração:** "Comente aí o que você achou. Siga e se inscreva para mais construções como essa." (70,34–74,92)
**Sincronia:** "Comente" (70,3 s), ele aponta para a câmera; "Siga" (72,0 s), joinha; "construções como essa" (73,8–74,6 s), aponta o polegar para o castelo atrás dele.
**Estado:** E8.

```prompt
SCENE 18 — CALL TO ACTION (4.88 seconds). Dusk, the last warm light in the sky. Medium shot of the presenter on the rocky knoll facing the camera, the finished castle glowing with torches behind him, slightly out of focus. At 0.1 s he points his index finger at the camera with a warm smile, the same friendly pose as the reference image. At 1.8 s he gives a confident thumbs-up. At 3.6 s he points with his thumb over his shoulder toward the castle behind him and smiles. Slow push-in from medium shot to medium close-up with gentle parallax. He does not talk. Last frame: the presenter smiling at camera with the lit castle behind him.
[ESTILO] [APRESENTADOR] [MUNDO]
```

**Câmera:** avanço lento de plano médio para plano médio fechado, com leve paralaxe. O castelo fica desfocado ao fundo.
**Apresentador:** aponta para a câmera em "Comente", faz joinha em "Siga" e aponta o polegar para o castelo em "construções como essa".
**Outros personagens:** nenhum em destaque.
**Cenário:** o castelo aceso ao anoitecer.
**Efeitos sonoros:** ambiente de anoitecer (grilos, vento leve, uma tocha crepitando perto); tudo termina junto com a voz.
**Último quadro:** o apresentador sorrindo, com o castelo aceso atrás.
**Transição:** fim. O vídeo acaba em 75,08 s, junto com a última palavra (mais o respiro natural do áudio), sem cena extra.

---

## 6. Som: como montar

- **Sem música.** Só três camadas sob a narração:
  1. **Ambiente contínuo** do começo ao fim: vento, pinheiros e pássaros de dia, rio e marulho nos planos com água, e grilos a partir de 64 s.
  2. **Obra:** pedra, cinzel, andaime, roldana, pá, água, correntes, catraca, ferro e o rastrilho, cada som no instante indicado em cada cena.
  3. **Invasores e vida:** passos, couro, escadas, escudos, água espirrando, carroça e cavalo, trompa.
- **Sem vozes de personagens.** Nada de gritos, risadas ou falas: a única voz é a narração.
- **Mixagem:** narração sempre na frente; efeitos cerca de 10 dB abaixo da voz, com abaixamento automático de 4 a 6 dB enquanto ela fala. Final em −14 LUFS integrado e pico abaixo de −1 dBTP.
- **Áudio dos clipes gerados:** gere os clipes sem áudio ou descarte o som que o gerador criar (muitos modelos põem música). Os efeitos entram na montagem.

---

## 7. Como gerar com continuidade

1. **Folha de estados primeiro.** Gere uma imagem fixa de cada estado do castelo (E0 a E8) com o mesmo enquadramento aéreo 3/4 visto do sudoeste, o mesmo bloco `[MUNDO]` e, se possível, a mesma seed. Cada imagem nova parte da anterior (edição de imagem), acrescentando só as peças daquele estado. É isso que garante que o castelo cresce peça por peça sem mudar de planta.
2. **Personagem como referência** (ingrediente/referência de personagem) em todas as cenas em que o apresentador aparece, sempre com `ref/apresentador_soldado.png`. Use essa imagem só como referência de personagem, nunca como quadro inicial: o fundo dela é de blocos (voxel), e o cenário das cenas segue o low-poly das referências de estilo.
3. **Imagem para vídeo, encadeado.** O primeiro quadro de cada cena é o último quadro da cena anterior (extraia esse quadro do clipe pronto). Quando o modelo aceitar quadro inicial e final (por exemplo Veo 3.1, Seedance ou Kling), use como quadro final a imagem do estado em que a cena termina.
4. **Duração com folga.** Gere com a duração da coluna "gerar" e corte nos tempos de `cenas.csv`.
5. **Montagem presa à voz.** Coloque `narracao/voz.mp3` na linha do tempo sem cortar nem acelerar, e corte as cenas exatamente nos tempos da tabela. O vídeo termina em 75,08 s.
6. **Conferência antes de publicar:** 1080×1920; duração igual à da voz; nenhuma pausa acima de 2 s; o mesmo apresentador em todas as cenas; o castelo sempre na mesma posição; nenhum texto que não esteja na narração. Legendas são opcionais e, se usadas, só com as palavras da narração.
