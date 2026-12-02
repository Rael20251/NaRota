import { NextResponse } from "next/server";
import { db } from "@/lib/repo";

export const dynamic = "force-dynamic";

/**
 * Saúde do site, para o UptimeRobot (ou outro monitor) checar a cada 5 minutos.
 * Responde 200 quando o site e o banco respondem; 503 quando o banco falha.
 * Não mostra nenhum dado: só "ok" e quanto tempo o banco levou.
 */
export async function GET() {
  const s = db();
  if (!s) return NextResponse.json({ ok: true, banco: "demonstracao" }, { headers: { "Cache-Control": "no-store" } });
  const inicio = Date.now();
  try {
    const { error } = await s.from("categorias").select("id", { head: true, count: "exact" }).limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true, banco: "ok", ms: Date.now() - inicio }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, banco: "falhou" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
