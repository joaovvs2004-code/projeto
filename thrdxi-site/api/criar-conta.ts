// Cria a conta do aluno já confirmada, para ele entrar na hora sem esperar e-mail.
// Usa a chave secreta do Supabase, que fica só no servidor.
import { SUPABASE_URL, chaveSecreta } from "./_lib.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ erro: "use POST" });
  try {
    const corpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const email = String(corpo.email || "").trim().toLowerCase();
    const senha = String(corpo.senha || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return res.status(400).json({ erro: "e-mail inválido" });
    if (senha.length < 8 || senha.length > 72) return res.status(400).json({ erro: "a senha precisa ter de 8 a 72 caracteres" });

    const chave = chaveSecreta();
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: "POST",
      headers: { apikey: chave, Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: senha, email_confirm: true }),
    });
    if (r.ok) return res.status(201).json({ ok: true });
    const txt = await r.text();
    if (r.status === 422 || /already/i.test(txt)) return res.status(409).json({ erro: "já existe uma conta com este e-mail; use Entrar" });
    console.error("criar-conta", r.status, txt);
    return res.status(502).json({ erro: "não foi possível criar a conta agora" });
  } catch (e: any) {
    console.error("criar-conta", e?.message);
    return res.status(500).json({ erro: "não foi possível criar a conta agora" });
  }
}
