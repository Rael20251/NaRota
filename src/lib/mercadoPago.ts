import "server-only";
import { urlDoSite } from "./avisar";
import { db } from "./repo";

/** Conversa com o Mercado Pago: criar uma cobrança Pix e consultar um pagamento. Usado pelos destaques e pelas lojas parceiras. */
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

export type PagamentoMP = {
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

/** Cria a cobrança Pix (vale 1 hora) e devolve as colunas prontas para salvar. */
export async function cobrarPix(d: { referencia: string; idempotencia: string; valorCentavos: number; descricao: string; email: string }) {
  const pg = await mp<PagamentoMP>("/v1/payments", {
    method: "POST",
    idempotencia: d.idempotencia,
    body: JSON.stringify({
      transaction_amount: d.valorCentavos / 100,
      description: d.descricao,
      payment_method_id: "pix",
      external_reference: d.referencia,
      notification_url: `${urlDoSite()}/api/pagamentos/mercadopago`,
      date_of_expiration: dataMP(new Date(Date.now() + 60 * 60 * 1000)),
      payer: { email: d.email },
    }),
  });
  const pix = pg.point_of_interaction?.transaction_data;
  return {
    provedor_id: String(pg.id),
    pix_copia_cola: pix?.qr_code ?? null,
    pix_qr_base64: pix?.qr_code_base64 ?? null,
    pix_expira_em: pg.date_of_expiration ?? null,
  };
}

export const consultarPagamento = (provedorId: string) => mp<PagamentoMP>(`/v1/payments/${provedorId}`);

/** O que o status do Mercado Pago significa para nós. null = ainda esperando. */
export function desfecho(status: string): "pago" | "cancelado" | "reembolsado" | null {
  if (status === "approved") return "pago";
  if (["cancelled", "rejected", "expired"].includes(status)) return "cancelado";
  if (["refunded", "charged_back"].includes(status)) return "reembolsado";
  return null;
}
