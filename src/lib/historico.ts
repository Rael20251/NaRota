import "server-only";
import * as demo from "./dados";
import { nomeCategoria } from "./catalogo";
import { urlFoto } from "./fotos";
import * as pedidosDemo from "./pedidos";
import { db } from "./repo";

/** Resumo de um profissional para "Meus profissionais". */
export type PerfilResumo = { id: string; nome: string; titulo: string; categoria: string; whatsapp: string; pausado: boolean; foto: string | null };
/** Um contato feito por quem está vendo (lado de quem clicou). */
export type ContatoResumo = {
  id: string;
  perfilId: string | null;
  oportunidadeId: string | null;
  titulo: string;
  em: string;
  estado: string;
  /** Já avaliou a outra parte. */
  avaliou: boolean;
};

const UUID = /^[0-9a-f-]{36}$/i;

export async function resumirPerfis(ids: string[]): Promise<PerfilResumo[]> {
  const s = db();
  if (!s) {
    return ids
      .map((id) => demo.perfilPorId(id))
      .filter((p): p is demo.Perfil => !!p)
      .map((p) => ({ id: p.id, nome: p.nome, titulo: p.titulo, categoria: p.categoria, whatsapp: p.whatsapp, pausado: !!p.pausado, foto: null }));
  }
  const validos = ids.filter((x) => UUID.test(x));
  if (!validos.length) return [];
  const { data, error } = await s.from("vw_perfis").select("id, nome, titulo, categoria, whatsapp, pausado, fotos").eq("status", "publicado").in("id", validos);
  if (error) throw new Error(`resumirPerfis: ${error.message}`);
  const porId = new Map((data ?? []).map((p) => [p.id as string, p]));
  return validos
    .map((id) => porId.get(id))
    .filter((p) => !!p)
    .map((p) => ({
      id: p!.id as string,
      nome: p!.nome as string,
      titulo: p!.titulo as string,
      categoria: p!.categoria as string,
      whatsapp: p!.whatsapp as string,
      pausado: !!p!.pausado,
      foto: (p!.fotos as string[] | null)?.[0] ? urlFoto((p!.fotos as string[])[0]) : null,
    }));
}

type LinhaContato = {
  id: string;
  perfil_id: string | null;
  oportunidade_id: string | null;
  criado_em: string;
  estado_contratante: string;
  estado_profissional: string;
  perfis: { titulo: string; categorias: { slug: string } | null; usuarios: { nome_publico: string } | null } | null;
  oportunidades: { titulo: string } | null;
  avaliacoes: { papel: string }[];
};

const COLUNAS =
  "id, perfil_id, oportunidade_id, criado_em, estado_contratante, estado_profissional, perfis(titulo, categorias(slug), usuarios(nome_publico)), oportunidades(titulo), avaliacoes(papel)";

function paraResumo(l: LinhaContato): ContatoResumo {
  // Quem clicou no perfil é o contratante (avalia o profissional); na vaga, é o profissional (avalia o contratante).
  const ehPerfil = !!l.perfil_id;
  return {
    id: l.id,
    perfilId: l.perfil_id,
    oportunidadeId: l.oportunidade_id,
    titulo: l.perfis
      ? `${l.perfis.usuarios?.nome_publico ?? "Profissional"} · ${l.perfis.categorias ? nomeCategoria(l.perfis.categorias.slug) : l.perfis.titulo}`
      : `Vaga: ${l.oportunidades?.titulo ?? "encerrada"}`,
    em: l.criado_em,
    estado: ehPerfil ? l.estado_contratante : l.estado_profissional,
    avaliou: l.avaliacoes.some((a) => a.papel === (ehPerfil ? "profissional" : "contratante")),
  };
}

/** Contatos guardados no celular (por id) mais os da conta logada, do mais novo ao mais antigo. */
export async function resumirContatos(ids: string[], usuarioId?: string | null): Promise<ContatoResumo[]> {
  const s = db();
  if (!s) {
    return ids
      .map((id) => pedidosDemo.pedidoPorId(id))
      .filter((p): p is pedidosDemo.Pedido => !!p)
      .map((p) => ({ id: p.id, perfilId: p.perfilId ?? null, oportunidadeId: p.oportunidadeId ?? null, titulo: "", em: p.criadoEm, estado: p.estado, avaliou: false }));
  }
  const validos = ids.filter((x) => UUID.test(x)).slice(0, 50);
  const consultas = [];
  if (validos.length) consultas.push(s.from("pedidos_contato").select(COLUNAS).in("id", validos));
  if (usuarioId) consultas.push(s.from("pedidos_contato").select(COLUNAS).eq("usuario_id", usuarioId).order("criado_em", { ascending: false }).limit(50));
  const resultados = await Promise.all(consultas);
  const vistos = new Map<string, ContatoResumo>();
  for (const r of resultados) {
    if (r.error) throw new Error(`resumirContatos: ${r.error.message}`);
    for (const l of (r.data ?? []) as unknown as LinhaContato[]) vistos.set(l.id, paraResumo(l));
  }
  return [...vistos.values()].sort((a, b) => b.em.localeCompare(a.em));
}
