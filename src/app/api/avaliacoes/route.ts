import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { enviarAvaliacao, obterPedido, papelAvaliado, podeAvaliar } from "@/lib/repo";

const Esquema = z.object({
  site: z.string().optional(),
  pedidoId: z.string().max(64),
  token: z.string().max(64).optional(),
  nota: z.number().int().min(1).max(5),
  criterios: z.array(z.string().max(40)).max(8).default([]),
  comentario: z.string().max(1000).default(""),
});

export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ ok: true }, { status: 201 });
  if (!(await dentroDoLimite(`avaliacoes:${chaveIp(req)}`, 10, 60))) return NextResponse.json({ erro: "Muitas avaliações deste aparelho. Tente mais tarde." }, { status: 429 });
  try {
    // Quem avalia e quem é avaliado vêm do servidor (link do contato ou token do WhatsApp).
    const pedido = await obterPedido(c.dados.pedidoId, c.dados.token);
    if (!pedido) return NextResponse.json({ erro: "Contato não encontrado." }, { status: 404 });
    const papel = papelAvaliado(pedido);
    if (!(await podeAvaliar(pedido))) {
      return NextResponse.json({ erro: "Primeiro confirme que o serviço fechou. Depois você pode avaliar." }, { status: 409 });
    }
    // Quem avalia o profissional é o cliente, e vice-versa. O nome de quem avalia não é publicado.
    const autor = papel === "profissional" ? "Cliente pelo NaRota" : "Profissional pelo NaRota";
    const { token: _token, ...dados } = c.dados;
    await enviarAvaliacao({ ...dados, papel, autor, comentario: c.dados.comentario.trim() });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return falhaInterna("avaliacoes", e);
  }
}
