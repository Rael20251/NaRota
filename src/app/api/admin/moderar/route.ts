import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { moderar } from "@/lib/repo";

// Protegida pela senha do /admin no middleware.
const Esquema = z.object({
  tipo: z.enum(["perfil", "vaga", "avaliacao", "denuncia", "motorista"]),
  id: z.string().uuid(),
  aprovar: z.boolean(),
});

export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    await moderar(c.dados.tipo, c.dados.id, c.dados.aprovar);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("moderar", e);
  }
}
