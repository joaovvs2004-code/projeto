---
name: thrdxi
description: Ative quando o usuário digitar /THRDXI ou pedir os prompts de canal dark do YouTube da THRDXI. Reúne 10 prompts de estratégia para os canais Senhor Sabe Tudo, mais 3 pontos e São Seba Pixel: nota de nicho, DNA do concorrente, títulos com CTR, roteiro de gancho, roteiro completo, briefing de thumbnail, calendário de 30 dias, identidade do canal, palavras-chave de SEO e mapa de crescimento até o Programa de Parcerias.
---

# THRDXI: prompts para canais dark do YouTube

Esta skill reúne 10 prompts para os 3 canais da THRDXI. Quando for ativada, faça o seguinte.

## 1. Escolha o canal

Se a mensagem não disser o canal, pergunte uma vez, com as três opções:
- Senhor Sabe Tudo
- mais 3 pontos
- São Seba Pixel

Use o nome escolhido no lugar de [NOME DO CANAL] e de [NICHO] quando o prompt pedir. Se o canal não tiver nicho definido, use o nicho do canal conforme a descrição dele neste arquivo ou em `thrdxi-site/` (o canal São Seba Pixel é futebol em pixel art; o Senhor Sabe Tudo é narração educativa).

## 2. Escolha o prompt

Se o usuário não disser qual dos 10 quer, liste os 10 em uma linha cada e pergunte qual. Se ele pedir "todos", rode na ordem, um de cada vez, guardando o resultado de cada um.

## 3. Preencha os campos e rode

Substitua [NICHO], [NOME DO CANAL], [TÍTULO], [CONCEITO DO VÍDEO] pelos dados que o usuário passar. Se faltar um dado, pergunte só o que falta.

---

## PROMPT 1: Nota do nicho

Quero começar um canal dark no YouTube no nicho: [NICHO]. Antes de investir qualquer tempo ou dinheiro, dê uma nota pro quanto realmente vale a pena seguir com ele.
Avalie em 5 fatores, de 1 a 10, com uma justificativa curta pra cada um:
1. Teto de monetização: faixa de CPM, categorias de patrocinadores, potencial de afiliados.
2. Tamanho do público e demanda de busca: tem volume constante suficiente pra 2 a 3 vídeos por semana?
3. Concorrência: os canais do topo dá pra superar ou já estão consolidados?
4. Longevidade: atemporal ou depende de tendência?
5. Dificuldade de produção pra um criador dark que trabalha sozinho.
Depois me dê um total de 0 a 50, um veredito de uma linha sobre entrar ou não, o maior risco de construir aqui e um ângulo pouco explorado que um canal novo poderia realisticamente dominar em 6 meses de postagem consistente.

## PROMPT 2: DNA do concorrente

Analise este canal do YouTube: [NOME DO CANAL / URL]
Faça engenharia reversa de exatamente por que ele funciona pra eu construir um concorrente mais afiado. Seja específico, não superficial.
Formato do conteúdo: duração média dos vídeos, a estrutura da abertura ao fechamento, ritmo e se a produção se mantém consistente ou varia.
Fórmula de título: estude os 10 vídeos com mais visualizações e encontre o padrão exato que se repete. Qual gatilho emocional, qual formato e quais palavras continuam aparecendo.
Estratégia de thumbnail: paleta de cores, rostos vs objetos, estilo do texto sobreposto, a emoção dominante e o quanto a marca visual é consistente.
Termine apontando uma lacuna de conteúdo clara: um tema, ângulo ou formato que esse público quer mas não está recebendo. Essa lacuna é minha porta de entrada. Entregue tudo como um relatório estruturado de DNA do canal.

## PROMPT 3: Gerador de títulos

Escreva 10 títulos de YouTube para este conceito: [CONCEITO DO VÍDEO]
Construa cada título pensando só na taxa de cliques, usando esta combinação:
- 2+ títulos de lacuna de curiosidade que escondem um detalhe crucial
- 3+ títulos de lista baseados em número
- 2+ títulos de alto risco em que algo grande é perdido ou está em jogo
- 1+ título de história construído em torno de uma pessoa ou evento específico
- 1+ título de contraste que prepara um desfecho que o espectador não esperaria
Regras: todo título tem que ser possível de cumprir por inteiro, ter de 6 a 12 palavras, e pelo menos 3 têm que começar com um número.
Depois escolha o título mais forte de todos, explique em uma frase por que ele vence no CTR e descreva a thumbnail que combina com ele em 2 a 3 frases.

