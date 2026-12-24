import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cobrarPix, consultarPagamento, desfecho, type PagamentoMP } from "./mercadoPago";
import { db } from "./repo";

/**
 * Mensalidade da loja parceira por Pix. Avulsa: cada pagamento soma 30 dias, nada renova sozinho.
 * O valor vem do cadastro da loja (servidor) e os dias só entram quando o Mercado Pago confirma.
 */
export const REF_LOJA = "loja:";

type LojaParaCobrar = { id: string; nome: string; precoCentavos: number };

export async function cobrarLoja(loja: LojaParaCobrar, email: string) {
  const s = db()!;
  const novo = await s.from("lojas_pagamentos").insert({ loja_id: loja.id, valor_centavos: loja.precoCentavos }).select("id").single();
  if (novo.error) throw new Error(`cobrar loja: ${novo.error.message}`);
  const id = novo.data.id as string;
  const pix = await cobrarPix({
    referencia: `${REF_LOJA}${id}`,
    idempotencia: id,
    valorCentavos: loja.precoCentavos,
    descricao: `NaRota · Loja parceira · ${loja.nome}`,
    email,
  });
  const up = await s.from("lojas_pagamentos").update(pix).eq("id", id);
  if (up.error) throw new Error(`salvar pix da loja: ${up.error.message}`);
  return id;
}

export type PagamentoLoja = {
  id: string;
  valorCentavos: number;
  pagamento: "pendente" | "pago" | "cancelado" | "reembolsado";
  inicio: string | null;
  fim: string | null;
  pixCopiaCola: string | null;
  pixQrBase64: string | null;
  pixExpiraEm: string | null;
};

/** O pagamento só abre para quem tem o link da loja (token). */
export async function pagamentoDaLoja(token: string, id: string): Promise<PagamentoLoja | null> {
  const s = db();
  if (!s || ![token, id].every((x) => /^[0-9a-f-]{36}$/i.test(x))) return null;
  const { data, error } = await s
    .from("lojas_pagamentos")
    .select("id, valor_centavos, pagamento, inicio, fim, pix_copia_cola, pix_qr_base64, pix_expira_em, provedor_id, lojas!inner(token)")
    .eq("id", id)
    .eq("lojas.token", token)
    .maybeSingle();
  if (error) throw new Error(`pagamento da loja: ${error.message}`);
  if (!data) return null;
  return {
    id: data.id,
    valorCentavos: data.valor_centavos,
    pagamento: data.pagamento,
    inicio: data.inicio,
    fim: data.fim,
    pixCopiaCola: data.pix_copia_cola,
    pixQrBase64: data.pix_qr_base64,
    pixExpiraEm: data.pix_expira_em,
  };
}

/** Consulta o Mercado Pago de novo (página do pagamento aberta), para não depender só da notificação. */
export async function conferirPagamentoLoja(token: string, id: string) {
  const p = await pagamentoDaLoja(token, id);
  if (!p || p.pagamento !== "pendente") return p;
  const s = db()!;
  const { data } = await s.from("lojas_pagamentos").select("provedor_id").eq("id", id).maybeSingle();
  if (!data?.provedor_id) return p;
  await aplicarPagamentoLoja(s, await consultarPagamento(data.provedor_id as string));
  return pagamentoDaLoja(token, id);
}

/** Aplica o resultado de um pagamento já consultado no Mercado Pago. Tem de ser exatamente a cobrança criada, com o valor certo. */
export async function aplicarPagamentoLoja(s: SupabaseClient, pg: PagamentoMP) {
  const id = pg.external_reference?.slice(REF_LOJA.length) ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data: p, error } = await s.from("lojas_pagamentos").select("id, valor_centavos, provedor_id").eq("id", id).maybeSingle();
  if (error) throw new Error(`aplicar pagamento da loja: ${error.message}`);
  if (!p || p.provedor_id !== String(pg.id) || Math.round(pg.transaction_amount * 100) !== p.valor_centavos) return null;
  if (pg.currency_id && pg.currency_id !== "BRL") return null;
  const fim = desfecho(pg.status);
  const r =
    fim === "pago" ? await s.rpc("ativar_pagamento_loja", { p_id: id })
    : fim === "reembolsado" ? await s.rpc("estornar_pagamento_loja", { p_id: id })
    : fim === "cancelado" ? await s.from("lojas_pagamentos").update({ pagamento: "cancelado" }).eq("id", id).eq("pagamento", "pendente")
    : null;
  if (r?.error) throw new Error(`pagamento da loja: ${r.error.message}`);
  return pg.status;
}
