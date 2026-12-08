import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { liberarConta } from "@/lib/area";

// Protegida pela senha do /admin no middleware e conferida de novo aqui.
const Esquema = z.object({ usuarioId: z.string().uuid(), liberado: z.boolean() });

/** Libera (ou tira a liberação de) uma conta barrada por estar fora do DF e Entorno. */
export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    await liberarConta(c.dados.usuarioId, c.dados.liberado);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("liberar conta", e);
  }
}
