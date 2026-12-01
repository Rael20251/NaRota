import "server-only";
import { avisarUsuario } from "./avisos";
import * as demo from "./dados";
import { nomeCategoria, nomeRegiao } from "./catalogo";
import { db } from "./repo";

/**
 * Pedido de orçamento para vários: a pessoa descreve o serviço uma vez e ele vai
 * para até 3 profissionais da categoria e região. Grátis para os dois lados.
 */
export const MAX_PROFISSIONAIS = 3;

export type NovoOrcamento = {
  nome: string;
  telefone: string;
  categoria: string;
  regiao: string;
  descricao: string;
  quando?: string | null;
  usuarioId?: string | null;
};

export type Escolhido = { perfilId: string; nome: string; pedidoId: string | null };

type Candidato = { id: string; usuario_id: string; nome: string; destaque: boolean; nivel: number; nota: number; recebidos: number };

/** Ordem: destaque pago, depois quem recebeu menos pedidos na semana, depois selo e nota. */
export function ordenarCandidatos(lista: Candidato[]) {
  return [...lista].sort(
    (a, b) => Number(b.destaque) - Number(a.destaque) || a.recebidos - b.recebidos || b.nivel - a.nivel || b.nota - a.nota,
  );
}

export async function criarOrcamento(o: NovoOrcamento): Promise<Escolhido[]> {
  const s = db();
  if (!s) {
    return demo
      .buscarPerfis({ categoria: o.categoria, regiao: o.regiao })
      .slice(0, MAX_PROFISSIONAIS)
      .map((p) => ({ perfilId: p.id, nome: p.nome, pedidoId: null }));
  }
  const hoje = new Date().toISOString().slice(0, 10);
  const { data: perfis, error } = await s
    .from("vw_perfis")
    .select("id, usuario_id, nome, destaque_ate, nivel_verificacao, nota_media")
    .eq("status", "publicado")
    .eq("pausado", false)
    .eq("categoria", o.categoria)
    .contains("regioes", [o.regiao])
    .limit(60);
  if (error) throw new Error(`orcamento perfis: ${error.message}`);
  // Não manda o pedido para o próprio anúncio de quem pediu.
  const lista = (perfis ?? []).filter((p) => p.usuario_id !== o.usuarioId);
  // Sem ninguém na região, o pedido é guardado mesmo assim (modo concierge): a equipe vê no /admin e chama a pessoa.
  const semana = new Date(Date.now() - 7 * 86400000).toISOString();
  const { data: envios } = !lista.length ? { data: [] } : await s.from("orcamento_envios").select("perfil_id").in("perfil_id", lista.map((p) => p.id)).gte("criado_em", semana);
  const recebidos = new Map<string, number>();
  for (const e of envios ?? []) recebidos.set(e.perfil_id as string, (recebidos.get(e.perfil_id as string) ?? 0) + 1);
  const escolhidos = ordenarCandidatos(
    lista.map((p) => ({
      id: p.id as string,
      usuario_id: p.usuario_id as string,
      nome: p.nome as string,
      destaque: !!p.destaque_ate && (p.destaque_ate as string).slice(0, 10) >= hoje,
      nivel: Number(p.nivel_verificacao ?? 0),
      nota: Number(p.nota_media ?? 0),
      recebidos: recebidos.get(p.id as string) ?? 0,
    })),
  ).slice(0, MAX_PROFISSIONAIS);

  const [{ data: cat }, { data: reg }] = await Promise.all([
    s.from("categorias").select("id").eq("slug", o.categoria).maybeSingle(),
    s.from("regioes").select("id").eq("slug", o.regiao).maybeSingle(),
  ]);
  if (!cat || !reg) throw new Error("categoria ou região inválida");
  const { data: orc, error: e1 } = await s
    .from("pedidos_orcamento")
    .insert({
      usuario_id: o.usuarioId ?? null,
      nome: o.nome,
      telefone: o.telefone,
      categoria_id: cat.id,
      regiao_id: reg.id,
      descricao: o.descricao,
      quando: o.quando || null,
      consentiu_em: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (e1) throw new Error(`orcamento: ${e1.message}`);

  const resultado: Escolhido[] = [];
  for (const p of escolhidos) {
    // Cada envio vira um contato normal: tem "Fechou?", avaliação e véspera como qualquer outro.
    const { data: pedido } = await s
      .from("pedidos_contato")
      .insert({ perfil_id: p.id, telefone_clicou: o.telefone, usuario_id: o.usuarioId ?? null })
      .select("id")
      .single();
    await s.from("orcamento_envios").insert({ orcamento_id: orc!.id, perfil_id: p.id, pedido_id: pedido?.id ?? null });
    resultado.push({ perfilId: p.id, nome: p.nome, pedidoId: (pedido?.id as string) ?? null });
    await avisarUsuario(p.usuario_id, {
      chave: `orcamento:${orc!.id}:${p.id}`,
      assunto: `pedido de orçamento em ${nomeRegiao(o.regiao)}`,
      texto: `${o.nome.split(" ")[0]} pediu orçamento de ${nomeCategoria(o.categoria).toLowerCase()} em ${nomeRegiao(o.regiao)}. Responda rápido: o pedido foi para até ${MAX_PROFISSIONAIS} profissionais.`,
      caminho: "/conta#pedidos",
    });
  }
  return resultado;
}

export type PedidoRecebido = { id: string; nome: string; telefone: string; categoria: string; regiao: string; descricao: string; quando: string | null; em: string; pedidoId: string | null };

/** Pedidos de orçamento que chegaram para o anúncio da conta nos últimos 30 dias. */
export async function pedidosRecebidos(usuarioId: string): Promise<PedidoRecebido[]> {
  const s = db();
  if (!s) return [];
  const { data, error } = await s
    .from("orcamento_envios")
    .select("pedido_id, criado_em, perfis!inner(usuario_id), pedidos_orcamento(id, nome, telefone, descricao, quando, categorias(slug), regioes(slug))")
    .eq("perfis.usuario_id", usuarioId)
    .gte("criado_em", new Date(Date.now() - 30 * 86400000).toISOString())
    .order("criado_em", { ascending: false })
    .limit(30);
  if (error) throw new Error(`pedidosRecebidos: ${error.message}`);
  type Linha = {
    pedido_id: string | null;
    criado_em: string;
    pedidos_orcamento: { id: string; nome: string; telefone: string; descricao: string; quando: string | null; categorias: { slug: string } | null; regioes: { slug: string } | null } | null;
  };
  return ((data ?? []) as unknown as Linha[])
    .filter((l) => l.pedidos_orcamento)
    .map((l) => ({
      id: l.pedidos_orcamento!.id,
      nome: l.pedidos_orcamento!.nome,
      telefone: l.pedidos_orcamento!.telefone,
      categoria: l.pedidos_orcamento!.categorias?.slug ?? "",
      regiao: l.pedidos_orcamento!.regioes?.slug ?? "",
      descricao: l.pedidos_orcamento!.descricao,
      quando: l.pedidos_orcamento!.quando,
      em: l.criado_em,
      pedidoId: l.pedido_id,
    }));
}

export type PedidoSemProfissional = { id: string; nome: string; telefone: string; categoria: string; regiao: string; descricao: string; quando: string | null; em: string };

/** Pedidos de orçamento dos últimos 30 dias que não acharam profissional e ninguém atendeu ainda. */
export async function pedidosSemProfissional(): Promise<PedidoSemProfissional[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s
    .from("pedidos_orcamento")
    .select("id, nome, telefone, descricao, quando, criado_em, categorias(slug), regioes(slug), orcamento_envios(perfil_id)")
    .is("atendido_em", null)
    .gte("criado_em", new Date(Date.now() - 30 * 86400000).toISOString())
    .order("criado_em", { ascending: false })
    .limit(100);
  if (error) throw new Error(`pedidosSemProfissional: ${error.message}`);
  type Linha = { id: string; nome: string; telefone: string; descricao: string; quando: string | null; criado_em: string; categorias: { slug: string } | null; regioes: { slug: string } | null; orcamento_envios: unknown[] | null };
  return ((data ?? []) as unknown as Linha[])
    .filter((l) => !l.orcamento_envios?.length)
    .map((l) => ({ id: l.id, nome: l.nome, telefone: l.telefone, categoria: l.categorias?.slug ?? "", regiao: l.regioes?.slug ?? "", descricao: l.descricao, quando: l.quando, em: l.criado_em }));
}

/** A equipe já chamou a pessoa: o pedido sai da lista. */
export async function marcarAtendido(id: string) {
  const s = db();
  if (!s) return true;
  const { error } = await s.from("pedidos_orcamento").update({ atendido_em: new Date().toISOString() }).eq("id", id).is("atendido_em", null);
  if (error) throw new Error(`marcarAtendido: ${error.message}`);
  return true;
}
