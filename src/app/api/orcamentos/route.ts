import { after, NextResponse, type NextRequest } from "next/server";
import { registrarAceite } from "@/lib/aceites";
import { z } from "zod";
import { barrarForaDaArea } from "@/lib/area";
import { caiuNaIsca, chaveIp, dentroDoLimite } from "@/lib/antispam";
import { falhaInterna, lerCorpo } from "@/lib/api";
import { sessaoAtual } from "@/lib/auth";
import { avisarEquipe } from "@/lib/avisar";
import { categorias, nomeCategoria, nomeRegiao, regioes } from "@/lib/catalogo";
import { contaDaSessao } from "@/lib/contas";
import { criarOrcamento } from "@/lib/orcamentos";
import { normalizarTelefone } from "@/lib/repo";

const Esquema = z.object({
  nome: z.string().trim().min(2).max(60),
  telefone: z.string().max(30),
  categoria: z.string().refine((c) => categorias.some((x) => x.slug === c), "Escolha o tipo de serviço."),
  regiao: z.string().refine((r) => regioes.some((x) => x.slug === r), "Escolha a sua região."),
  descricao: z.string().trim().min(10, "Conte um pouco mais do serviço.").max(800),
  quando: z.string().trim().max(80).optional(),
  aceite: z.literal(true),
  site: z.string().optional(),
});

/** Pedido de orçamento: vai para até 3 profissionais da região, que chamam a pessoa no WhatsApp. */
export async function POST(req: NextRequest) {
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return c.erro;
  const fora = await barrarForaDaArea(req, "orcamento");
  if (fora) return fora;
  if (caiuNaIsca(c.dados)) return NextResponse.json({ escolhidos: [] }, { status: 201 });
  const telefone = normalizarTelefone(c.dados.telefone);
  if (!telefone) return NextResponse.json({ erro: "Confira o WhatsApp com DDD." }, { status: 400 });
  if (!(await dentroDoLimite(`orcamento:${chaveIp(req)}`, 3, 24 * 60)) || !(await dentroDoLimite(`orcamento:${telefone}`, 3, 24 * 60))) {
    return NextResponse.json({ erro: "Você já fez 3 pedidos hoje. Tente de novo amanhã." }, { status: 429 });
  }
  try {
    const sessao = await sessaoAtual();
    const conta = sessao ? await contaDaSessao(sessao).catch(() => null) : null;
    const escolhidos = await criarOrcamento({ ...c.dados, telefone, usuarioId: conta?.id });
    after(() => registrarAceite(req.headers, { contexto: "orcamento", usuarioId: conta?.id, telefone }));
    const servico = `${nomeCategoria(c.dados.categoria).toLowerCase()} em ${nomeRegiao(c.dados.regiao)}`;
    await avisarEquipe(
      escolhidos.length ? "pedido de orçamento" : `pedido SEM profissional: ${servico}`,
      escolhidos.length
        ? [`${c.dados.nome} pediu ${servico}.`, `Enviado para ${escolhidos.length} profissional(is).`]
        : [`${c.dados.nome} pediu ${servico} e ainda não há ninguém publicado.`, `"${c.dados.descricao}"`, "Ache alguém e chame a pessoa no WhatsApp: a lista está no /admin, em Pedidos sem profissional."],
    );
    return NextResponse.json({ escolhidos }, { status: 201 });
  } catch (e) {
    return falhaInterna("orcamentos", e);
  }
}