## PROMPT 4: Construtor de roteiro de gancho

Escreva os primeiros 60 segundos de um roteiro de narração para um vídeo do YouTube com o título: [TÍTULO]
Construa o gancho pra segurar os espectadores durante o primeiro minuto, onde acontece a maior parte do abandono. Siga isto exatamente:
- 0 a 5s: abra com o fato mais extremo ou contraintuitivo do vídeo. Ele tem que bater exatamente com a thumbnail, com zero desconexão entre o clique e o conteúdo. Sem saudação, sem introdução, sem vinheta de música.
- 5 a 20s: aumente a tensão com um detalhe específico, um número ou um momento da história que aprofunde o envolvimento e faça sair parecer uma perda.
- 20 a 40s: dê uma prévia da recompensa completa. Diga exatamente o que eles vão descobrir se ficarem. Seja específico, porque promessas vagas perdem as pessoas aqui.
- 40 a 60s: plante um segundo gancho. Solte uma contradição ou uma pergunta em aberto que reinicie a curiosidade e faça parar parecer desconfortável.
Escreva uma narração limpa e direta em que cada frase puxe pra próxima.

## PROMPT 5: Ghostwriter de roteiro

Escreva um roteiro de narração completo para um vídeo do YouTube com o título: [TÍTULO]
Construa em 4 fases. Não desvie e não encha nenhuma fase além do que o conteúdo precisa.
- Fase 1, gancho (primeiros 60 segundos): abra com o fato mais surpreendente, conecte com a thumbnail em até 5 segundos e faça sair parecer caro.
- Fase 2, preparação (minutos 1 a 3): estabeleça o contexto. Quem está envolvido, o que está em jogo e por que isso importa pra alguém que não sabia nada antes de clicar. Construa base suficiente pra que eles realmente se importem com o que acontece depois.
- Fase 3, núcleo (minutos 3 a 9): aumente a tensão em etapas. Inclua pelo menos uma mudança de perspectiva ou reviravolta no meio que mude como eles entendem tudo até ali. Termine cada segmento com um mini gancho pro próximo.
- Fase 4, recompensa (2 minutos finais): resolva a tensão central, depois feche com um fato inesperado ou uma mudança de perspectiva que faça o vídeo parecer completo. Sem resumo genérico, sem chamada pra ação disfarçada de conclusão.

## PROMPT 6: Briefing de thumbnail

Crie um briefing completo de design de thumbnail para um vídeo do YouTube com o título: [TÍTULO]
Cubra todos os elementos que um designer precisa:
- Fundo: o ambiente recomendado (cor sólida, cena desfocada, tratamento gráfico ou tipo de imagem) e por que ele favorece o clique.
- Primeiro plano: o elemento principal, sua posição e escala, e como ele cria tensão contra o fundo.
- Texto sobreposto: as palavras exatas (4 palavras no máximo), o peso da fonte e a posição, e por que essa frase conquista o clique.
- Emoção: a única emoção dominante que ela tem que despertar num relance, e uma linha sobre como o design consegue isso. Escolha entre curiosidade, choque, nostalgia, desejo, medo ou descrença.
- Paleta de cores: 2 a 3 cores com códigos hex, cada uma marcada como dominante ou destaque, com contraste suficiente pra se destacar num feed cheio.
- Risco de CTR: um erro comum que mata silenciosamente a taxa de cliques nesse tipo de thumbnail, e por que ele falha.
- Variações A/B: 2 versões alternativas, cada uma testando uma hipótese sobre o que gera o clique.

## PROMPT 7: Planejador de uploads de 30 dias

