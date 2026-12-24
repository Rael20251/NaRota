import { NextResponse, type NextRequest } from "next/server";
import { cronAutorizado } from "@/lib/cron";
import { rodarLembretes } from "@/lib/lembretes";
import { limparAceitesAntigos } from "@/lib/aceites";
import { limparIndicacoesAntigas } from "@/lib/indicarProfissional";
import { vencerVagas } from "@/lib/vagasVencidas";
import { limparFotosOrfas } from "@/lib/limpeza";
import { limparBloqueiosAntigos, limparSugestoesAntigas } from "@/lib/area";
import { cuidarDasLojas } from "@/lib/lojasBanco";
import { enviarFechouPorEmail } from "@/lib/fechouEmail";
import { enviarPerguntasFechou, whatsappAtivo } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function fechouPorEmail() {
  try {
    return await enviarFechouPorEmail();
  } catch (e) {
    console.error("[cron fechou e-mail]", e);
    return "falhou";
  }
}

/**
 * Rodado todo dia às 10h de Brasília pela Vercel (vercel.json). Só aceita a chamada com o CRON_SECRET.
 * Faz o "Fechou?" (WhatsApp, e e-mail para quem ele não alcança) e os lembretes (véspera, comparecimento, avaliar, destaque, anúncio parado, resumo semanal)
 * cuida das lojas parceiras (aviso perto do fim) e apaga fotos órfãs do bucket público e indicações de profissionais com mais de 60 dias.
 */
export async function GET(req: NextRequest) {
  if (!cronAutorizado(req.headers.get("authorization"))) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  const resultado: Record<string, unknown> = {};
  // Com o WhatsApp ligado, o e-mail vem antes: a rodada do WhatsApp encerra quem não tem número.
  if (whatsappAtivo()) resultado.fechou_email = await fechouPorEmail();
  try {
    resultado.fechou = whatsappAtivo() ? await enviarPerguntasFechou() : "WhatsApp não configurado";
  } catch (e) {
    console.error("[cron fechou]", e);
    resultado.fechou = "falhou";
  }
  resultado.lembretes = await rodarLembretes();
  if (!whatsappAtivo()) resultado.fechou_email = await fechouPorEmail();
  try {
    resultado.vagas = await vencerVagas();
  } catch (e) {
    console.error("[cron vagas]", e);
    resultado.vagas = "falhou";
  }
  try {
    resultado.fotos_orfas = await limparFotosOrfas();
  } catch (e) {
    console.error("[cron fotos órfãs]", e);
    resultado.fotos_orfas = "falhou";
  }
  try {
    resultado.indicacoes_apagadas = await limparIndicacoesAntigas();
  } catch (e) {
    console.error("[cron indicações]", e);
    resultado.indicacoes_apagadas = "falhou";
  }
  try {
    resultado.bloqueios_area = await limparBloqueiosAntigos();
    resultado.sugestoes_cidade = await limparSugestoesAntigas();
  } catch (e) {
    console.error("[cron bloqueios área]", e);
    resultado.bloqueios_area = "falhou";
  }
  try {
    resultado.aceites = await limparAceitesAntigos();
  } catch (e) {
    console.error("[cron aceites]", e);
    resultado.aceites = "falhou";
  }
  try {
    resultado.lojas = await cuidarDasLojas();
  } catch (e) {
    console.error("[cron lojas]", e);
    resultado.lojas = "falhou";
  }
  return NextResponse.json({ ok: true, ...resultado });
}
