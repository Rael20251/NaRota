import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { salvarAvisos } from "@/lib/contas";

const Esquema = z.object({ avisos: z.boolean() });

/** Liga ou desliga os avisos por e-mail e WhatsApp da conta. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    await salvarAvisos(a.conta.id, c.dados.avisos);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responderErro("avisos", e);
  }
}
