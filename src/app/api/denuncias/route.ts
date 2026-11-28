import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { enviarDenuncia } from "@/lib/repo";

const Esquema = z.object({
  alvoTipo: z.enum(["perfil", "oportunidade", "avaliacao", "outro"]),
  alvoId: z.string().max(64).optional(),
  motivo: z.string().min(2).max(80),
  detalhe: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    await enviarDenuncia(c.dados);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return falhaInterna("denuncias", e);
  }
}
