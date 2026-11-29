import { NextResponse, type NextRequest } from "next/server";
import { situacaoDestaque, sincronizarDestaque } from "@/lib/pagamentos";

/** Situação do pagamento (a página do pedido consulta enquanto espera). Confere no Mercado Pago se ainda está pendente. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await sincronizarDestaque(id);
  } catch (e) {
    console.error("[destaques/status]", e);
  }
  const d = await situacaoDestaque(id);
  if (!d) return NextResponse.json({ erro: "Pedido não encontrado." }, { status: 404 });
  return NextResponse.json({ pagamento: d.pagamento, inicio: d.inicio, fim: d.fim }, { headers: { "Cache-Control": "no-store" } });
}
