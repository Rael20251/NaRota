import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { obterPedido, responderFechou } from "@/lib/repo";

// O papel de quem responde vem do servidor: sem token é quem clicou; com o token do WhatsApp, a parte dona dele.
const Esquema = z.object({
  resposta: z.enum(["fechou", "ainda_nao", "nao_fechou"]),
  token: z.string().max(64).optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    const pedido = await obterPedido((await params).id, c.dados.token);
    if (!pedido || !(await responderFechou(pedido, c.dados.resposta))) return NextResponse.json({ erro: "Contato não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return falhaInterna("fechou", e);
  }
}
