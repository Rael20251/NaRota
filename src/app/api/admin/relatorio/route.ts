import { NextResponse, type NextRequest } from "next/server";
import { falhaInterna } from "@/lib/api";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { hojeBrasilia } from "@/lib/dias";
import { lerPeriodo, montarRelatorio, relatorioCsv } from "@/lib/relatorio";
import { dadosRelatorio, relatorioDemonstracao } from "@/lib/relatorioBanco";

/** Planilha do relatório (CSV). Protegida pela senha do /admin no middleware e conferida de novo aqui. */
export async function GET(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const q = req.nextUrl.searchParams;
  const periodo = lerPeriodo(hojeBrasilia(), { periodo: q.get("periodo") ?? undefined, de: q.get("de") ?? undefined, ate: q.get("ate") ?? undefined });
  try {
    const dados = (await dadosRelatorio(periodo)) ?? relatorioDemonstracao();
    return new NextResponse(relatorioCsv(montarRelatorio(dados), periodo), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="narota-relatorio-${periodo.de}-a-${periodo.ate}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return falhaInterna("relatorio", e);
  }
}
