import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { regioes } from "@/lib/catalogo";
import { OFERTA_LOJA, ramoValido } from "@/lib/lojas";
import { registrarInteresse } from "@/lib/lojasBanco";
import { normalizarTelefone } from "@/lib/repo";
import { COOKIE_FONTE } from "@/middleware";

const Esquema = z.object({
  nome: z.string().trim().min(2).max(60),
  responsavel: z.string().trim().min(2).max(60),
  telefone: z.string().max(30),
  ramo: z.string().refine(ramoValido, "Escolha o que a loja vende."),
  regioes: z.array(z.string().refine((r) => regioes.some((x) => x.slug === r))).min(1).max(OFERTA_LOJA.maxRegioes),
  site: z.string().optional(),
});

/** Interesse de uma loja em ser parceira. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ ok: true }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o WhatsApp, com DDD." }, { status: 400 });
  if (!(await dentroDoLimite(`loja:${chaveIp(req)}`, 5, 24 * 60))) {
    return NextResponse.json({ erro: "Já recebemos vários pedidos daqui hoje. Tente de novo amanhã." }, { status: 429 });
  }
  try {
    const { nome, responsavel, ramo } = c.dados;
    await registrarInteresse({ nome, responsavel, ramo, telefone, regioes: [...new Set(c.dados.regioes)], origem: (await cookies()).get(COOKIE_FONTE)?.value });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return falhaInterna("lojas", e);
  }
}
