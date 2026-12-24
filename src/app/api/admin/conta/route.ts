import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { mudarBloqueio } from "@/lib/moderacao";
import { ErroCodigo } from "@/lib/repo";

// Protegida pela senha do /admin no middleware e conferida de novo aqui.
const Esquema = z
  .object({ usuarioId: z.string().uuid(), bloquear: z.boolean(), motivo: z.string().trim().max(300).default("") })
  .refine((d) => !d.bloquear || d.motivo.length >= 3, { message: "Escreva o motivo do bloqueio.", path: ["motivo"] });

/** Bloqueia ou desbloqueia uma conta. */
export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    await mudarBloqueio(c.dados.usuarioId, c.dados.bloquear, c.dados.motivo);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ErroCodigo) return NextResponse.json({ erro: e.message }, { status: 400 });
    return falhaInterna("bloquear conta", e);
  }
}
