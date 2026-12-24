import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { urlDoSite } from "./avisar";
import { calcularVagas, type Ocupacao, type VagasDestaque } from "./destaque";
import { db, donoDoAlvo, motoristaDaOrigem } from "./repo";

/**
 * Pagamento Pix dos destaques pelo Mercado Pago.
 * - O preço vem daqui (servidor), nunca do navegador.
 * - O destaque só liga quando o servidor consulta o Mercado Pago e o pagamento está "approved".
 * - Notificações repetidas não fazem nada (ativar_destaque é idempotente).
 * Configuração: MERCADOPAGO_ACCESS_TOKEN e MERCADOPAGO_WEBHOOK_SECRET.
 */

export type Produto = "perfil_7d" | "perfil_30d" | "vaga";

export const planos: Record<Produto, { nome: string; valorCentavos: number; dias: number; alvo: "perfil" | "vaga"; detalhe: string }> = {
  perfil_7d: { nome: "Destaque 7 dias", valorCentavos: 490, dias: 7, alvo: "perfil", detalhe: "7 dias" },
  perfil_30d: { nome: "Destaque 30 dias", valorCentavos: 1490, dias: 30, alvo: "perfil", detalhe: "30 dias" },
  vaga: { nome: "Vaga em destaque", valorCentavos: 1990, dias: 15, alvo: "vaga", detalhe: "até 15 dias ou até a vaga ser preenchida" },
};

export const ehProduto = (p: unknown): p is Produto => typeof p === "string" && p in planos;
export const pixAtivo = () => !!(process.env.MERCADOPAGO_ACCESS_TOKEN && db());

const API = "https://api.mercadopago.com";

