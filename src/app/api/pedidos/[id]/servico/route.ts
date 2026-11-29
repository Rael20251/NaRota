import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { definirDataServico, responderComparecimento, responderPresenca } from "@/lib/presenca";
import { obterPedido } from "@/lib/repo";

// Mesmo modelo do "Fechou?": sem token é quem clicou; com o token do link, a parte dona dele.
const Esquema = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("data"), data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), token: z.string().max(64).optional() }),
  z.object({ acao: z.literal("presenca"), presenca: z.enum(["vou", "nao_vou"]), token: z.string().max(64).optional() }),
  z.object({ acao: z.literal("compareceu"), compareceu: z.boolean(), token: z.string().max(64).optional() }),
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  try {
    const pedido = await obterPedido((await params).id, c.dados.token);
    if (!pedido) return NextResponse.json({ erro: "Contato não encontrado." }, { status: 404 });
    const d = c.dados;
    const ok =
      d.acao === "data"
        ? await definirDataServico(pedido, d.data)
        : d.acao === "presenca"
          ? await responderPresenca(pedido, d.presenca)
          : await responderComparecimento(pedido, d.compareceu);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ erro: "Não deu para salvar esta resposta." }, { status: 409 });
  } catch (e) {
    return falhaInterna("servico", e);
  }
}
