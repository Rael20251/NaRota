import { cookies } from "next/headers";
import { registrarAceite } from "@/lib/aceites";
import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { sessaoAtual } from "@/lib/auth";
import { avisarEquipe } from "@/lib/avisar";
import { categorias, nomeCategoria, nomeRegiao, regioes } from "@/lib/catalogo";
import { contaDaSessao } from "@/lib/contas";
import { criarIndicacao } from "@/lib/indicarProfissional";
import { normalizarTelefone } from "@/lib/repo";
import { COOKIE_ORIGEM } from "@/middleware";

const Esquema = z.object({
  nome: z.string().trim().min(2, "Escreva o nome do profissional.").max(60),
  telefone: z.string().max(30),
  categoria: z.string().refine((c) => categorias.some((x) => x.slug === c), "Escolha o que ele faz."),
  regiao: z.string().refine((r) => !r || regioes.some((x) => x.slug === r)).optional(),
  motivo: z.string().trim().max(300).optional(),
  quemIndicou: z.string().trim().min(2, "Escreva seu nome.").max(60),
  publicar: z.boolean().optional(),
  site: z.string().optional(),
});

/** Indicação de um profissional de confiança: a equipe convida ele pelo WhatsApp. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ ok: true }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o WhatsApp do profissional, com DDD." }, { status: 400 });
  if (!(await dentroDoLimite(`indicar:${chaveIp(req)}`, 10, 24 * 60))) {
    return NextResponse.json({ erro: "Você já fez muitas indicações hoje. Obrigado! Tente de novo amanhã." }, { status: 429 });
  }
  try {
    const sessao = await sessaoAtual();
    const conta = sessao ? await contaDaSessao(sessao).catch(() => null) : null;
    const motorista = (await cookies()).get(COOKIE_ORIGEM)?.value;
    const r = await criarIndicacao({ ...c.dados, telefone, usuarioId: conta?.id, motorista });
    after(() => registrarAceite(req.headers, { contexto: "indicacao", usuarioId: conta?.id }));
    if (r.situacao === "nova") {
      await avisarEquipe(`indicação: ${nomeCategoria(c.dados.categoria).toLowerCase()}`, [
        `${c.dados.quemIndicou} indicou ${c.dados.nome} (${nomeCategoria(c.dados.categoria)}${c.dados.regiao ? `, ${nomeRegiao(c.dados.regiao)}` : ""}).`,
        c.dados.motivo ? `"${c.dados.motivo}"` : "",
        "Convide pelo WhatsApp: a lista está no /admin, em Profissionais indicados.",
      ]);
    }
    return NextResponse.json({ ok: true, situacao: r.situacao, perfilId: r.perfilId ?? null }, { status: 201 });
  } catch (e) {
    return falhaInterna("indicar", e);
  }
}
