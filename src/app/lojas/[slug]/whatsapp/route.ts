import { NextResponse } from "next/server";
import { contarDepois, lojaPorSlug } from "@/lib/lojasBanco";
import { ehExemplo } from "@/lib/lojas";
import { SITE_URL } from "@/lib/site";

/** Conta o toque e abre o WhatsApp da loja. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const l = await lojaPorSlug((await params).slug);
  if (!l || ehExemplo(l)) return NextResponse.redirect(`${SITE_URL}/lojas`);
  await contarDepois([l.id], "chamada");
  const r = NextResponse.redirect(`https://wa.me/${l.telefone}?text=${encodeURIComponent("Olá! Vi a loja no NaRota.")}`);
  r.headers.set("Cache-Control", "no-store");
  r.headers.set("X-Robots-Tag", "noindex");
  return r;
}
