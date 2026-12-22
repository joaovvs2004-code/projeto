// Ementa do curso da promoção de fim de ano: só títulos e objetivos.
// O conteúdo completo das aulas (passo a passo, fluxo, mapa mental e dica) é pago
// e fica só no banco da área de membros, liberado a quem comprou, nunca no código do site.

export type Aula = { id: string; titulo: string; objetivo: string };

export type Modulo = { id: string; titulo: string; ferramenta: string; resumo: string; aulas: Aula[] };

export const modulos: Modulo[] = [
  {
    "id": "fundamentos",
    "titulo": "Fundamentos",
    "ferramenta": "Qualquer IA",
    "resumo": "A base que vale para todas as ferramentas: como pedir bem e como escolher a certa.",
    "aulas": [
      {
        "id": "pedir-bem",
        "titulo": "Como pedir bem à IA",
        "objetivo": "Escrever um pedido que a IA entende na primeira tentativa."
      },
      {
        "id": "escolher-ferramenta",
        "titulo": "Escolher a ferramenta certa",
        "objetivo": "Saber qual IA usar para cada tipo de tarefa."
      }
    ]
  },
  {
    "id": "claude",
    "titulo": "Claude na prática",
    "ferramenta": "Claude",
    "resumo": "Escrever, organizar e analisar com o Claude, do rascunho à versão final.",
    "aulas": [
      {
        "id": "claude-escrita",
        "titulo": "Escrever e revisar com o Claude",
        "objetivo": "Produzir um texto pronto para publicar em três etapas: rascunho, ajuste e revisão."
      },
      {
        "id": "claude-documentos",
        "titulo": "Analisar documentos e organizar informações",
        "objetivo": "Resumir um material longo e tirar dele o que importa para a sua decisão."
      }
    ]
  },
  {
    "id": "openai",
    "titulo": "ChatGPT (OpenAI) na prática",
    "ferramenta": "OpenAI",
    "resumo": "Textos, roteiros e imagens com o ChatGPT, e rotinas que se repetem sozinhas.",
    "aulas": [
      {
        "id": "openai-roteiros",
        "titulo": "Roteiros e textos de conteúdo com ChatGPT",
        "objetivo": "Montar um roteiro de post ou vídeo curto em um só fluxo."
      },
      {
        "id": "openai-imagens-rotinas",
        "titulo": "Imagens e rotinas repetitivas",
        "objetivo": "Gerar imagens com briefing claro e montar uma rotina que roda sem você."
      }
    ]
  },
  {
    "id": "figma",
    "titulo": "Figma com IA",
    "ferramenta": "Figma",
    "resumo": "Montar artes e carrosséis no Figma, com estrutura que facilita qualquer ajuste.",
    "aulas": [
      {
        "id": "figma-base",
        "titulo": "Base do Figma para criação de posts",
        "objetivo": "Criar um quadro de post com grade, cores e texto que se ajustam sozinhos."
      },
      {
        "id": "figma-carrossel",
        "titulo": "Carrossel completo no Figma com IA",
        "objetivo": "Fazer um carrossel de cinco slides com mesmo estilo, texto revisado e legenda pronta."
      }
    ]
  },
  {
    "id": "video",
    "titulo": "Vídeo curto com Seedance 2.5",
    "ferramenta": "Seedance 2.5",
    "resumo": "Do roteiro à cena curta: como preparar o material antes de gerar o vídeo.",
    "aulas": [
      {
        "id": "seedance-roteiro",
        "titulo": "Roteiro em cenas para o Seedance 2.5",
        "objetivo": "Dividir uma ideia em cenas curtas e claras antes de gerar qualquer vídeo."
      },
      {
        "id": "seedance-geracao",
        "titulo": "Gerar e ajustar no Seedance 2.5",
        "objetivo": "Gerar um clipe curto a partir de texto ou imagem, e ajustar sem começar do zero."
      }
    ]
  },
  {
    "id": "projeto",
    "titulo": "Projeto final",
    "ferramenta": "Todas",
    "resumo": "Juntar as ferramentas em um fluxo que você usa toda semana.",
    "aulas": [
      {
        "id": "fluxo-semana",
        "titulo": "Seu fluxo semanal de conteúdo com IA",
        "objetivo": "Montar um fluxo fixo que sai de uma ideia e chega a uma peça publicada."
      }
    ]
  }
];
