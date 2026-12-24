import "server-only";
import { avisarUsuario } from "./avisos";
import { nomeCategoria, naRegiao, nomeRegiao } from "./catalogo";
import { MAX_PROFISSIONAIS } from "./orcamentos";
import { db } from "./repo";

/** Pedido que ninguém recebeu vale por 14 dias; o que já foi para alguém, só por 3 (depois disso o cliente já resolveu). */
const DIAS_SEM_NINGUEM = 14;
const DIAS_COM_ALGUEM = 3;
/** Um profissional novo não recebe uma enxurrada no primeiro dia. */
const MAX_POR_APROVACAO = 5;

type Pedido = {
  id: string;
  usuario_id: string | null;
  nome: string;
  telefone: string;
  criado_em: string;
  regioes: { slug: string } | null;
  orcamento_envios: { perfil_id: string }[] | null;
};

/** O pedido ainda pode ir para este anúncio? O cliente autorizou até 3 profissionais da região. */
export function podeReceber(p: Pick<Pedido, "usuario_id" | "criado_em" | "regioes" | "orcamento_envios">, anuncio: { id: string; usuarioId: string; regioes: string[] }, agora: number) {
  const envios = p.orcamento_envios ?? [];
  const dias = (agora - Date.parse(p.criado_em)) / 86400000;
  return (
    !!p.regioes &&
    anuncio.regioes.includes(p.regioes.slug) &&
    p.usuario_id !== anuncio.usuarioId &&
    envios.length < MAX_PROFISSIONAIS &&
    !envios.some((e) => e.perfil_id === anuncio.id) &&
    dias <= (envios.length ? DIAS_COM_ALGUEM : DIAS_SEM_NINGUEM)
  );
}

/**
 * Anúncio aprovado: entrega a ele os pedidos de orçamento da mesma profissão e região que estavam parados,
 * e avisa os clientes que têm conta. Assim o primeiro eletricista da cidade já começa com cliente esperando.
 */
export async function entregarPedidosParados(perfilId: string, agora = Date.now()) {
  const s = db();
  if (!s) return 0;
  const { data: a, error: e1 } = await s.from("vw_perfis").select("usuario_id, nome, categoria, regioes, pausado").eq("id", perfilId).eq("status", "publicado").maybeSingle();
  if (e1) throw new Error(`concierge anúncio: ${e1.message}`);
  if (!a || a.pausado) return 0;
  const { data, error } = await s
    .from("pedidos_orcamento")
    .select("id, usuario_id, nome, telefone, criado_em, categorias!inner(slug), regioes(slug), orcamento_envios(perfil_id)")
    .eq("categorias.slug", a.categoria)
    .is("atendido_em", null)
    .gte("criado_em", new Date(agora - DIAS_SEM_NINGUEM * 86400000).toISOString())
    .order("criado_em", { ascending: false })
    .limit(100);
  if (error) throw new Error(`concierge pedidos: ${error.message}`);
  const anuncio = { id: perfilId, usuarioId: a.usuario_id as string, regioes: (a.regioes as string[]) ?? [] };
  const pedidos = ((data ?? []) as unknown as Pedido[]).filter((p) => podeReceber(p, anuncio, agora)).slice(0, MAX_POR_APROVACAO);

  const entregues: Pedido[] = [];
  for (const p of pedidos) {
    // O envio vem primeiro: a chave (pedido, anúncio) impede entregar duas vezes se a aprovação rodar de novo.
    const envio = await s.from("orcamento_envios").insert({ orcamento_id: p.id, perfil_id: perfilId });
    if (envio.error) {
      console.error("[concierge]", envio.error.message);
      continue;
    }
    const contato = await s.from("pedidos_contato").insert({ perfil_id: perfilId, telefone_clicou: p.telefone, usuario_id: p.usuario_id }).select("id").single();
    if (contato.data) await s.from("orcamento_envios").update({ pedido_id: contato.data.id }).eq("orcamento_id", p.id).eq("perfil_id", perfilId);
    entregues.push(p);
    if (p.usuario_id)
      await avisarUsuario(p.usuario_id, {
        chave: `concierge:${p.id}:${perfilId}`,
        assunto: "achamos um profissional para você",
        texto: `${(a.nome as string).split(" ")[0]} acabou de entrar no NaRota e atende ${nomeCategoria(a.categoria as string).toLowerCase()} ${naRegiao(p.regioes!.slug)}. Mandamos seu pedido, e você também pode chamar pelo WhatsApp.`,
        caminho: `/profissional/${perfilId}`,
      });
  }
  if (entregues.length) {
    const n = entregues.length;
    const cidades = [...new Set(entregues.map((p) => nomeRegiao(p.regioes!.slug)))].join(", ");
    await avisarUsuario(anuncio.usuarioId, {
      chave: `concierge_prof:${perfilId}:${entregues[0].id}`,
      assunto: n === 1 ? "um cliente já está te esperando" : `${n} clientes já estão te esperando`,
      texto: `${n === 1 ? "Um pedido de orçamento" : `${n} pedidos de orçamento`} de ${nomeCategoria(a.categoria as string).toLowerCase()} em ${cidades} ${n === 1 ? "esperava" : "esperavam"} um profissional como você. Abra Minha conta e chame no WhatsApp: quem responde rápido costuma fechar.`,
      caminho: "/conta#pedidos",
    });
  }
  return entregues.length;
}
