// Cria o pagamento Checkout Pro. Roda no servidor: o Access Token nunca vai ao navegador.
import { PRODUTOS_MP } from "./products";

export async function criarPreferencia(produtoId: string, siteUrl: string, token: string) {
  const produto = PRODUTOS_MP[produtoId];
  if (!produto) throw new Error("produto desconhecido");

  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ id: produtoId, title: produto.titulo, quantity: 1, unit_price: produto.preco, currency_id: "BRL" }],
      back_urls: { success: `${siteUrl}/obrigado`, pending: `${siteUrl}/pendente`, failure: `${siteUrl}/erro` },
      auto_return: "approved",
      notification_url: `${siteUrl}/api/mp-webhook`,
      external_reference: produtoId,
    }),
  });
  if (!res.ok) throw new Error(`Mercado Pago recusou a preferência: ${res.status}`);
  const data = (await res.json()) as { init_point: string };
  return { url: data.init_point };
}
