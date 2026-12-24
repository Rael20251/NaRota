import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { lojaPorToken } from "@/lib/lojasBanco";
import { cobrarLoja } from "@/lib/lojasPagamento";
import { pixAtivo } from "@/lib/mercadoPago";

const Esquema = z.object({ token: z.string().uuid(), email: z.string().trim().toLowerCase().email().max(120) });

/** Gera o Pix da mensalidade. O valor vem do cadastro da loja. */
export async function POST(req: NextRequest) {
  if (!pixAtivo()) return NextResponse.json({ erro: "O pagamento por Pix ainda não está disponível." }, { status: 503 });
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!(await dentroDoLimite(`pix:${chaveIp(req)}`, 10, 60))) return NextResponse.json({ erro: "Muitas cobranças seguidas. Espere um pouco." }, { status: 429 });
  try {
    const l = await lojaPorToken(c.dados.token);
    if (!l || l.status !== "ativa") return NextResponse.json({ erro: "Esta loja não está ativa. Fale com a equipe." }, { status: 404 });
    return NextResponse.json({ id: await cobrarLoja(l, c.dados.email) }, { status: 201 });
  } catch (e) {
    return falhaInterna("pagamento da loja", e);
  }
}
