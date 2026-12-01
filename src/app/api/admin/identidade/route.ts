import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { decidirIdentidade } from "@/lib/identidade";

// Protegida pela senha do /admin no middleware e conferida de novo aqui.
const Esquema = z.object({
  id: z.string().uuid(),
  aprovar: z.boolean(),
  motivo: z.string().trim().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    const ok = await decidirIdentidade(c.dados.id, c.dados.aprovar, c.dados.motivo || undefined);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Este pedido já foi decidido." }, { status: 409 });
  } catch (e) {
    return falhaInterna("decidir identidade", e);
  }
}
