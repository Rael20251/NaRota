import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { encerrarVaga } from "@/lib/contas";

const Esquema = z.object({ id: z.string().uuid() });

/** Encerra uma vaga da conta (sai de "Procuro trabalho" e libera para publicar outra). */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const ok = await encerrarVaga(a.conta.id, c.dados.id);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Vaga não encontrada." }, { status: 404 });
  } catch (e) {
    return responderErro("vaga", e);
  }
}
