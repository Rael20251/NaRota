import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { COOKIE_ORIGEM } from "@/middleware";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { alvoDoDestaque, criarCobranca, DestaqueLotado, pixAtivo, planos } from "@/lib/pagamentos";

const Esquema = z.object({
  produto: z.enum(["perfil_7d", "perfil_30d", "vaga"]),
  alvoId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(120),
});

/** Gera a cobrança Pix de um destaque. O valor vem do servidor. */
export async function POST(req: NextRequest) {
  if (!pixAtivo()) return NextResponse.json({ erro: "O pagamento por Pix ainda não está disponível." }, { status: 503 });
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!(await dentroDoLimite(`pix:${chaveIp(req)}`, 10, 60))) {
    return NextResponse.json({ erro: "Muitas cobranças seguidas. Espere um pouco." }, { status: 429 });
  }
  try {
    const alvo = await alvoDoDestaque(planos[c.dados.produto].alvo, c.dados.alvoId);
    if (!alvo) return NextResponse.json({ erro: "Anúncio não encontrado para este destaque." }, { status: 404 });
    const id = await criarCobranca({ produto: c.dados.produto, alvo, email: c.dados.email, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof DestaqueLotado) {
      return NextResponse.json({ erro: "As 3 vagas do topo já estão ocupadas nas suas regiões. Nada foi cobrado." }, { status: 409 });
    }
    return falhaInterna("destaques", e);
  }
}
