// Cria o pagamento no Mercado Pago (Checkout Pro) para o aluno logado.
// O Access Token fica só aqui no servidor.
import { PRODUTOS, SITE_URL, exigir, usuarioDoToken } from "./_lib.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ erro: "use POST" });
  try {
    const usuario = await usuarioDoToken(req.headers.authorization);
    if (!usuario) return res.status(401).json({ erro: "entre na sua conta para comprar" });

    const corpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const produtoId = String(corpo.produto || "");
    const produto = PRODUTOS[produtoId];
    if (!produto) return res.status(400).json({ erro: "produto desconhecido" });

    const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: `Bearer ${exigir("MP_ACCESS_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ id: produtoId, title: produto.titulo, quantity: 1, unit_price: produto.preco, currency_id: "BRL" }],
        payer: { email: usuario.email },
        external_reference: `${usuario.id}|${produtoId}`,
        notification_url: `${SITE_URL}/api/mp-webhook`,
        back_urls: { success: `${SITE_URL}/#/membros?pago=1`, pending: `${SITE_URL}/#/membros?pendente=1`, failure: `${SITE_URL}/#/membros?erro=1` },
        auto_return: "approved",
        statement_descriptor: "THRDXI",
      }),
    });
    if (!r.ok) {
      console.error("Mercado Pago recusou a preferência", r.status, await r.text());
      return res.status(502).json({ erro: "não foi possível abrir o pagamento agora" });
    }
    const pref = (await r.json()) as { init_point: string };
    return res.status(200).json({ url: pref.init_point });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: "erro no servidor" });
  }
}
