import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { marcarConvidado } from "@/lib/indicarProfissional";

// Protegida pela senha do /admin no middleware e conferida de novo aqui.
const Esquema = z.object({ id: z.string().uuid() });

/** Marca um profissional indicado como já convidado. */
export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    await marcarConvidado(c.dados.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("marcar convidado", e);
  }
}
