import { NextResponse, type NextRequest } from "next/server";
import { enviarPerguntasFechou, whatsappAtivo } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/** Rodado todo dia pela Vercel (vercel.json). Só aceita a chamada com o CRON_SECRET. */
export async function GET(req: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get("authorization") !== `Bearer ${segredo}`) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  if (!whatsappAtivo()) return NextResponse.json({ ok: true, enviados: 0, motivo: "WhatsApp não configurado" });
  try {
    return NextResponse.json({ ok: true, ...(await enviarPerguntasFechou()) });
  } catch (e) {
    console.error("[cron fechou]", e);
    return NextResponse.json({ erro: "Falhou." }, { status: 500 });
  }
}
