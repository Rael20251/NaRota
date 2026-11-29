import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { COOKIE_ORIGEM } from "@/middleware";
import { exigirConta, lerCorpo, responderErro } from "@/lib/api";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { authAtiva } from "@/lib/auth";
import { avisarEquipe } from "@/lib/avisar";
import { salvarConta } from "@/lib/contas";
import { categorias, nomeRegiao, regioes } from "@/lib/dados";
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
  site: z.string().optional(),
});

/**
 * Publicação de diária ou vaga. Entra "em revisão" e aparece em /procuro-trabalho depois de aprovada.
 * Com o login ligado, exige conta e vale o limite do plano grátis (1 vaga aberta por vez).
 */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ id: "demo" }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o número do WhatsApp com DDD." }, { status: 400 });
  const { aceite: _aceite, site: _site, ...resto } = c.dados;
  try {
    let usuarioId: string | undefined;
    if (authAtiva()) {
      const a = await exigirConta(req);
      if (a.erro) return a.erro;
      usuarioId = a.conta.id;
      if (!(await dentroDoLimite(`vaga:${usuarioId}`, 5, 60 * 24))) {
        return NextResponse.json({ erro: "Muitas vagas hoje. Tente de novo amanhã." }, { status: 429 });
      }
      await salvarConta(usuarioId, {
        telefone: a.conta.telefone ?? telefone,
        contratanteNome: a.conta.contratanteNome ?? resto.quem,
        aceitouTermos: true,
      });
    } else if (!(await dentroDoLimite(chaveIp(req), 5, 60))) {
      return NextResponse.json({ erro: "Muitas vagas deste aparelho. Tente mais tarde." }, { status: 429 });
    }
    const r = await publicarVaga({ ...resto, telefone, usuarioId, motorista: req.cookies.get(COOKIE_ORIGEM)?.value });
    if (r && r.id !== "demo") after(() => avisarEquipe("nova vaga", [`${resto.quem} · ${nomeRegiao(resto.regiao)}`, resto.titulo]));
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return responderErro("vagas", e);
  }
}
