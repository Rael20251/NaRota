import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { COOKIE_ORIGEM } from "@/middleware";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { categorias, regioes } from "@/lib/dados";
import { normalizarTelefone, publicarVaga } from "@/lib/repo";

const Esquema = z.object({
  quem: z.string().trim().min(2).max(80),
  telefone: z.string().max(30),
  aceite: z.literal(true),
  titulo: z.string().trim().min(3).max(80),
  categoria: z.enum(categorias.map((c) => c.slug) as [string, ...string[]]),
  regiao: z.enum(regioes.map((r) => r.slug) as [string, ...string[]]),
  quando: z.string().trim().min(2).max(80),
  valor: z.number().int().min(0).max(100000).nullable(),
  unidade: z.string().max(30),
  descricao: z.string().trim().min(10).max(1200),
  requisitos: z.string().trim().max(500).default(""),
});

/** Publicação de diária ou vaga. Entra "em revisão" e aparece em /procuro-trabalho depois de aprovada. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  try {
    const { aceite: _aceite, ...resto } = c.dados;
    const r = await publicarVaga({ ...resto, telefone, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return falhaInterna("vagas", e);
  }
}
