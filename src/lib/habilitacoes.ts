import "server-only";
import { estadoIdentidade } from "./identidade";
import { conselhosExigidos, exigeAntecedentes, type Conselho } from "./regras";
import { db } from "./repo";

/**
 * Habilitação de cada anúncio (tabela privada habilitacoes): 18+, registro no conselho, certidões de antecedentes
 * e o que a equipe precisa olhar com atenção. Regras em src/lib/regras.ts.
 */

export type PedidoHabilitacao = {
  registro?: { conselho: Conselho; numero: string; uf: string };
  assistenteMei?: boolean;
  certidaoPf?: string;
  certidaoEstadual?: string;
  atencao: string[];
};

export type LinhaHabilitacao = {
  perfil_id: string;
  conselho: Conselho | null;
  registro: string | null;
  registro_uf: string | null;
  registro_conferido_em: string | null;
  assistente_mei: boolean;
  certidao_pf: string | null;
  certidao_estadual: string | null;
  antecedentes_conferido_em: string | null;
  atencao: string[];
};

/** O anúncio já tem registro no conselho e a edição troca ou tira esse registro? Então ele não pode seguir no ar sem nova conferência. */
export async function trocaRegistro(perfilId: string, novo: PedidoHabilitacao["registro"]) {
  const atual = (await habilitacoesDosPerfis([perfilId])).get(perfilId);
  if (!atual?.conselho) return false;
  return atual.conselho !== novo?.conselho || atual.registro !== novo?.numero || atual.registro_uf !== novo?.uf;
}

/** Salva a habilitação junto do anúncio. Número de registro novo volta a precisar de conferência. */
export async function gravarHabilitacao(perfilId: string, h: PedidoHabilitacao) {
  const s = db();
  if (!s) return;
  const { data: atual, error: e1 } = await s.from("habilitacoes").select("conselho, registro, registro_uf").eq("perfil_id", perfilId).maybeSingle();
  if (e1) throw new Error(`habilitacao: ${e1.message}`);
  const mesmoRegistro =
    !!atual && atual.conselho === (h.registro?.conselho ?? null) && atual.registro === (h.registro?.numero ?? null) && atual.registro_uf === (h.registro?.uf ?? null);
  const linha: Record<string, unknown> = {
    perfil_id: perfilId,
    maior_idade_em: new Date().toISOString(),
    conselho: h.registro?.conselho ?? null,
    registro: h.registro?.numero ?? null,
    registro_uf: h.registro?.uf ?? null,
    assistente_mei: h.assistenteMei === true,
    atencao: h.atencao,
    atualizado_em: new Date().toISOString(),
  };
  if (!mesmoRegistro) linha.registro_conferido_em = null;
  // Certidão só é trocada quando a pessoa manda uma nova (a conferência anterior continua valendo).
  if (h.certidaoPf) linha.certidao_pf = h.certidaoPf;
  if (h.certidaoEstadual) linha.certidao_estadual = h.certidaoEstadual;
  const { error } = await s.from("habilitacoes").upsert(linha, { onConflict: "perfil_id" });
  if (error) throw new Error(`gravarHabilitacao: ${error.message}`);
}

export async function habilitacoesDosPerfis(ids: string[]): Promise<Map<string, LinhaHabilitacao>> {
  const s = db();
  if (!s || !ids.length) return new Map();
  const { data, error } = await s.from("habilitacoes").select("*").in("perfil_id", ids);
  if (error) throw new Error(`habilitacoesDosPerfis: ${error.message}`);
  return new Map(((data ?? []) as LinhaHabilitacao[]).map((l) => [l.perfil_id, l]));
}

/** O que aparece no perfil público: só o que a equipe já conferiu. */
export async function habilitacaoPublica(perfilId: string): Promise<{ registro: string | null; antecedentes: boolean }> {
  const s = db();
  if (!s) return { registro: null, antecedentes: false };
  const { data, error } = await s
    .from("habilitacoes")
    .select("conselho, registro, registro_uf, registro_conferido_em, antecedentes_conferido_em")
    .eq("perfil_id", perfilId)
    .maybeSingle();
  if (error || !data) return { registro: null, antecedentes: false };
  return {
    registro: data.registro_conferido_em && data.conselho ? `${data.conselho} ${data.registro}${data.registro_uf ? `/${data.registro_uf}` : ""}` : null,
    antecedentes: !!data.antecedentes_conferido_em,
  };
}

/** A equipe marca o registro ou as certidões como conferidos. Os códigos das certidões são apagados na hora. */
export async function conferirHabilitacao(perfilId: string, oQue: "registro" | "antecedentes") {
  const s = db();
  if (!s) return;
  const agora = new Date().toISOString();
  const campos =
    oQue === "registro"
      ? { registro_conferido_em: agora }
      : { antecedentes_conferido_em: agora, certidao_pf: null, certidao_estadual: null };
  const { data, error } = await s.from("habilitacoes").update(campos).eq("perfil_id", perfilId).select("perfil_id").maybeSingle();
  if (error) throw new Error(`conferirHabilitacao: ${error.message}`);
  if (!data) throw new ErroHabilitacao("Esse anúncio ainda não mandou os dados. Peça para ele editar o anúncio.");
}

export class ErroHabilitacao extends Error {}

/** Antes de aprovar um anúncio (ou a edição dele): devolve o que falta, ou null se pode aprovar. */
export async function faltaParaAprovar(perfilId: string, edicao = false): Promise<string | null> {
  const s = db();
  if (!s) return null;
  const { data: p, error } = await s.from("perfis").select("usuario_id, servicos, titulo, descricao, categorias(slug)").eq("id", perfilId).maybeSingle();
  if (error) throw new Error(`faltaParaAprovar: ${error.message}`);
  if (!p) return null;
  if (edicao) {
    const e = await s.from("edicoes_perfil").select("servicos, titulo, descricao, categorias(slug)").eq("perfil_id", perfilId).maybeSingle();
    if (e.error) throw new Error(`faltaParaAprovar edição: ${e.error.message}`);
    if (e.data) Object.assign(p, e.data);
  }
  const categoria = (p.categorias as unknown as { slug: string } | null)?.slug ?? "";
  const h = (await habilitacoesDosPerfis([perfilId])).get(perfilId);
  const exigidos = conselhosExigidos({ categoria, servicos: (p.servicos as string[]) ?? [], texto: `${p.titulo} ${p.descricao}`, assistenteMei: h?.assistente_mei });
  if (exigidos && !h?.registro_conferido_em) return "Falta conferir o registro no conselho (botão “Registro conferido”).";
  if (exigeAntecedentes(categoria)) {
    if (!h?.antecedentes_conferido_em) return "Falta conferir a certidão de antecedentes (botão “Antecedentes conferidos”).";
    const id = p.usuario_id ? await estadoIdentidade(p.usuario_id as string) : null;
    if (id?.status !== "aprovada") return "Falta a identidade conferida (verificação nível 2) para cuidador e babá.";
  }
  return null;
}
