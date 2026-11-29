import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { excluirAnuncio } from "@/lib/contas";

const Esquema = z.object({ id: z.string().uuid() });

/** Exclui o anúncio da conta (libera a vaga do plano grátis). */
export async function DELETE(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const ok = await excluirAnuncio(a.conta.id, c.dados.id);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Anúncio não encontrado." }, { status: 404 });
  } catch (e) {
    return responderErro("anuncio", e);
  }
}
