// Código só do servidor (Vercel Functions). Nada daqui vai para o navegador.
// Variáveis de ambiente na Vercel:
//   MP_ACCESS_TOKEN            Access Token de produção do Mercado Pago (colado pelo dono)
//   MP_WEBHOOK_SECRET          opcional: assinatura secreta das notificações do Mercado Pago
//   SUPABASE_SERVICE_ROLE_KEY  chave secreta do Supabase; a integração Supabase da Vercel
//                              cria esta variável sozinha ao ligar o banco ao projeto
// Opcionais: SUPABASE_URL e SITE_URL (têm valor padrão abaixo).

export const SUPABASE_URL = process.env.SUPABASE_URL || "https://ykikldiycaykmlhznygr.supabase.co";
export const SUPABASE_PUBLIC_KEY = "sb_publishable_4lxRnoq02nlRr0QNDtBsTw_owzOwe0R";
export const SITE_URL = (process.env.SITE_URL || "https://thrdxi.vercel.app").replace(/\/$/, "");

export function exigir(nome: string): string {
  const v = process.env[nome];
  if (!v) throw new Error(`variável de ambiente ${nome} não configurada`);
  return v;
}

// Preços e o que cada produto libera ficam aqui, no servidor. O navegador só manda o id.
export const PRODUTOS: Record<string, { titulo: string; preco: number; cursos: string[]; dias: number | null }> = {
  "curso-basico-ia": { titulo: "Curso Básico de IA", preco: 19.9, cursos: ["curso-basico-ia"], dias: null },
  "automacao-sem-codigo": { titulo: "Automação sem código", preco: 297, cursos: ["automacao-sem-codigo"], dias: null },
  "conteudo-com-ia": { titulo: "Conteúdo com IA", preco: 297, cursos: ["conteudo-com-ia"], dias: null },
  "acesso-total-mensal": { titulo: "THRDXI Acesso Total (30 dias)", preco: 79.9, cursos: ["curso-basico-ia", "automacao-sem-codigo", "conteudo-com-ia"], dias: 30 },
  "acesso-total-anual": { titulo: "THRDXI Acesso Total (1 ano)", preco: 597, cursos: ["curso-basico-ia", "automacao-sem-codigo", "conteudo-com-ia"], dias: 365 },
};

/** Confere o login do aluno no Supabase a partir do token enviado pelo site. */
export async function usuarioDoToken(authHeader: string | undefined): Promise<{ id: string; email: string } | null> {
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return null;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_PUBLIC_KEY, Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = (await r.json()) as { id?: string; email?: string };
  return u.id && u.email ? { id: u.id, email: u.email } : null;
}

/** Chamada ao banco com a chave secreta (ignora RLS). Só para o servidor. */
export function tokenMP(): string {
  const v = process.env.MP_ACCESS_TOKEN || process.env.MP_ACESS_TOKEN;
  if (!v) throw new Error("variável de ambiente MP_ACCESS_TOKEN não configurada");
  return v;
}

export function chaveSecreta(): string {
  const v = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!v) throw new Error("variável de ambiente SUPABASE_SERVICE_ROLE_KEY não configurada");
  return v;
}

export async function banco(caminho: string, init: RequestInit = {}) {
  const chave = chaveSecreta();
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    ...init,
    headers: { apikey: chave, Authorization: `Bearer ${chave}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error(`banco ${caminho}: ${r.status} ${await r.text()}`);
  return r;
}
