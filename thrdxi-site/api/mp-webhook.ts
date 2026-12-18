// Recebe a notificação do Mercado Pago e confere a assinatura antes de confiar nela.
import { createHmac, timingSafeEqual } from "node:crypto";

export function assinaturaValida(headers: Record<string, string>, dataId: string, secret: string): boolean {
  const partes = Object.fromEntries((headers["x-signature"] ?? "").split(",").map((p) => p.trim().split("=") as [string, string]));
  const ts = partes["ts"];
  const v1 = partes["v1"];
  if (!ts || !v1) return false;
  const manifesto = `id:${dataId};request-id:${headers["x-request-id"] ?? ""};ts:${ts};`;
  const esperado = createHmac("sha256", secret).update(manifesto).digest("hex");
  const a = Buffer.from(esperado);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function confirmarPagamento(paymentId: string, token: string) {
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`pagamento não encontrado: ${res.status}`);
  const p = (await res.json()) as { status: string; external_reference: string; transaction_amount: number };
  // Liberar o acesso à área de membros ainda é manual (a Kiwify libera só as vendas dela).
  return { aprovado: p.status === "approved", produto: p.external_reference, valor: p.transaction_amount };
}