async function mp<T>(caminho: string, init?: RequestInit & { idempotencia?: string }): Promise<T> {
  const r = await fetch(`${API}${caminho}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...(init?.idempotencia ? { "X-Idempotency-Key": init.idempotencia } : {}),
    },
    cache: "no-store",
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`mercadopago ${caminho}: ${r.status} ${JSON.stringify(corpo).slice(0, 300)}`);
  return corpo as T;
}

type PagamentoMP = {
  id: number;
  status: string;
  transaction_amount: number;
  currency_id?: string;
  external_reference: string | null;
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } };
  date_of_expiration?: string | null;
};

/** Data no formato do Mercado Pago, no horário de Brasília (ex.: 2026-11-29T13:00:00.000-03:00). */
export function dataMP(d: Date) {
  return new Date(d.getTime() - 3 * 3600 * 1000).toISOString().replace("Z", "-03:00");
}

export type AlvoDestaque = { tipo: "perfil" | "vaga"; id: string; titulo: string };

/** Perfil ou vaga que pode receber destaque (publicado ou ainda em revisão). */
export async function alvoDoDestaque(tipo: "perfil" | "vaga", id: string): Promise<AlvoDestaque | null> {
  const s = db();
  if (!s || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (tipo === "perfil") {
    const { data } = await s.from("vw_perfis").select("id, nome, titulo, status").eq("id", id).in("status", ["publicado", "em_revisao"]).maybeSingle();
    return data ? { tipo, id, titulo: `${data.nome} · ${data.titulo}` } : null;
  }
  const { data } = await s.from("vw_oportunidades").select("id, titulo, status").eq("id", id).in("status", ["aberta", "em_revisao"]).maybeSingle();
  return data ? { tipo, id, titulo: data.titulo } : null;
}

/** Onde ainda há vaga no topo para este anúncio (até 3 por profissão e região). */
export async function vagasDoDestaque(perfilId: string): Promise<VagasDestaque> {
  const s = db()!;
  const [p, o] = await Promise.all([
    s.from("vw_perfis").select("regioes").eq("id", perfilId).single(),
    s.rpc("ocupacao_destaque", { p_perfil: perfilId }),
  ]);
  if (p.error || o.error) throw new Error(`vagas do destaque: ${(p.error ?? o.error)!.message}`);
  return calcularVagas((p.data.regioes as string[]) ?? [], (o.data as Ocupacao[]) ?? []);
}

/** Nenhuma região do anúncio tem vaga no topo. */
export class DestaqueLotado extends Error {}

/** Regiões com vaga (conferidas de novo na hora de cobrar) e a profissão do anúncio: é onde o destaque vai valer. */
async function ondeVale(perfilId: string) {
  const { livres } = await vagasDoDestaque(perfilId);
  if (!livres.length) throw new DestaqueLotado("destaque lotado");
  const s = db()!;
  const [r, p] = await Promise.all([
    s.from("regioes").select("id").in("slug", livres),
    s.from("perfis").select("categoria_id").eq("id", perfilId).single(),
  ]);
  if (r.error || p.error) throw new Error(`regiões do destaque: ${(r.error ?? p.error)!.message}`);
  return { regioes: r.data.map((x) => x.id as number), categoria_id: p.data.categoria_id as number };
}

/**
 * Cria o destaque "pendente" e a cobrança Pix. Devolve o id do destaque.
 * Pix ainda não pago não segura a vaga (senão daria para travar o topo sem pagar): se duas pessoas
 * pagarem a última vaga ao mesmo tempo, as duas valem.
 */
export async function criarCobranca(d: { produto: Produto; alvo: AlvoDestaque; email: string; motorista?: string; usuarioId?: string | null }) {
  const s = db()!;
  const plano = planos[d.produto];
  const onde = d.alvo.tipo === "perfil" ? await ondeVale(d.alvo.id) : {};
  // O motorista não ganha comissão pelo destaque do próprio anúncio.
  const motorista = await motoristaDaOrigem(s, d.motorista, [d.usuarioId, await donoDoAlvo(s, d.alvo.tipo, d.alvo.id)]);
  const novo = await s
    .from("destaques")
    .insert({
      produto: d.produto,
      valor_centavos: plano.valorCentavos,
      ...onde,
      perfil_id: d.alvo.tipo === "perfil" ? d.alvo.id : null,
      oportunidade_id: d.alvo.tipo === "vaga" ? d.alvo.id : null,
      email: d.email,
      motorista_id: motorista?.id ?? null,
    })
    .select("id")
    .single();
  if (novo.error) throw new Error(`criar destaque: ${novo.error.message}`);
  const id = novo.data.id as string;
  const pg = await mp<PagamentoMP>("/v1/payments", {
    method: "POST",
    idempotencia: id,
    body: JSON.stringify({
      transaction_amount: plano.valorCentavos / 100,
      description: `NaRota · ${plano.nome}`,
      payment_method_id: "pix",
      external_reference: id,
      notification_url: `${urlDoSite()}/api/pagamentos/mercadopago`,
      date_of_expiration: dataMP(new Date(Date.now() + 60 * 60 * 1000)),
      payer: { email: d.email },
    }),
  });
  const pix = pg.point_of_interaction?.transaction_data;
  const up = await s
    .from("destaques")
    .update({
      provedor_id: String(pg.id),
      pix_copia_cola: pix?.qr_code ?? null,
      pix_qr_base64: pix?.qr_code_base64 ?? null,
      pix_expira_em: pg.date_of_expiration ?? null,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", id);
  if (up.error) throw new Error(`salvar pix: ${up.error.message}`);
  return id;
}

export type SituacaoDestaque = {
  id: string;
  produto: Produto;
  valorCentavos: number;
  pagamento: "pendente" | "pago" | "cancelado" | "reembolsado";
  inicio: string | null;
  fim: string | null;
  pixCopiaCola: string | null;
  pixQrBase64: string | null;
  pixExpiraEm: string | null;
  alvo: { tipo: "perfil" | "vaga"; id: string } | null;
};

export async function situacaoDestaque(id: string): Promise<SituacaoDestaque | null> {
  const s = db();
  if (!s || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await s
    .from("destaques")
    .select("id, produto, valor_centavos, pagamento, inicio, fim, pix_copia_cola, pix_qr_base64, pix_expira_em, perfil_id, oportunidade_id")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    produto: data.produto,
    valorCentavos: data.valor_centavos,
    pagamento: data.pagamento,
    inicio: data.inicio,
    fim: data.fim,
    pixCopiaCola: data.pix_copia_cola,
    pixQrBase64: data.pix_qr_base64,
    pixExpiraEm: data.pix_expira_em,
    alvo: data.perfil_id ? { tipo: "perfil", id: data.perfil_id } : data.oportunidade_id ? { tipo: "vaga", id: data.oportunidade_id } : null,
  };
}

/**
 * Consulta o pagamento no Mercado Pago e atualiza o destaque.
 * Única porta de entrada para ligar um destaque: usada pela notificação e pela página do pedido.
 */
export async function sincronizarPagamento(provedorId: string) {
  const s = db();
  if (!s || !process.env.MERCADOPAGO_ACCESS_TOKEN || !/^\d{1,20}$/.test(provedorId)) return null;
  const pg = await mp<PagamentoMP>(`/v1/payments/${provedorId}`);
  if (!pg.external_reference) return null;
  const { data: d } = await s
    .from("destaques")
    .select("id, valor_centavos, pagamento, provedor_id")
    .eq("id", pg.external_reference)
    .maybeSingle();
  // O pagamento tem de ser exatamente o que criamos, com o valor certo.
  if (!d || d.provedor_id !== String(pg.id) || Math.round(pg.transaction_amount * 100) !== d.valor_centavos) return null;
  if (pg.currency_id && pg.currency_id !== "BRL") return null;
  if (pg.status === "approved") {
    await s.rpc("ativar_destaque", { p_id: d.id });
  } else if (["cancelled", "rejected", "expired"].includes(pg.status)) {
    await s.from("destaques").update({ pagamento: "cancelado", atualizado_em: new Date().toISOString() }).eq("id", d.id).eq("pagamento", "pendente");
  } else if (["refunded", "charged_back"].includes(pg.status)) {
    await s
      .from("destaques")
      .update({ pagamento: "reembolsado", fim: new Date().toISOString(), atualizado_em: new Date().toISOString() })
      .eq("id", d.id)
      .eq("pagamento", "pago");
  }
  return pg.status;
}

/** Sincroniza pelo id do destaque (página do pedido consultando o status). */
export async function sincronizarDestaque(id: string) {
  const s = db();
  if (!s) return;
  const { data } = await s.from("destaques").select("provedor_id, pagamento").eq("id", id).maybeSingle();
  if (data?.provedor_id && data.pagamento === "pendente") await sincronizarPagamento(data.provedor_id);
}

/**
 * Confere a assinatura da notificação do Mercado Pago (cabeçalho x-signature).
 * Modelo: "id:{data.id};request-id:{x-request-id};ts:{ts};" com HMAC-SHA256 da chave secreta.
 */
export function assinaturaValida(o: { assinatura: string | null; requestId: string | null; dataId: string; segredo: string }) {
  if (!o.assinatura) return false;
  const partes = Object.fromEntries(o.assinatura.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(o.dataId) ? o.dataId.toLowerCase() : o.dataId;
  const modelo = `id:${id};${o.requestId ? `request-id:${o.requestId};` : ""}ts:${partes.ts};`;
  const esperado = createHmac("sha256", o.segredo).update(modelo).digest("hex");
  const a = Buffer.from(esperado);
  const b = Buffer.from(partes.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
