// Conteúdo das aulas da promoção de fim de ano. Edite aqui; a página se atualiza sozinha.
// Ferramentas citam interfaces atuais, mas menus e nomes mudam: confira na própria ferramenta.

export type Mapa = { centro: string; ramos: string[] };

export type Aula = {
  id: string;
  titulo: string;
  objetivo: string;
  passos: string[];
  fluxo: string[];
  mapa: Mapa;
  dica: string;
};

export type Modulo = { id: string; titulo: string; ferramenta: string; resumo: string; aulas: Aula[] };

export const modulos: Modulo[] = [
  {
    id: "fundamentos",
    titulo: "Fundamentos",
    ferramenta: "Qualquer IA",
    resumo: "A base que vale para todas as ferramentas: como pedir bem e como escolher a certa.",
    aulas: [
      {
        id: "pedir-bem",
        titulo: "Como pedir bem à IA",
        objetivo: "Escrever um pedido que a IA entende na primeira tentativa.",
        passos: [
          "Diga quem a IA deve ser: 'Você é um redator de e-mails para pequenas lojas'.",
          "Diga a tarefa em uma frase, começando por um verbo: 'Escreva um e-mail de boas-vindas'.",
          "Informe o contexto: público, objetivo e o que já existe.",
          "Defina o formato: tamanho, tópicos, tom e o que evitar.",
          "Peça uma revisão: 'Liste o que pode melhorar antes de entregar'.",
        ],
        fluxo: ["Papel", "Tarefa", "Contexto", "Formato", "Revisão"],
        mapa: { centro: "Pedido bom", ramos: ["Papel", "Tarefa", "Contexto", "Formato", "Revisão"] },
        dica: "Se a resposta veio ruim, quase sempre falta contexto. Acrescente uma informação e tente de novo, sem recomeçar do zero.",
      },
      {
        id: "escolher-ferramenta",
        titulo: "Escolher a ferramenta certa",
        objetivo: "Saber qual IA usar para cada tipo de tarefa.",
        passos: [
          "Liste as tarefas da sua semana: texto, imagem, vídeo, planilha, atendimento.",
          "Para texto, análise e organização, comece pelo Claude ou pelo ChatGPT.",
          "Para arte e identidade visual, use Figma com IA dentro do fluxo de design.",
          "Para vídeo curto a partir de imagem ou texto, use um gerador de vídeo como o Seedance 2.5.",
          "Teste a mesma tarefa em duas ferramentas e fique com a que entrega menos retrabalho.",
        ],
        fluxo: ["Tarefa", "Tipo de saída", "Ferramenta", "Teste", "Escolha"],
        mapa: { centro: "Ferramenta", ramos: ["Texto", "Imagem", "Design", "Vídeo", "Teste"] },
        dica: "Não existe ferramenta perfeita para tudo. Ter duas boas, bem usadas, rende mais do que dez testadas pela metade.",
      },
    ],
  },
  {
    id: "claude",
    titulo: "Claude na prática",
    ferramenta: "Claude",
    resumo: "Escrever, organizar e analisar com o Claude, do rascunho à versão final.",
    aulas: [
      {
        id: "claude-escrita",
        titulo: "Escrever e revisar com o Claude",
        objetivo: "Produzir um texto pronto para publicar em três etapas: rascunho, ajuste e revisão.",
        passos: [
          "Abra uma conversa nova e cole o objetivo, o público e o tom que você quer.",
          "Peça o primeiro rascunho em tópicos, para ver a estrutura antes do texto completo.",
          "Escolha a estrutura e peça o texto completo, com tamanho definido.",
          "Peça ajustes pontuais: 'deixe mais direto', 'corte 20%', 'troque o exemplo'.",
          "Faça uma última revisão: 'aponte frases vagas ou afirmações sem base'.",
        ],
        fluxo: ["Objetivo", "Estrutura", "Rascunho", "Ajuste", "Revisão"],
        mapa: { centro: "Texto final", ramos: ["Objetivo", "Estrutura", "Tom", "Ajuste", "Revisão"] },
        dica: "Peça sempre um ajuste por vez. Muitas mudanças juntas fazem o Claude mexer no que já estava bom.",
      },
      {
        id: "claude-documentos",
        titulo: "Analisar documentos e organizar informações",
        objetivo: "Resumir um material longo e tirar dele o que importa para a sua decisão.",
        passos: [
          "Envie o documento ou cole o texto na conversa (com cuidado com dados pessoais).",
          "Peça um resumo com três partes: pontos principais, dúvidas e próximos passos.",
          "Faça perguntas específicas sobre o texto, pedindo que cite a parte que embasa a resposta.",
          "Transforme o resumo em uma tabela para comparar opções lado a lado.",
          "Confira as citações no documento original antes de usar a informação.",
        ],
        fluxo: ["Documento", "Resumo", "Perguntas", "Tabela", "Conferência"],
        mapa: { centro: "Análise", ramos: ["Resumo", "Perguntas", "Tabela", "Citações", "Conferência"] },
        dica: "Sempre confira o que a IA diz contra a fonte original. Para decisões importantes, a conferência é obrigatória.",
      },
    ],
  },
  {
    id: "openai",
    titulo: "ChatGPT (OpenAI) na prática",
    ferramenta: "OpenAI",
    resumo: "Textos, roteiros e imagens com o ChatGPT, e rotinas que se repetem sozinhas.",
    aulas: [
      {
        id: "openai-roteiros",
        titulo: "Roteiros e textos de conteúdo com ChatGPT",
        objetivo: "Montar um roteiro de post ou vídeo curto em um só fluxo.",
        passos: [
          "Defina o formato: post, carrossel, reels ou stories, e o tamanho.",
          "Peça três ganchos diferentes para a primeira frase e escolha um.",
          "Peça o roteiro em blocos: gancho, desenvolvimento e chamada para ação.",
          "Adapte o tom com um exemplo seu: 'escreva no meu jeito, este é um texto meu: ...'.",
          "Peça a legenda e as hashtags no fim, separadas do roteiro.",
        ],
        fluxo: ["Formato", "Gancho", "Roteiro", "Tom", "Legenda"],
        mapa: { centro: "Roteiro", ramos: ["Formato", "Gancho", "Blocos", "Tom", "Legenda"] },
        dica: "Os três ganchos são a parte mais importante. Escolha o que você mesmo leria até o fim.",
      },
      {
        id: "openai-imagens-rotinas",
        titulo: "Imagens e rotinas repetitivas",
        objetivo: "Gerar imagens com briefing claro e montar uma rotina que roda sem você.",
        passos: [
          "Descreva a imagem em partes: assunto, estilo, cores, enquadramento e o que não deve aparecer.",
          "Gere três variações e escolha a que tem melhor composição, depois peça ajustes pontuais.",
          "Guarde o briefing que funcionou para reaproveitar nos próximos posts.",
          "Liste uma tarefa que você repete toda semana, como resumir reuniões ou organizar uma lista.",
          "Crie um modelo com instruções fixas para essa tarefa e use sempre o mesmo modelo.",
        ],
        fluxo: ["Briefing", "Variações", "Escolha", "Modelo", "Rotina"],
        mapa: { centro: "Rotina", ramos: ["Briefing", "Imagens", "Modelo", "Repetição", "Revisão"] },
        dica: "Uma instrução fixa bem escrita economiza mais tempo do que qualquer truque de prompt isolado.",
      },
    ],
  },
  {
    id: "figma",
    titulo: "Figma com IA",
    ferramenta: "Figma",
    resumo: "Montar artes e carrosséis no Figma, com estrutura que facilita qualquer ajuste.",
    aulas: [
      {
        id: "figma-base",
        titulo: "Base do Figma para criação de posts",
        objetivo: "Criar um quadro de post com grade, cores e texto que se ajustam sozinhos.",
        passos: [
          "Crie um arquivo e um quadro de 1080 x 1350 para o formato 4:5 do Instagram.",
          "Defina as cores e as fontes do seu estilo, e salve como estilos reutilizáveis.",
          "Use Auto layout para o texto e os botões, assim eles crescem sem quebrar a arte.",
          "Transforme elementos repetidos, como @ e contador, em componentes.",
          "Duplique o quadro para o próximo slide e troque só o texto e a imagem.",
        ],
        fluxo: ["Quadro", "Cores e fontes", "Auto layout", "Componentes", "Duplicar"],
        mapa: { centro: "Post base", ramos: ["Quadro 4:5", "Cores", "Fontes", "Auto layout", "Componentes"] },
        dica: "Monte o primeiro post com cuidado. Os próximos saem em minutos porque tudo já está no lugar.",
      },
      {
        id: "figma-carrossel",
        titulo: "Carrossel completo no Figma com IA",
        objetivo: "Fazer um carrossel de cinco slides com mesmo estilo, texto revisado e legenda pronta.",
        passos: [
          "Escreva os cinco slides no ChatGPT ou no Claude: gancho, três ideias e chamada para ação.",
          "Crie o slide 1 no Figma com o título em destaque e um elemento visual forte.",
          "Duplique para os outros slides, mantendo a mesma grade e a mesma posição do texto.",
          "Use a IA de imagem do Figma ou importe a sua arte para o slide, sem perder o estilo.",
          "Exporte em PNG, na ordem, e escreva a legenda com gancho, valor e chamada para ação.",
        ],
        fluxo: ["Roteiro", "Slide 1", "Duplicar", "Imagens", "Exportar"],
        mapa: { centro: "Carrossel", ramos: ["Roteiro", "Gancho", "Grade", "Imagens", "Legenda"] },
        dica: "Revise o texto de cada slide antes de montar. Mudar palavra no Figma é fácil, mas refazer o layout inteiro não é.",
      },
    ],
  },
  {
    id: "video",
    titulo: "Vídeo curto com Seedance 2.5",
    ferramenta: "Seedance 2.5",
    resumo: "Do roteiro à cena curta: como preparar o material antes de gerar o vídeo.",
    aulas: [
      {
        id: "seedance-roteiro",
        titulo: "Roteiro em cenas para o Seedance 2.5",
        objetivo: "Dividir uma ideia em cenas curtas e claras antes de gerar qualquer vídeo.",
        passos: [
          "Escreva a ideia em uma frase: o que acontece e para quem é.",
          "Divida em três a cinco cenas de poucos segundos, uma ação por cena.",
          "Para cada cena, descreva quem aparece, onde está, o movimento e a luz.",
          "Escreva o estilo uma vez, no início, e repita-o igual em todas as cenas.",
          "Revise a sequência lendo só as descrições: a história deve se entender sem o vídeo.",
        ],
        fluxo: ["Ideia", "Cenas", "Descrição", "Estilo", "Revisão"],
        mapa: { centro: "Cenas", ramos: ["Ideia", "Ação", "Cenário", "Luz", "Estilo"] },
        dica: "Uma ação por cena. Cena com três movimentos costuma sair confusa.",
      },
      {
        id: "seedance-geracao",
        titulo: "Gerar e ajustar no Seedance 2.5",
        objetivo: "Gerar um clipe curto a partir de texto ou imagem, e ajustar sem começar do zero.",
        passos: [
          "Escolha o modo: texto para vídeo, ou imagem de referência para vídeo.",
          "Cole a descrição da primeira cena e gere uma versão curta.",
          "Se o movimento estiver errado, ajuste só o verbo de ação e gere de novo.",
          "Se o estilo mudar, volte à descrição de estilo fixa e confira a palavra usada.",
          "Salve as versões boas com o nome da cena, para montar a sequência depois.",
        ],
        fluxo: ["Modo", "Cena 1", "Ajuste", "Estilo", "Salvar"],
        mapa: { centro: "Geração", ramos: ["Modo", "Texto", "Imagem", "Ajuste", "Versões"] },
        dica: "Ajuste uma coisa de cada vez. Quem muda cenário, ação e estilo juntos nunca sabe o que causou o problema.",
      },
    ],
  },
  {
    id: "projeto",
    titulo: "Projeto final",
    ferramenta: "Todas",
    resumo: "Juntar as ferramentas em um fluxo que você usa toda semana.",
    aulas: [
      {
        id: "fluxo-semana",
        titulo: "Seu fluxo semanal de conteúdo com IA",
        objetivo: "Montar um fluxo fixo que sai de uma ideia e chega a uma peça publicada.",
        passos: [
          "Escolha uma ideia por semana e anote o público e o objetivo.",
          "Use o Claude ou o ChatGPT para o roteiro e a legenda.",
          "Monte a arte ou o carrossel no Figma, com o modelo que você criou.",
          "Se a peça pedir vídeo, gere as cenas no Seedance 2.5 seguindo o roteiro em cenas.",
          "Revise tudo, publique e anote o que funcionou para a próxima semana.",
        ],
        fluxo: ["Ideia", "Roteiro", "Arte", "Vídeo", "Publicar"],
        mapa: { centro: "Fluxo", ramos: ["Ideia", "Roteiro", "Arte", "Vídeo", "Revisão"] },
        dica: "Fluxo fixo vence inspiração. Quando o caminho é conhecido, a produção deixa de depender de humor.",
      },
    ],
  },
];
