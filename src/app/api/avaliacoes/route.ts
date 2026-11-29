import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { enviarAvaliacao, obterPedido, podeAvaliar } from "@/lib/repo";

const Esquema = z.object({
  site: z.string().optional(),
  pedidoId: z.string().max(64),
  papel: z.enum(["profissional", "contratante"]),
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
    if (!(await obterPedido(c.dados.pedidoId))) return NextResponse.json({ erro: "Contato não encontrado." }, { status: 404 });
    if (!(await podeAvaliar(c.dados.pedidoId, c.dados.papel))) {
      return NextResponse.json({ erro: "Primeiro confirme que o serviço fechou. Depois você pode avaliar." }, { status: 409 });
    }
    // Quem avalia o profissional é o cliente, e vice-versa. O nome de quem avalia não é publicado.
    const autor = c.dados.papel === "profissional" ? "Cliente pelo NaRota" : "Profissional pelo NaRota";
    await enviarAvaliacao({ ...c.dados, autor, comentario: c.dados.comentario.trim() });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return falhaInterna("avaliacoes", e);
  }
}
