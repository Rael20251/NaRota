import { NextResponse, type NextRequest } from "next/server";
import { rodarLembretes } from "@/lib/lembretes";
import { limparFotosOrfas } from "@/lib/limpeza";
import { enviarPerguntasFechou, whatsappAtivo } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Rodado todo dia às 10h de Brasília pela Vercel (vercel.json). Só aceita a chamada com o CRON_SECRET.
 * Faz o "Fechou?" pelo WhatsApp e os lembretes (véspera, comparecimento, avaliar, destaque, anúncio parado, resumo semanal)
 * e apaga fotos órfãs do bucket público.
 */
export async function GET(req: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get("authorization") !== `Bearer ${segredo}`) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  const resultado: Record<string, unknown> = {};
  try {
    resultado.fechou = whatsappAtivo() ? await enviarPerguntasFechou() : "WhatsApp não configurado";
  } catch (e) {
    console.error("[cron fechou]", e);
    resultado.fechou = "falhou";
  }
  resultado.lembretes = await rodarLembretes();
  try {
    resultado.fotos_orfas = await limparFotosOrfas();
  } catch (e) {
    console.error("[cron fotos órfãs]", e);
    resultado.fotos_orfas = "falhou";
  }
  return NextResponse.json({ ok: true, ...resultado });
}
