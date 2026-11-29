import "server-only";
import { hojeBrasilia, somarDias } from "./dias";
import { db, listarOportunidades } from "./repo";
import type { Oportunidade } from "./dados";

export type Desempenho = {
  visitas7: number;
  visitas30: number;
  contatos30: number;
  fecharam: number;
  orcamentos30: number;
  nota: number | null;
  avaliacoes: number;
  /** Dicas que ainda faltam no anúncio. */
  dicas: string[];
};

type DadosDicas = { fotos: number; temPreco: boolean; dias: number; descricao: string; nivel: number; avaliacoes: number };

/** O que falta para o anúncio receber mais chamadas. Função pura (testada). */
export function dicasDoAnuncio(d: DadosDicas) {
  const dicas: string[] = [];
  if (d.fotos < 3) dicas.push(d.fotos ? `Ponha mais ${3 - d.fotos} foto(s) de trabalhos: perfil com 3 fotos ou mais passa mais confiança.` : "Ponha fotos dos seus trabalhos: é o que mais passa confiança.");
  if (!d.temPreco) dicas.push("Coloque uma faixa de preço. Perfil sem preço recebe menos chamadas.");
  if (d.dias < 2) dicas.push("Marque os dias em que você costuma estar livre.");
  if (d.descricao.trim().length < 120) dicas.push("Conte mais na descrição: há quanto tempo trabalha e o que faz de diferente.");
  if (d.nivel < 1) dicas.push("Confirme seu WhatsApp para ganhar o selo “Telefone confirmado”.");
  if (d.avaliacoes < 3) dicas.push("Peça para clientes antigos te chamarem pelo NaRota e avaliarem.");
  return dicas;
}

export async function desempenhoDoAnuncio(perfilId: string): Promise<Desempenho | null> {
  const s = db();
  if (!s) return null;
  const hoje = hojeBrasilia();
  const desde30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const [v, c, f, o, p, fotos] = await Promise.all([
    s.from("perfil_visitas").select("dia, visitas").eq("perfil_id", perfilId).gte("dia", somarDias(hoje, -30)),
    s.from("pedidos_contato").select("id", { count: "exact", head: true }).eq("perfil_id", perfilId).gte("criado_em", desde30),
    s.from("pedidos_contato").select("id", { count: "exact", head: true }).eq("perfil_id", perfilId).eq("estado_contratante", "fechou"),
    s.from("orcamento_envios").select("perfil_id", { count: "exact", head: true }).eq("perfil_id", perfilId).gte("criado_em", desde30),
    s.from("vw_perfis").select("nota_media, num_avaliacoes, preco_min_centavos, preco_max_centavos, dias, descricao, nivel_verificacao").eq("id", perfilId).maybeSingle(),
    s.from("perfil_fotos").select("id", { count: "exact", head: true }).eq("perfil_id", perfilId).neq("status", "recusada"),
  ]);
  const visitas = (v.data ?? []) as { dia: string; visitas: number }[];
  const desde7 = somarDias(hoje, -7);
  const perfil = p.data;
  return {
    visitas7: visitas.filter((x) => x.dia > desde7).reduce((t, x) => t + Number(x.visitas), 0),
    visitas30: visitas.reduce((t, x) => t + Number(x.visitas), 0),
    contatos30: c.count ?? 0,
    fecharam: f.count ?? 0,
    orcamentos30: o.count ?? 0,
    nota: perfil?.nota_media == null ? null : Number(perfil.nota_media),
    avaliacoes: Number(perfil?.num_avaliacoes ?? 0),
    dicas: perfil
      ? dicasDoAnuncio({
          fotos: fotos.count ?? 0,
          temPreco: perfil.preco_min_centavos != null || perfil.preco_max_centavos != null,
          dias: (perfil.dias as string[] | null)?.length ?? 0,
          descricao: (perfil.descricao as string) ?? "",
          nivel: Number(perfil.nivel_verificacao ?? 0),
          avaliacoes: Number(perfil.num_avaliacoes ?? 0),
        })
      : [],
  };
}

/** Vagas abertas na categoria e nas regiões do anúncio. */
export async function vagasParaMim(categoria: string, regioesDoAnuncio: string[]): Promise<Oportunidade[]> {
  const lista = await listarOportunidades({ categoria });
  return lista.filter((o) => !regioesDoAnuncio.length || regioesDoAnuncio.includes(o.regiao)).slice(0, 5);
}

/** Quantos colegas criaram conta pelo convite. */
export async function colegasIndicados(usuarioId: string) {
  const s = db();
  if (!s) return 0;
  const { count } = await s.from("usuarios").select("id", { count: "exact", head: true }).eq("indicado_por", usuarioId);
  return count ?? 0;
}
