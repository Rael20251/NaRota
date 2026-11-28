import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { responderFechou } from "@/lib/repo";

const Esquema = z.object({
  papel: z.enum(["contratante", "profissional"]),
  resposta: z.enum(["fechou", "ainda_nao", "nao_fechou"]),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    const ok = await responderFechou((await params).id, c.dados.papel, c.dados.resposta);
    if (!ok) return NextResponse.json({ erro: "Contato não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("fechou", e);
  }
}
