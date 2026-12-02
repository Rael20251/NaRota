import "server-only";
import { cnpjValido, cpfValido, mascararCpf, soDigitos, type IdentificacaoPublica } from "./documento";
import { ErroConta } from "./erros";
import { db } from "./repo";

/**
 * Identificação opcional do profissional: MEI (CNPJ, público) ou CPF (privado, só a equipe vê).
 * O CNPJ é consultado na base pública da Receita (via BrasilAPI) para saber se está ativo e se é MEI.
 */

export type PedidoIdentificacao = { tipo: "mei" | "cpf" | "nenhum"; numero?: string };

type Consulta = { ativo: boolean; mei: boolean | null; razaoSocial: string | null };

/** Consulta o CNPJ na base pública. Devolve null se não deu para consultar (fora do ar, lento…). */
export async function consultarCnpj(cnpj: string, buscar: typeof fetch = fetch): Promise<Consulta | "inexistente" | null> {
  try {
    const r = await buscar(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (r.status === 404) return "inexistente";
    if (!r.ok) return null;
    const j = (await r.json()) as { descricao_situacao_cadastral?: string; opcao_pelo_mei?: boolean | null; razao_social?: string };
    return {
      ativo: String(j.descricao_situacao_cadastral ?? "").toUpperCase() === "ATIVA",
      mei: typeof j.opcao_pelo_mei === "boolean" ? j.opcao_pelo_mei : null,
      razaoSocial: j.razao_social ? String(j.razao_social).slice(0, 200) : null,
    };
  } catch {
    return null;
  }
}

export type LinhaIdentificacao = {
  tipo: "mei" | "cpf";
  cnpj: string | null;
  cpf: string | null;
  cnpj_ativo: boolean | null;
  cnpj_mei: boolean | null;
  razao_social: string | null;
  conferido_em: string | null;
};

/**
 * Confere o que a pessoa mandou, ANTES de publicar o anúncio, e devolve a linha pronta para gravar.
 * undefined = não mexer; null = apagar a identificação.
 */
export async function prepararIdentificacao(p: PedidoIdentificacao | undefined, buscar: typeof fetch = fetch): Promise<LinhaIdentificacao | null | undefined> {
  if (!p) return undefined;
  if (p.tipo === "nenhum") return null;
  const numero = soDigitos(p.numero ?? "");
  if (p.tipo === "cpf") {
    if (!cpfValido(numero)) throw new ErroConta("Confira o CPF: algum número está errado.");
    return { tipo: "cpf", cpf: numero, cnpj: null, cnpj_ativo: null, cnpj_mei: null, razao_social: null, conferido_em: null };
  }
  if (!cnpjValido(numero)) throw new ErroConta("Confira o CNPJ do MEI: algum número está errado.");
  const c = await consultarCnpj(numero, buscar);
  if (c === "inexistente") throw new ErroConta("Não achamos esse CNPJ na Receita Federal. Confira os números.");
  if (c && !c.ativo) throw new ErroConta("Esse CNPJ não está ativo na Receita Federal. Confira os números ou escolha o CPF.");
  return {
    tipo: "mei",
    cnpj: numero,
    cpf: null,
    cnpj_ativo: c ? c.ativo : null,
    cnpj_mei: c ? c.mei : null,
    razao_social: c?.razaoSocial ?? null,
    conferido_em: c ? new Date().toISOString() : null,
  };
}

/** Grava (ou apaga) a identificação da conta. */
export async function gravarIdentificacao(usuarioId: string, linha: LinhaIdentificacao | null) {
  const s = db();
  if (!s) return;
  if (linha === null) {
    const { error } = await s.from("identificacoes").delete().eq("usuario_id", usuarioId);
    if (error) throw new Error(`apagar identificacao: ${error.message}`);
    return;
  }
  const { error } = await s
    .from("identificacoes")
    .upsert({ usuario_id: usuarioId, ...linha, atualizado_em: new Date().toISOString() }, { onConflict: "usuario_id" });
  if (error?.code === "23505") {
    throw new ErroConta(
      `Esse ${linha.tipo === "mei" ? "CNPJ" : "CPF"} já está em outra conta do NaRota. Se é seu, fale com a equipe pela página de Ajuda.`,
      409,
    );
  }
  if (error) throw new Error(`gravar identificacao: ${error.message}`);
}

/** Antes de publicar: avisa se o documento já está em outra conta (para não salvar o anúncio pela metade). */
export async function documentoEmOutraConta(usuarioId: string | undefined, linha: LinhaIdentificacao | null | undefined) {
  const s = db();
  if (!s || !linha) return;
  const coluna = linha.tipo === "mei" ? "cnpj" : "cpf";
  let q = s.from("identificacoes").select("usuario_id").eq(coluna, (linha.cnpj ?? linha.cpf)!);
  if (usuarioId) q = q.neq("usuario_id", usuarioId);
  const { data } = await q.limit(1);
  if (data?.length) {
    throw new ErroConta(
      `Esse ${linha.tipo === "mei" ? "CNPJ" : "CPF"} já está em outra conta do NaRota. Se é seu, fale com a equipe pela página de Ajuda.`,
      409,
    );
  }
}

const paraPublica = (l: LinhaIdentificacao): IdentificacaoPublica =>
  l.tipo === "mei"
    ? { tipo: "mei", cnpj: l.cnpj!, ativo: l.cnpj_ativo, mei: l.cnpj_mei, conferidoEm: l.conferido_em }
    : { tipo: "cpf" };

const CAMPOS = "usuario_id, tipo, cnpj, cpf, cnpj_ativo, cnpj_mei, razao_social, conferido_em";

/** O que aparece no perfil público. O CPF não sai daqui: só "CPF informado". */
export async function identificacaoDoPerfil(perfilId: string): Promise<IdentificacaoPublica | null> {
  const s = db();
  if (!s) return null;
  const { data: p } = await s.from("perfis").select("usuario_id").eq("id", perfilId).maybeSingle();
  if (!p?.usuario_id) return null;
  const { data } = await s.from("identificacoes").select(CAMPOS).eq("usuario_id", p.usuario_id).maybeSingle();
  return data ? paraPublica(data as LinhaIdentificacao) : null;
}

/** Para o formulário de quem já está logado: o CPF volta escondido (só o começo e o fim). */
export async function identificacaoDaConta(usuarioId: string): Promise<{ tipo: "mei"; cnpj: string } | { tipo: "cpf"; cpfMascarado: string } | null> {
  const s = db();
  if (!s) return null;
  const { data } = await s.from("identificacoes").select(CAMPOS).eq("usuario_id", usuarioId).maybeSingle();
  if (!data) return null;
  const l = data as LinhaIdentificacao;
  return l.tipo === "mei" ? { tipo: "mei", cnpj: l.cnpj! } : { tipo: "cpf", cpfMascarado: mascararCpf(l.cpf!) };
}

/** Para a equipe: identificação de várias contas de uma vez (fila do /admin). */
export async function identificacoesDasContas(usuarioIds: string[]): Promise<Map<string, LinhaIdentificacao>> {
  const s = db();
  const mapa = new Map<string, LinhaIdentificacao>();
  if (!s || !usuarioIds.length) return mapa;
  const { data, error } = await s.from("identificacoes").select(CAMPOS).in("usuario_id", usuarioIds);
  if (error) console.error("[identificacao] fila:", error.message);
  for (const l of (data ?? []) as (LinhaIdentificacao & { usuario_id: string })[]) mapa.set(l.usuario_id, l);
  return mapa;
}
