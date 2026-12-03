import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { barrarForaDaArea } from "@/lib/area";
import { COOKIE_ORIGEM } from "@/middleware";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { sessaoAtual } from "@/lib/auth";
import { contaDaSessao } from "@/lib/contas";
import { criarPedido } from "@/lib/repo";

const Esquema = z
  .object({ perfilId: z.string().max(64).optional(), oportunidadeId: z.string().max(64).optional() })
  .refine((d) => d.perfilId || d.oportunidadeId);

/** Registra o pedido de contato antes de abrir o WhatsApp. É ele que dispara o "Fechou?" 2 dias depois. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const fora = await barrarForaDaArea(req, "contato");
  if (fora) return fora;
  // O número do profissional só é entregue aqui. Limites por aparelho para ninguém juntar números em massa.
  const ip = chaveIp(req);
  if (!(await dentroDoLimite(`pedidos:${ip}`, 15, 60)) || !(await dentroDoLimite(`pedidos-dia:${ip}`, 40, 60 * 24))) {
    return NextResponse.json({ erro: "Muitos contatos seguidos. Espere um pouco." }, { status: 429 });
  }
  try {
    // Logado: o contato entra no histórico da conta ("Quem eu chamei").
    const sessao = await sessaoAtual();
    const conta = sessao ? await contaDaSessao(sessao).catch(() => null) : null;
    const pedido = await criarPedido({ ...c.dados, motorista: req.cookies.get(COOKIE_ORIGEM)?.value, usuarioId: conta?.id });
    if (!pedido) return NextResponse.json({ erro: "Perfil ou oportunidade não encontrado." }, { status: 404 });
    if (!pedido.whatsapp) return NextResponse.json({ erro: "Esse contato não está disponível agora." }, { status: 404 });
    return NextResponse.json({ id: pedido.id, perguntarEm: pedido.perguntarEm, whatsapp: pedido.whatsapp }, { status: 201 });
  } catch (e) {
    return falhaInterna("pedidos", e);
  }
}
