// Recebe o aviso do Mercado Pago, confere a assinatura, busca o pagamento na API
// do Mercado Pago (a fonte da verdade) e libera o acesso quando ele está aprovado.
import { createHmac, timingSafeEqual } from "node:crypto";
import { PRODUTOS, tokenMP, banco, exigir } from "./_lib.js";

function assinaturaValida(xSignature: string, xRequestId: string, dataId: string, segredo: string): boolean {
  const partes = Object.fromEntries(
    xSignature.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    })
  );
  const ts = partes["ts"];
  const v1 = partes["v1"];
  if (!ts || !v1) return false;
  const manifesto = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const esperado = createHmac("sha256", segredo).update(manifesto).digest("hex");
  const a = Buffer.from(esperado);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const corpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const tipo = String(req.query?.type || corpo.type || "");
    // O id que entra na assinatura é o do parâmetro data.id da URL; ids alfanuméricos vão em minúsculas.
    const dataId = String(req.query?.["data.id"] || corpo?.data?.id || "").toLowerCase();
    if (tipo !== "payment" || !dataId) return res.status(200).json({ ignorado: true });

    if (!/^[0-9a-z]{1,40}$/.test(dataId)) return res.status(200).json({ ignorado: "id inválido" });

    // Com a assinatura secreta configurada, o aviso só vale se vier assinado pelo Mercado Pago.
    // Sem ela, o aviso só serve de gatilho: o acesso depende do pagamento lido na API do
    // Mercado Pago com o nosso token, que é a fonte da verdade.
    const segredo = process.env.MP_WEBHOOK_SECRET;
    if (segredo) {
      const ok = assinaturaValida(String(req.headers["x-signature"] || ""), String(req.headers["x-request-id"] || ""), dataId, segredo);
      if (!ok) return res.status(401).json({ erro: "assinatura inválida" });
    }

    const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${tokenMP()}` },
    });
    if (!r.ok) return res.status(502).json({ erro: "pagamento não encontrado" });
    const p = (await r.json()) as { id: number; status: string; external_reference?: string; transaction_amount: number; currency_id: string };

    const [userId, produtoId] = String(p.external_reference || "").split("|");
    const produto = produtoId ? PRODUTOS[produtoId] : undefined;
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!userId || !uuid.test(userId) || !produto) return res.status(200).json({ ignorado: "referência desconhecida" });

    await banco("pagamentos?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ id: String(p.id), user_id: userId, produto_id: produtoId, status: p.status, valor: p.transaction_amount, atualizado_em: new Date().toISOString() }),
    });

    // Só libera se estiver aprovado, em reais e com o valor certo.
    const valorCerto = p.currency_id === "BRL" && Math.abs(p.transaction_amount - produto.preco) < 0.01;
    if (p.status === "approved" && valorCerto) {
      // Acesso vitalício nunca é trocado por um com prazo; prazo novo soma ao que ainda resta.
      const atuais = (await (await banco(`acessos?user_id=eq.${userId}&select=curso_id,expira_em,pagamento_id`)).json()) as { curso_id: string; expira_em: string | null; pagamento_id: string | null }[];
      const linhas = produto.cursos.flatMap((curso_id) => {
        const atual = atuais.find((a) => a.curso_id === curso_id);
        if (atual && atual.pagamento_id === String(p.id)) return []; // aviso repetido do mesmo pagamento
        if (atual && atual.expira_em === null) return []; // já é vitalício
        let expira_em: string | null = null;
        if (produto.dias) {
          const base = Math.max(Date.now(), atual?.expira_em ? Date.parse(atual.expira_em) : 0);
          expira_em = new Date(base + produto.dias * 86400000).toISOString();
        }
        return [{ user_id: userId, curso_id, expira_em, pagamento_id: String(p.id) }];
      });
      if (linhas.length) {
        await banco("acessos?on_conflict=user_id,curso_id", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify(linhas),
        });
      }
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: "erro no servidor" });
  }
}
