import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { conferirHabilitacao, ErroHabilitacao } from "@/lib/habilitacoes";

// Protegida pela senha do /admin no middleware e conferida de novo aqui.
const Esquema = z.object({ perfilId: z.string().uuid(), oQue: z.enum(["registro", "antecedentes"]) });

/** A equipe marca o registro no conselho ou as certidões como conferidos. */
export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    await conferirHabilitacao(c.dados.perfilId, c.dados.oQue);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHabilitacao) return NextResponse.json({ erro: e.message }, { status: 400 });
    return falhaInterna("conferir habilitação", e);
  }
}
