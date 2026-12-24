import { NextResponse, type NextRequest } from "next/server";
import { falhaInterna } from "@/lib/api";
import { conferirPagamentoLoja } from "@/lib/lojasPagamento";

/** Situação do Pix da loja, para a página que espera a confirmação. Exige o token da loja. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const p = await conferirPagamentoLoja(req.nextUrl.searchParams.get("token") ?? "", (await params).id);
    if (!p) return NextResponse.json({ erro: "Pagamento não encontrado." }, { status: 404 });
    return NextResponse.json({ pagamento: p.pagamento, inicio: p.inicio, fim: p.fim }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return falhaInterna("situação do pagamento da loja", e);
  }
}
