import { NextResponse, type NextRequest } from "next/server";
import { exigirConta, responderErro } from "@/lib/api";
import { dadosDaConta } from "@/lib/contas";

/** Baixar meus dados (JSON). */
export async function GET(req: NextRequest) {
  const a = await exigirConta(req);
  if (a.erro) return a.erro;
  try {
    const dados = await dadosDaConta(a.conta.id);
    return new NextResponse(JSON.stringify(dados, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="meus-dados-narota.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return responderErro("conta/dados", e);
  }
}
