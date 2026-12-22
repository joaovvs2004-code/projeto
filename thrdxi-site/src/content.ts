// Textos e links do site. Troque aqui; a página se atualiza sozinha.
// LINK_* são placeholders: troque pelo link real de compra e da área de membros.
export const LINK_COMPRA = "#";
// Área de membros do próprio site: o aluno entra com o e-mail e a senha da conta.
export const LINK_MEMBROS = "#/membros";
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

// Acesso Total: pagamento único por 30 dias ou por 1 ano (sem renovação automática).
export const assinatura = { titulo: "THRDXI Acesso Total", texto: "Todos os cursos. Escolha 30 dias ou 1 ano de acesso, sem renovação automática.", mensal: "R$ 79,90 por 30 dias", anual: "R$ 597 por 1 ano", linkMensal: "#/comprar/acesso-total-mensal", linkAnual: "#/comprar/acesso-total-anual" };

export const cursos: { id: string; titulo: string; texto: string; preco: string; de?: string; link: string }[] = [
  { id: "curso-basico-ia", titulo: "Curso Básico de IA", texto: "Use IA com segurança para trabalho e estudo, do zero.", preco: "R$ 19,90", de: "R$ 197", link: "#/comprar/curso-basico-ia" },
  { id: "automacao-sem-codigo", titulo: "Automação sem código", texto: "Monte automações que economizam horas da sua semana.", preco: "R$ 297", link: "#/comprar/automacao-sem-codigo" },
  { id: "conteudo-com-ia", titulo: "Conteúdo com IA", texto: "Produza vídeos e textos em escala, sem perder a sua voz.", preco: "R$ 297", link: "#/comprar/conteudo-com-ia" },
];

// Exemplos: troque pelos seus casos reais (cliente, problema, resultado).
export const portfolio = [
  { titulo: "Automação de atendimento", texto: "Exemplo: respostas automáticas para perguntas repetidas de clientes, 24 horas por dia." },
  { titulo: "Conteúdo com IA", texto: "Exemplo: roteiros e artes produzidos em lote, mantendo o tom da marca." },
  { titulo: "Site com IA", texto: "Exemplo: página de vendas feita do zero, pronta para receber pagamentos." },
];

// Promoção de Ano Novo do Curso Básico. O preço tem de ser o mesmo de PRODUTOS em api/_lib.ts.
export const promocao = { de: "R$ 197", por: "R$ 19,90", cta: "Quero começar 2027 assim" };

// Curso da página #/aulas: é o conteúdo do Curso Básico de IA.
export const LINK_PROMO = "#/comprar/curso-basico-ia";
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
  { n: "02", titulo: "Pague do seu jeito", texto: "Pagamento seguro pelo Mercado Pago: Pix, cartão ou boleto." },
  { n: "03", titulo: "Entre e estude", texto: "Com o pagamento aprovado, o curso aparece na sua área de membros, aqui no site." },
];

// Nome e preço mostrados na tela de compra. O preço cobrado de verdade vem do servidor (api/_lib.ts).
export const PRODUTOS_VENDA: Record<string, { titulo: string; preco: string }> = {
  "curso-basico-ia": { titulo: "Curso Básico de IA", preco: "R$ 19,90" },
  "automacao-sem-codigo": { titulo: "Automação sem código", preco: "R$ 297" },
  "conteudo-com-ia": { titulo: "Conteúdo com IA", preco: "R$ 297" },
  "acesso-total-mensal": { titulo: "THRDXI Acesso Total, 30 dias", preco: "R$ 79,90" },
  "acesso-total-anual": { titulo: "THRDXI Acesso Total, 1 ano", preco: "R$ 597" },
};
