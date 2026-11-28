import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ORIGEM } from "@/middleware";
import { criarPedido } from "@/lib/pedidos";
import { oportunidadePorId, perfilPorId } from "@/lib/dados";

export async function POST(req: NextRequest) {
  const corpo = (await req.json().catch(() => ({}))) as { perfilId?: unknown; oportunidadeId?: unknown };
  const perfilId = typeof corpo.perfilId === "string" && perfilPorId(corpo.perfilId) ? corpo.perfilId : undefined;
  const oportunidadeId =
    typeof corpo.oportunidadeId === "string" && oportunidadePorId(corpo.oportunidadeId) ? corpo.oportunidadeId : undefined;
  if (!perfilId && !oportunidadeId) {
    return NextResponse.json({ erro: "Informe um perfil ou uma oportunidade." }, { status: 400 });
  }
  const pedido = criarPedido({ perfilId, oportunidadeId, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
  return NextResponse.json({ id: pedido.id, perguntarEm: pedido.perguntarEm }, { status: 201 });
}
