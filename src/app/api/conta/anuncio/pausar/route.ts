import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { pausarAnuncio } from "@/lib/contas";

const Esquema = z.object({ id: z.string().uuid(), pausado: z.boolean() });

/** Pausa ou volta o anúncio (férias, agenda cheia). O anúncio continua no ar, com o aviso de pausa. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const ok = await pausarAnuncio(a.conta.id, c.dados.id, c.dados.pausado);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Anúncio não encontrado." }, { status: 404 });
  } catch (e) {
    return responderErro("pausar", e);
  }
}
