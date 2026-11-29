import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { sessaoAtual } from "@/lib/auth";
import { contaDaSessao } from "@/lib/contas";
import { resumirContatos, resumirPerfis } from "@/lib/historico";

const Esquema = z.object({
  perfis: z.array(z.string().max(64)).max(50).default([]),
  pedidos: z.array(z.string().max(64)).max(50).default([]),
});

/** Dados de "Meus profissionais": favoritos e contatos (do celular e, se logado, da conta). */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (!(await dentroDoLimite(`meus:${chaveIp(req)}`, 60, 10))) return NextResponse.json({ erro: "Espere um pouco." }, { status: 429 });
  try {
    const sessao = await sessaoAtual();
    const conta = sessao ? await contaDaSessao(sessao).catch(() => null) : null;
    const contatos = await resumirContatos(c.dados.pedidos, conta?.id);
    // "Chamar de novo" precisa do perfil de cada contato com profissional.
    const ids = [...new Set([...c.dados.perfis, ...contatos.map((x) => x.perfilId).filter((x): x is string => !!x)])];
    const perfis = await resumirPerfis(ids);
    return NextResponse.json({ perfis, contatos, logado: !!conta });
  } catch (e) {
    return falhaInterna("meus", e);
  }
}
