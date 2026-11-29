import { NextResponse, type NextRequest } from "next/server";
import { assinaturaValida, sincronizarPagamento } from "@/lib/pagamentos";

/**
 * Notificação do Mercado Pago. Não confia no conteúdo: confere a assinatura e
 * consulta o pagamento direto no Mercado Pago antes de mudar qualquer coisa.
 * Responde 200 rápido para notificações repetidas ou de outros tipos.
 */
export async function POST(req: NextRequest) {
  const url = req.nextUrl;
  const corpo = (await req.json().catch(() => ({}))) as { type?: string; action?: string; data?: { id?: string | number } };
  const tipo = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? corpo.type ?? "";
  const dataId = String(url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? corpo.data?.id ?? "");
  if (!tipo.startsWith("payment") || !/^\d{1,20}$/.test(dataId)) return NextResponse.json({ ok: true });

  const segredo = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (segredo && !assinaturaValida({ assinatura: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId, segredo })) {
    return NextResponse.json({ erro: "assinatura inválida" }, { status: 401 });
  }
  try {
    await sincronizarPagamento(dataId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[mercadopago]", e);
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    return NextResponse.json({ erro: "falha" }, { status: 500 });
  }
}
