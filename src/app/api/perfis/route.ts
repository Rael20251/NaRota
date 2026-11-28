import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { COOKIE_ORIGEM } from "@/middleware";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { categorias, dias, regioes } from "@/lib/dados";
import { normalizarTelefone, publicarPerfil } from "@/lib/repo";

const preco = z.number().int().min(0).max(100000).nullable();

const Esquema = z.object({
  nome: z.string().trim().min(2).max(60),
  telefone: z.string().max(30),
  aceite: z.literal(true),
  tipo: z.enum(["servicos", "trabalho"]),
  categoria: z.enum(categorias.map((c) => c.slug) as [string, ...string[]]),
  titulo: z.string().trim().min(3).max(80),
  descricao: z.string().trim().min(10).max(1200),
  servicos: z.array(z.string().trim().min(1).max(40)).max(10),
  regioes: z.array(z.enum(regioes.map((r) => r.slug) as [string, ...string[]])).min(1).max(15),
  dias: z.array(z.enum(dias.map((d) => d.slug) as [string, ...string[]])).max(7),
  precoMin: preco,
  precoMax: preco,
  unidadePreco: z.string().max(30),
  geradoPorIa: z.boolean(),
});

/** Cadastro do profissional. O perfil entra "em revisão" e só aparece na busca depois de aprovado no /admin. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  try {
    const { aceite: _aceite, ...resto } = c.dados;
    const r = await publicarPerfil({ ...resto, telefone, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return falhaInterna("perfis", e);
  }
}
