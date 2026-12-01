import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { db } from "./repo";

/**
 * Proteções simples contra robôs e abuso:
 * - campo isca ("site"): fica escondido no formulário; só robô preenche.
 * - limite de tentativas por chave (conta ou IP) numa janela de tempo, guardado no banco.
 * O IP nunca é salvo: vira um resumo (hash) que não dá para desfazer.
 */
export const CAMPO_ISCA = "site";

export function caiuNaIsca(corpo: unknown) {
  const v = (corpo as Record<string, unknown> | null)?.[CAMPO_ISCA];
  return typeof v === "string" && v.trim() !== "";
}

export function chaveIp(req: NextRequest) {
  const sal = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-12) ?? "narota";
  return `ip:${createHash("sha256").update(`${sal}:${ipDoPedido(req.headers)}`).digest("hex").slice(0, 24)}`;
}

/**
 * IP de quem fez o pedido. Na Vercel, x-real-ip é posto pela própria Vercel (o visitante não consegue trocar);
 * o primeiro item de x-forwarded-for fica só de reserva.
 */
export function ipDoPedido(h: Pick<Headers, "get">) {
  return h.get("x-real-ip")?.trim() || (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sem-ip";
}

/**
 * true se ainda pode; false se passou do limite. Sem banco (demonstração) deixa passar.
 * Se a checagem falhar, bloqueia: um banco fora do ar não pode virar porta aberta para chutar códigos e senhas.
 */
export async function dentroDoLimite(chave: string, maximo: number, janelaMin: number) {
  const s = db();
  if (!s) return true;
  try {
    const { data, error } = await s.rpc("permitir_tentativa", { p_chave: chave, p_maximo: maximo, p_janela_min: janelaMin });
    if (error) {
      console.error("[antispam]", error.message);
      return false;
    }
    return data !== false;
  } catch (e) {
    console.error("[antispam]", e);
    return false;
  }
}
