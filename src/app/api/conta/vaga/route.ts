import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { encerrarVaga } from "@/lib/contas";
import { renovarVaga } from "@/lib/vagasVencidas";

const Esquema = z.object({ id: z.string().uuid(), acao: z.enum(["encerrar", "renovar"]).default("encerrar") });

/** Encerra uma vaga da conta (sai de "Procuro trabalho" e libera para publicar outra) ou renova uma vaga sem data. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    if (c.dados.acao === "renovar") {
      const ok = await renovarVaga(a.conta.id, c.dados.id);
      return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Essa vaga ainda não precisa ser renovada." }, { status: 400 });
    }
    const ok = await encerrarVaga(a.conta.id, c.dados.id);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Vaga não encontrada." }, { status: 404 });
  } catch (e) {
    return responderErro("vaga", e);
  }
}
