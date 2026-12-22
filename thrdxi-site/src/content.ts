// Textos e links do site. Troque aqui; a página se atualiza sozinha.
// LINK_* são placeholders: troque pelo link real de compra e da área de membros.
export const LINK_COMPRA = "#";
// Área de membros da Kiwify, onde o aluno entra com o e-mail da compra.
export const LINK_MEMBROS = "https://members.kiwify.com/";
export const EMAIL_CONTATO = "thrdxi0@gmail.com";
export const LINK_CONTATO = `mailto:${EMAIL_CONTATO}`;

// Data da última atualização da política de privacidade e dos termos.
export const ATUALIZADO_EM = "22 de dezembro de 2026";

export const produtos = [
  { titulo: "Automação com IA", texto: "Fluxos que fazem o trabalho repetitivo sozinhos: atendimento, relatórios, envio de dados." },
  { titulo: "Criação de conteúdo", texto: "Roteiros, vídeos, imagens e textos produzidos com IA, no seu tom de voz." },
  { titulo: "Desenvolvimento", texto: "Sites, apps e integrações construídos com IA, do zero ao ar." },
  { titulo: "Mais com IA", texto: "Projetos sob medida para o seu negócio usar IA no dia a dia." },
];

export const assinatura = { titulo: "THRDXI Acesso Total", texto: "Todos os cursos e as próximas turmas.", mensal: "R$ 79,90/mês", anual: "R$ 597/ano", linkMensal: "https://pay.kiwify.com.br/X3GF2S2", linkAnual: "https://pay.kiwify.com.br/vbITlqH" };

export const cursos: { id: string; titulo: string; texto: string; preco: string; de?: string; link: string }[] = [
  { id: "curso-basico-ia", titulo: "Curso Básico de IA", texto: "Use IA com segurança para trabalho e estudo, do zero.", preco: "R$ 19,90", de: "R$ 197", link: "https://pay.kiwify.com.br/RIIAdRk" },
  { id: "automacao-sem-codigo", titulo: "Automação sem código", texto: "Monte automações que economizam horas da sua semana.", preco: "R$ 297", link: "https://pay.kiwify.com.br/iP8KiNj" },
  { id: "conteudo-com-ia", titulo: "Conteúdo com IA", texto: "Produza vídeos e textos em escala, sem perder a sua voz.", preco: "R$ 297", link: "https://pay.kiwify.com.br/PV38L5i" },
];

// Exemplos: troque pelos seus casos reais (cliente, problema, resultado).
export const portfolio = [
  { titulo: "Automação de atendimento", texto: "Exemplo: respostas automáticas para perguntas repetidas de clientes, 24 horas por dia." },
  { titulo: "Conteúdo com IA", texto: "Exemplo: roteiros e artes produzidos em lote, mantendo o tom da marca." },
  { titulo: "Site com IA", texto: "Exemplo: página de vendas feita do zero, pronta para receber pagamentos." },
];

// Promoção de Ano Novo do Curso Básico. O preço tem de ser o mesmo cobrado no link da Kiwify.
export const promocao = { de: "R$ 197", por: "R$ 19,90", cta: "Quero começar 2027 assim" };

// Curso da página #/aulas. LINK_PROMO é placeholder: troque pelo link de checkout da Kiwify.
export const LINK_PROMO = "mailto:thrdxi0@gmail.com?subject=Quero%20a%20promo%C3%A7%C3%A3o%20de%20fim%20de%20ano";
export const cursoPratica = {
  titulo: "Curso de IA na prática",
  texto: "Aulas com passo a passo, mapas mentais e fluxos para Claude, ChatGPT, Figma e Seedance 2.5. Tudo dividido e pronto para aplicar.",
  de: "R$ 82",
  por: "R$ 19,90",
  cta: "Quero a promoção",
  link: LINK_PROMO,
};

export const passos = [
  { n: "01", titulo: "Escolha o curso", texto: "Veja os cursos abaixo e clique em comprar no que faz sentido para você." },
  { n: "02", titulo: "Pague do seu jeito", texto: "Pagamento seguro pela Kiwify: cartão, Pix, boleto ou Apple Pay." },
  { n: "03", titulo: "Entre e estude", texto: "O acesso chega por e-mail. Aulas e e-book ficam na área de membros." },
];