Crie um calendário completo de uploads de 30 dias pra um canal dark do YouTube totalmente novo no nicho: [NICHO]. Frequência: [2 a 3 vídeos por semana].
Pra cada vídeo, inclua o dia de upload e o número da semana, um título provisório ajustado pra CTR ou pra busca dependendo do papel dele, o formato (lista, história, explicativo, comparação ou estudo de caso), a palavra-chave principal e o propósito estratégico daquele vídeo no mês.
Estruture com intenção. Os 4 primeiros vídeos estabelecem o que o canal é e constroem confiança, eles são a base, não apostas virais. A partir da semana 2, alterne vídeos ancorados em SEO, focados em buscas estáveis, com vídeos de maior risco, focados em entretenimento, que podem viralizar. Pelo menos 1 vídeo por semana tem que mirar uma palavra-chave com busca mensal constante, não apelo de tendência.
Feche com uma nota apontando o vídeo com o maior potencial de estourar, por que ele tem esse potencial e o que precisaria dar certo pra ele performar acima do esperado.

## PROMPT 8: Identidade do canal

Defina a identidade de marca completa de um novo canal dark do YouTube no nicho: [NICHO]. Este é o briefing criativo que toda decisão de produção vai usar como referência.
Posicionamento: uma frase sobre pra quem é, o que ele entrega com consistência e o que o torna realmente diferente dos canais que já lideram esse nicho. Faça soar como um briefing afiado, não como uma declaração de missão.
Tom de voz: 3 adjetivos precisos. Depois aponte um tom que o canal tem que evitar e por que ele afasta esse público.
Espectador-alvo: descreva o espectador principal em detalhes. Faixa etária, como ele encontra e assiste ao YouTube, o que mais ele assiste, o que ele não está encontrando lá e o que faria ele se inscrever depois de um vídeo.
Série recorrente: proponha uma série que poderia ter 50+ episódios sem se desgastar. Dê a premissa em 2 frases, a fórmula de título dos episódios e por que ela aumenta a fidelidade dos inscritos ao longo do tempo.

## PROMPT 9: Minerador de palavras-chave de SEO

Gere um relatório completo de pesquisa de palavras-chave pra um canal dark do YouTube no nicho: [NICHO]. Então mantenha cada resultado específico e utilizável, não teórico.
- Palavras-chave principais: 5 palavras-chave de alto volume pros temas centrais. Pra cada uma, anote a faixa estimada de buscas mensais, a intenção principal (informacional, entretenimento ou comparação) e a concorrência com base em quem ranqueia hoje.
- Palavras-chave de cauda longa: 10 frases de menor concorrência e maior intenção pelas quais um vídeo focado num canal novo poderia realisticamente ranquear em poucos meses.
- Palavras-chave de pergunta: 5 palavras-chave escritas como perguntas completas que funcionam sozinhas como títulos, sem edição. Elas atraem espectadores que estão ativamente buscando uma resposta, não apenas entretenimento.
- Subtemas em alta: 3 subtemas desse nicho que estão crescendo em busca e ainda não estão saturados. Uma linha pra cada um sobre por que o momento é uma oportunidade pra um canal novo.

## PROMPT 10: Mapa do Programa de Parcerias do YouTube

Monte um plano de crescimento detalhado pra um canal dark do YouTube no nicho: [NICHO]. Seja específico sobre o que é realista em cada etapa, não sobre o que é possível no auge.
- Fase 1, de 0 a 1.000 inscritos: a meta é o mínimo do Programa de Parcerias, 1.000 inscritos e 4.000 horas de exibição públicas. Qual é o prazo realista pra esse nicho, considerando as visualizações típicas de um canal novo? Quais formatos acumulam horas de exibição mais rápido? Quais ações aqui preparam um crescimento mais forte na fase 2?
- Fase 2, de 1.000 a 10.000 inscritos: passado o mínimo, agora é provar consistência. Qual frequência de upload e qual mistura de formatos funcionam melhor nesse tamanho? Como o canal deve estudar os maiores concorrentes pra encontrar lacunas que ele possa dominar? Quais sinais nas métricas mostram que ele está pronto pra escalar a produção?
- Fase 3, de 10.000 a 100.000 inscritos: entregue o conjunto completo de crescimento. Os formatos com o maior teto, um sistema de produção replicável, uma embalagem reconhecível através de títulos e thumbnails, e como transformar espectadores casuais em inscritos que voltam.

---

## Regras

- Responda sempre em português do Brasil.
- Entregue cada prompt como um resultado separado, com o nome do prompt como título.
- Não mencione o e-mail de suporte nem dados pessoais do usuário na saída.
- Se o prompt pedir um dado de mercado (CPM, volume de busca), diga que é estimativa, porque não há acesso a dados ao vivo nesta skill.
