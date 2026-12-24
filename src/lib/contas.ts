import "server-only";
import { cookies, headers } from "next/headers";
import { COOKIE_CONVITE, COOKIE_FONTE, COOKIE_ORIGEM } from "@/middleware";
import { limparEtiqueta } from "./origem";
import type { SupabaseClient } from "@supabase/supabase-js";
import { db } from "./repo";
import { ErroConta } from "./erros";
import { apagarImagensIdentidade } from "./identidade";
import type { Sessao } from "./auth";
import { erroDoBanco as falhou } from "./erros";
import { MAX_FOTOS, urlFoto } from "./fotos";
import { faltaMigracao } from "./edicao";
import { DIAS_PERGUNTAR } from "./vagasVencidas";
import { recadosDe, type Recado } from "./moderacao";

/** Dados da conta de quem está logado (a linha de `usuarios` ligada ao login). */
export type Conta = {
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  regiao: string | null;
  contratanteNome: string | null;
  contratanteTipo: "pessoa" | "empresa" | null;
  plano: "gratis" | "pro";
  /** Fim do Pro com prazo (prêmio dos Fundadores). Vazio = sem prazo ou plano grátis. */
  proAte: string | null;
  /** Recebe avisos por e-mail e WhatsApp. */
  avisos: boolean;
  /** Código do link "indique um colega". */
  codigoConvite: string | null;
  /** Bloqueada pela equipe: não publica nem muda nada. */
  bloqueada?: boolean;
};

export type FotoDaConta = { id: string; url: string; status: "pendente" | "aprovada" | "recusada" };
export type AnuncioDaConta = { id: string; titulo: string; status: string; categoria: string; regioes: string[]; pausado: boolean; fotos: FotoDaConta[]; mudancaEmRevisao?: boolean; recado?: Recado };
export type VagaDaConta = { id: string; titulo: string; status: string; quando: string; recado?: Recado; /** Vaga sem data perto de vencer: mostra "Renovar". */ renovar?: boolean };
export type MotoristaDaConta = { codigo: string; status: "pendente" | "ativo" | "recusado"; aplicativo: string | null; carro: string | null };

function linhaParaConta(l: Record<string, unknown>, regiao: string | null): Conta {
  const proAte = (l.pro_ate as string) ?? null;
  const pro = l.plano === "pro" && (!proAte || Date.parse(proAte) > Date.now());
  return {
    id: l.id as string,
    nome: l.nome_publico as string,
    email: (l.email as string) ?? null,
    telefone: (l.telefone as string) ?? null,
    regiao,
    contratanteNome: (l.contratante_nome as string) ?? null,
    contratanteTipo: (l.contratante_tipo as Conta["contratanteTipo"]) ?? null,
    plano: pro ? "pro" : "gratis",
    proAte: pro ? proAte : null,
    avisos: l.avisos !== false,
    codigoConvite: (l.codigo_convite as string) ?? null,
    bloqueada: l.ativo === false,
  };
}

/**
 * Acha a conta pelo login; na primeira vez, cria. `motorista` é o código do QR por onde a pessoa chegou;
 * `convite`, o código do colega que indicou.
 */
export async function contaDaSessao(sessao: Sessao, motorista?: string, convite?: string): Promise<Conta | null> {
  const s = db();
  if (!s) return null;
  const sel = "id, nome_publico, email, telefone, contratante_nome, contratante_tipo, plano, pro_ate, avisos, codigo_convite, ativo, regioes(slug)";
  const atual = await s.from("usuarios").select(sel).eq("auth_id", sessao.authId).maybeSingle();
  falhou("conta", atual.error);
  if (atual.data) {
    const d = atual.data as unknown as Record<string, unknown> & { regioes: { slug: string } | null };
    return linhaParaConta(d, d.regioes?.slug ?? null);
  }
  // Na primeira vez, a origem vem dos cookies do QR / do convite mesmo quando quem chamou não passou
  // (assim quem entra pelo Google ou pelo e-mail continua contando para o motorista do QR).
  if (motorista === undefined || convite === undefined) {
    try {
      const jar = await cookies();
      motorista ??= jar.get(COOKIE_ORIGEM)?.value;
      convite ??= jar.get(COOKIE_CONVITE)?.value;
    } catch {
      // Fora de uma requisição (tarefas agendadas): sem origem.
    }
  }
  // De onde chegou (link com etiqueta, Google, Instagram...), para o quadro "De onde vêm" do /admin.
  let fonte: string | null = null;
  try {
    fonte = limparEtiqueta((await cookies()).get(COOKIE_FONTE)?.value);
  } catch {
    // Fora de uma requisição: sem origem.
  }
  const origem = motorista ? (await s.from("motoristas").select("id").eq("codigo", motorista).eq("status", "ativo").maybeSingle()).data : null;
  const indicou = convite && /^[0-9a-f]{8}$/.test(convite) ? (await s.from("usuarios").select("id").eq("codigo_convite", convite).maybeSingle()).data : null;
  const nome = (sessao.nome ?? sessao.email?.split("@")[0] ?? "Usuário").slice(0, 60).padEnd(2, ".");
  const linha: Record<string, unknown> = { auth_id: sessao.authId, email: sessao.email, nome_publico: nome, origem_motorista: origem?.id ?? null, indicado_por: indicou?.id ?? null };
  const campos = "id, nome_publico, email, telefone, contratante_nome, contratante_tipo, plano, pro_ate, avisos, codigo_convite";
  let novo = await s.from("usuarios").insert(fonte ? { ...linha, origem: fonte } : linha).select(campos).single();
  // Banco ainda sem a coluna "origem" (migração 20261213 não aplicada): cria a conta sem ela.
  if (novo.error && fonte && /origem/.test(novo.error.message ?? "")) novo = await s.from("usuarios").insert(linha).select(campos).single();
  falhou("criar conta", novo.error);
  // Quem cria a conta aceita os Termos e a Privacidade (o aviso fica junto dos botões de entrar).
  const { registrarAceite } = await import("./aceites");
  let cab: Awaited<ReturnType<typeof headers>> | null = null;
  try {
    cab = await headers();
  } catch {
    // Fora de uma requisição: sem IP.
  }
  await s.from("usuarios").update({ aceitou_termos_em: new Date().toISOString() }).eq("id", (novo.data as { id: string }).id);
  await registrarAceite(cab, { contexto: "conta", usuarioId: (novo.data as { id: string }).id });
  return linhaParaConta(novo.data as Record<string, unknown>, null);
}

async function idRegiao(s: SupabaseClient, slug: string | null | undefined) {
  if (!slug) return null;
  const { data } = await s.from("regioes").select("id").eq("slug", slug).maybeSingle();
  if (!data) throw new ErroConta("Cidade inválida.");
  return data.id as number;
}

export type DadosConta = {
  nome: string;
  telefone: string | null;
  regiao: string | null;
  contratanteNome: string | null;
  contratanteTipo: "pessoa" | "empresa" | null;
  aceitouTermos?: boolean;
};

export async function salvarAvisos(id: string, avisos: boolean) {
  const s = db();
  if (!s) return;
  const { error } = await s.from("usuarios").update({ avisos }).eq("id", id);
  falhou("salvarAvisos", error);
}

export async function salvarConta(id: string, d: Partial<DadosConta>) {
  const s = db();
  if (!s) return;
  const campos: Record<string, unknown> = {};
  if (d.nome !== undefined) campos.nome_publico = d.nome;
  if (d.telefone !== undefined) campos.telefone = d.telefone;
  if (d.regiao !== undefined) campos.regiao_id = await idRegiao(s, d.regiao);
  if (d.contratanteNome !== undefined) campos.contratante_nome = d.contratanteNome || null;
  if (d.contratanteTipo !== undefined) campos.contratante_tipo = d.contratanteTipo;
  if (d.aceitouTermos) campos.aceitou_termos_em = new Date().toISOString();
  if (!Object.keys(campos).length) return;
  const { error } = await s.from("usuarios").update(campos).eq("id", id);
  falhou("salvarConta", error);
}

/** Tudo o que aparece em "Minha conta". */
export async function resumoDaConta(id: string) {
  const s = db();
  if (!s) return { anuncios: [], vagas: [], motorista: null };
  const [a, v, m] = await Promise.all([
    s.from("perfis").select("id, titulo, status, pausado, categorias(slug), perfil_regioes(regioes(slug)), perfil_fotos(id, caminho, status, criado_em)").eq("usuario_id", id).order("criado_em", { ascending: false }),
    s.from("oportunidades").select("id, titulo, status, quando, criado_em, data_inicio, data_flexivel").eq("contratante_id", id).order("criado_em", { ascending: false }).limit(20),
    s.from("motoristas").select("codigo, status, aplicativo, carro").eq("usuario_id", id).maybeSingle(),
  ]);
  falhou("anuncios", a.error);
  falhou("vagas", v.error);
  falhou("motorista", m.error);
  const noAr = (a.data ?? []).filter((x) => x.status === "publicado").map((x) => x.id as string);
  const e = noAr.length ? await s.from("edicoes_perfil").select("perfil_id").in("perfil_id", noAr) : null;
  if (e?.error && !faltaMigracao(e.error)) falhou("edições", e.error);
  const [recados, recadosVagas] = await Promise.all([
    recadosDe(s, "perfil_id", (a.data ?? []).map((x) => x.id as string)),
    recadosDe(s, "oportunidade_id", (v.data ?? []).filter((x) => x.status === "oculta").map((x) => x.id as string)),
  ]);
  const comMudanca = new Set((e?.data ?? []).map((x) => x.perfil_id as string));
  return {
    anuncios: (a.data ?? []).map((x) => ({
      id: x.id as string,
      titulo: x.titulo as string,
      status: x.status as string,
      categoria: (x.categorias as unknown as { slug: string } | null)?.slug ?? "",
      regioes: ((x.perfil_regioes as unknown as { regioes: { slug: string } | null }[]) ?? []).map((r) => r.regioes?.slug).filter((r): r is string => !!r),
      pausado: !!x.pausado,
      mudancaEmRevisao: comMudanca.has(x.id as string),
      recado: recados.get(x.id as string),
      fotos: ((x.perfil_fotos as unknown as { id: string; caminho: string; status: FotoDaConta["status"]; criado_em: string }[]) ?? [])
        .filter((f) => f.status !== "recusada")
        .sort((a, b) => a.criado_em.localeCompare(b.criado_em))
        .map((f) => ({ id: f.id, url: urlFoto(f.caminho), status: f.status })),
    })) as AnuncioDaConta[],
    vagas: (v.data ?? []).map((x) => ({
      id: x.id as string,
      titulo: x.titulo as string,
      status: x.status as string,
      quando: x.quando as string,
      recado: recadosVagas.get(x.id as string),
      renovar: x.status === "aberta" && (!!x.data_flexivel || !x.data_inicio) && Date.parse(x.criado_em as string) < Date.now() - (DIAS_PERGUNTAR - 5) * 86400000,
    })) as VagaDaConta[],
    motorista: (m.data as MotoristaDaConta | null) ?? null,
  };
}

/** O anúncio da conta para editar (com regiões), se puder ser editado. Sem `id`, o mais novo. */
export async function anuncioParaEditar(usuarioId: string, id?: string) {
  const s = db();
  if (!s) return null;
  let q = s
    .from("perfis")
    .select("id, tipo, titulo, descricao, servicos, dias, turnos, preco_min_centavos, preco_max_centavos, unidade_preco, status, categorias(slug), perfil_regioes(regioes(slug))")
    .eq("usuario_id", usuarioId);
  if (id) q = q.eq("id", id);
  const { data: todos, error } = await q.order("criado_em", { ascending: false }).limit(20);
  falhou("anuncioParaEditar", error);
  // O que está valendo; sem nenhum, o que a equipe devolveu pedindo ajuste.
  let data = todos?.find((x) => x.status === "em_revisao" || x.status === "publicado");
  if (!data && todos?.length) {
    const recados = await recadosDe(s, "perfil_id", todos.map((x) => x.id as string));
    data = todos.find((x) => recados.get(x.id as string)?.podeCorrigir);
  }
  if (!data) return null;
  const d = data as unknown as {
    id: string;
    status: string;
    tipo: "servicos" | "trabalho";
    titulo: string;
    descricao: string;
    servicos: string[];
    dias: string[];
    turnos: string[] | null;
    preco_min_centavos: number | null;
    preco_max_centavos: number | null;
    unidade_preco: string;
    categorias: { slug: string } | null;
    perfil_regioes: { regioes: { slug: string } | null }[];
  };
  // Já mandou uma mudança que ainda espera aprovação: o formulário abre com ela, para a pessoa não perder o que escreveu.
  const pendente = d.status === "publicado" ? await edicaoParaEditar(s, d.id) : null;
  return {
    id: d.id,
    tipo: d.tipo,
    categoria: d.categorias?.slug ?? "outros",
    titulo: d.titulo,
    descricao: d.descricao,
    servicos: d.servicos ?? [],
    dias: d.dias ?? [],
    turnos: d.turnos ?? [],
    regioes: d.perfil_regioes.map((r) => r.regioes?.slug).filter((x): x is string => !!x),
    precoMin: d.preco_min_centavos == null ? null : Math.round(d.preco_min_centavos / 100),
    precoMax: d.preco_max_centavos == null ? null : Math.round(d.preco_max_centavos / 100),
    unidadePreco: d.unidade_preco,
    ...pendente,
  };
}

async function edicaoParaEditar(s: SupabaseClient, perfilId: string) {
  const { data, error } = await s.from("edicoes_perfil").select("tipo, titulo, descricao, servicos, regioes, categorias(slug)").eq("perfil_id", perfilId).maybeSingle();
  if (faltaMigracao(error)) return null;
  falhou("edicaoParaEditar", error);
  if (!data) return null;
  const r = await s.from("regioes").select("slug").in("id", data.regioes as number[]);
  falhou("regiões da edição", r.error);
  return {
    tipo: data.tipo as "servicos" | "trabalho",
    categoria: (data.categorias as unknown as { slug: string } | null)?.slug ?? "outros",
    titulo: data.titulo as string,
    descricao: data.descricao as string,
    servicos: (data.servicos as string[]) ?? [],
    regioes: (r.data ?? []).map((x) => x.slug as string),
  };
}

export async function excluirAnuncio(usuarioId: string, id: string) {
  const s = db();
  if (!s) return true;
  // As fotos ficam num bucket público: guarda os caminhos antes, porque apagar o anúncio apaga as linhas.
  const fotos = await s.from("perfil_fotos").select("caminho, perfis!inner(usuario_id)").eq("perfil_id", id).eq("perfis.usuario_id", usuarioId);
  // Anúncio escondido pela moderação não pode ser apagado pela conta (fica o registro).
  const { error, count } = await s.from("perfis").delete({ count: "exact" }).eq("id", id).eq("usuario_id", usuarioId).neq("status", "oculto");
  falhou("excluirAnuncio", error);
  const caminhos = (fotos.data ?? []).map((f) => f.caminho as string);
  if ((count ?? 0) > 0 && caminhos.length) {
    const r = await s.storage.from("fotos").remove(caminhos);
    if (r.error) console.error("[excluirAnuncio] fotos não apagadas:", r.error.message);
  }
  return (count ?? 0) > 0;
}

export async function encerrarVaga(usuarioId: string, id: string) {
  const s = db();
  if (!s) return true;
  const { error, count } = await s
    .from("oportunidades")
    .update({ status: "encerrada" }, { count: "exact" })
    .eq("id", id)
    .eq("contratante_id", usuarioId)
    .in("status", ["em_revisao", "aberta"]);
  falhou("encerrarVaga", error);
  return (count ?? 0) > 0;
}

/** Gera um código curto e legível a partir do nome (ex.: "MARIA" + 3 dígitos). */
export function sugerirCodigo(nome: string) {
  const base = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 8);
  return `${base.length >= 2 ? base : "NR"}${Math.floor(100 + Math.random() * 900)}`;
}

/** Pedido para ser motorista parceiro. Fica "pendente" até o Rael aprovar no /admin. */
export async function pedirMotorista(conta: Conta, d: { aplicativo: string; carro: string; regiao: string | null }) {
  const s = db();
  if (!s) return { codigo: "DEMO", status: "pendente" as const };
  const existente = await s.from("motoristas").select("codigo, status").eq("usuario_id", conta.id).maybeSingle();
  falhou("motorista", existente.error);
  const campos = { aplicativo: d.aplicativo, carro: d.carro, regiao_id: await idRegiao(s, d.regiao) };
  if (existente.data) {
    const up = await s.from("motoristas").update(campos).eq("usuario_id", conta.id);
    falhou("atualizar motorista", up.error);
    return existente.data as { codigo: string; status: MotoristaDaConta["status"] };
  }
  for (let i = 0; i < 5; i++) {
    const codigo = sugerirCodigo(conta.nome);
    const r = await s
      .from("motoristas")
      .insert({ ...campos, codigo, nome: conta.nome, telefone: conta.telefone, usuario_id: conta.id, status: "pendente", ativo: false })
      .select("codigo, status")
      .single();
    if (!r.error) return r.data as { codigo: string; status: MotoristaDaConta["status"] };
    if (r.error.code !== "23505") falhou("pedirMotorista", r.error);
  }
  throw new Error("Não deu para gerar um código livre.");
}

/** O motorista logado só vê o painel do próprio código. */
export async function codigoDoMotorista(usuarioId: string) {
  const s = db();
  if (!s) return null;
  const { data } = await s.from("motoristas").select("codigo").eq("usuario_id", usuarioId).eq("status", "ativo").maybeSingle();
  return (data?.codigo as string) ?? null;
}


/**
 * Conta dona de um código de motorista (null quando o código foi pedido sem conta).
 * Usado para mostrar os números do QR só para o próprio motorista.
 */
export async function contaDoMotorista(codigo: string): Promise<string | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s.from("motoristas").select("usuario_id").eq("codigo", codigo).maybeSingle();
  falhou("contaDoMotorista", error);
  return (data?.usuario_id as string | null) ?? null;
}

/** Situação de um código de motorista. Sem banco (demonstração), todo código vale. */
export async function statusMotorista(codigo: string): Promise<MotoristaDaConta["status"] | null> {
  const s = db();
  if (!s) return "ativo";
  const { data, error } = await s.from("motoristas").select("status, ativo").eq("codigo", codigo).maybeSingle();
  falhou("statusMotorista", error);
  if (!data) return null;
  return data.status === "ativo" && !data.ativo ? "recusado" : (data.status as MotoristaDaConta["status"]);
}

/**
 * Pedido para ser motorista parceiro sem conta (enquanto o login não está ligado).
 * Fica "pendente" até a aprovação no /admin; um pedido por WhatsApp.
 */
export async function pedirMotoristaSemConta(d: { nome: string; telefone: string; aplicativo: string; carro: string; regiao: string | null }) {
  const s = db();
  if (!s) return { codigo: "DEMO", status: "pendente" as const, novo: true };
  const existente = await s.from("motoristas").select("codigo, status").eq("telefone", d.telefone).limit(1).maybeSingle();
  falhou("motorista", existente.error);
  if (existente.data) return { ...(existente.data as { codigo: string; status: MotoristaDaConta["status"] }), novo: false };
  const campos = { nome: d.nome, telefone: d.telefone, aplicativo: d.aplicativo, carro: d.carro, regiao_id: await idRegiao(s, d.regiao) };
  for (let i = 0; i < 5; i++) {
    const r = await s
      .from("motoristas")
      .insert({ ...campos, codigo: sugerirCodigo(d.nome), status: "pendente", ativo: false })
      .select("codigo, status")
      .single();
    if (!r.error) return { ...(r.data as { codigo: string; status: MotoristaDaConta["status"] }), novo: true };
    if (r.error.code !== "23505") falhou("pedirMotoristaSemConta", r.error);
  }
  throw new Error("Não deu para gerar um código livre.");
}

/** Cópia dos dados da conta (direito de acesso e portabilidade da LGPD). */
export async function dadosDaConta(id: string) {
  const s = db();
  if (!s) return null;
  const [u, p, o, m] = await Promise.all([
    s.from("usuarios").select("nome_publico, email, telefone, contratante_nome, contratante_tipo, plano, pro_ate, aceitou_termos_em, criado_em").eq("id", id).maybeSingle(),
    s.from("perfis").select("titulo, descricao, servicos, dias, preco_min_centavos, preco_max_centavos, unidade_preco, status, criado_em, atualizado_em, perfil_fotos(caminho, status, criado_em)").eq("usuario_id", id),
    s.from("oportunidades").select("titulo, descricao, quando, tipo, data_inicio, data_fim, remuneracao_centavos, unidade, requisitos, status, criado_em").eq("contratante_id", id),
    s.from("motoristas").select("codigo, nome, aplicativo, carro, status, criado_em").eq("usuario_id", id),
  ]);
  for (const r of [u, p, o, m]) falhou("dadosDaConta", r.error);
  // Partes que vieram depois (agenda, orçamentos, alertas): se a tabela ainda não existir, o resto do arquivo sai igual.
  const [agenda, orcamentos, alertas, edicoes] = await Promise.all([
    s.from("agenda_itens").select("dia, turno, hora, cliente, local, observacao, criado_em").eq("usuario_id", id),
    s.from("pedidos_orcamento").select("nome, telefone, descricao, quando, consentiu_em, criado_em").eq("usuario_id", id),
    u.data?.email ? s.from("alertas_busca").select("tipo, categoria, regiao, dia, tipo_vaga, termo, criado_em").eq("email", u.data.email) : { data: [] },
    s.from("edicoes_perfil").select("titulo, descricao, servicos, criado_em, perfis!inner(usuario_id)").eq("perfis.usuario_id", id),
  ]);
  return {
    conta: u.data,
    anuncios: p.data,
    mudancas_em_revisao: (edicoes.data ?? []).map(({ perfis: _p, ...x }) => x),
    vagas: o.data,
    motorista_parceiro: m.data,
    agenda: agenda.data ?? [],
    pedidos_de_orcamento: orcamentos.data ?? [],
    alertas_de_busca: alertas.data ?? [],
    gerado_em: new Date().toISOString(),
  };
}

/** Apaga a conta: anúncios (com as fotos guardadas), vagas, pedidos de orçamento, pedido de motorista e o login. */
export async function apagarConta(id: string, authId: string) {
  const s = db();
  if (!s) return;
  // As fotos ficam num bucket público: apagar só a linha do banco deixaria o arquivo acessível pelo link.
  const fotos = await s.from("perfil_fotos").select("caminho, perfis!inner(usuario_id)").eq("perfis.usuario_id", id);
  const caminhos = (fotos.data ?? []).map((f) => f.caminho as string);
  if (caminhos.length) {
    const r = await s.storage.from("fotos").remove(caminhos);
    if (r.error) console.error("[apagarConta] fotos não apagadas:", r.error.message);
  }
  // O pedido de orçamento guarda nome e WhatsApp; com a conta apagada, ele não deve ficar.
  const o = await s.from("pedidos_orcamento").delete().eq("usuario_id", id);
  if (o.error) console.error("[apagarConta] orçamentos:", o.error.message);
  // Fotos de documento ainda em análise ficam no Storage: apaga antes da conta.
  await apagarImagensIdentidade(id).catch((e) => console.error("[apagarConta] documentos:", e));
  // Alertas de busca e registros do WhatsApp ficam ligados ao e-mail e ao telefone, não à conta.
  await apagarDadosDeContato(s, id).catch((e) => console.error("[apagarConta] contato:", e));
  const m = await s.from("motoristas").delete().eq("usuario_id", id);
  falhou("apagar motorista", m.error);
  const u = await s.from("usuarios").delete().eq("id", id);
  falhou("apagar conta", u.error);
  // O login é apagado por último. Se falhar, tenta de novo; se ainda falhar, a equipe é avisada
  // (senão a pessoa entraria de novo e ganharia uma conta vazia, achando que nada foi apagado).
  let a = await s.auth.admin.deleteUser(authId);
  if (a.error) a = await s.auth.admin.deleteUser(authId);
  if (a.error) {
    console.error("[apagarConta] login não apagado:", a.error.message);
    const { avisarEquipe } = await import("./avisar");
    await avisarEquipe("login não apagado", [`A conta foi apagada, mas o login ${authId} não.`, "Apague à mão no Supabase: Authentication > Users."]).catch(() => {});
  }
}

/** Apaga o que fica guardado pelo e-mail e pelo telefone da conta, se nenhuma outra conta usa os mesmos. */
async function apagarDadosDeContato(s: SupabaseClient, id: string) {
  const { data: u } = await s.from("usuarios").select("email, telefone").eq("id", id).maybeSingle();
  const email = (u?.email as string | null)?.toLowerCase();
  const telefone = u?.telefone as string | null;
  if (email) {
    const outra = await s.from("usuarios").select("id", { count: "exact", head: true }).ilike("email", email).neq("id", id);
    if (!outra.count) await s.from("alertas_busca").delete().eq("email", email);
  }
  if (telefone) {
    const outra = await s.from("usuarios").select("id", { count: "exact", head: true }).eq("telefone", telefone).neq("id", id);
    if (!outra.count) {
      await s.from("telefones_confirmados").delete().eq("telefone", telefone);
      await s.from("codigos_telefone").delete().eq("telefone", telefone);
      await s.from("mensagens_whatsapp").delete().eq("telefone", telefone);
    }
  }
}

// Fotos dos trabalhos e pausa do anúncio ---------------------------------------------

/** O anúncio ativo da conta (o plano grátis tem 1). */
async function anuncioAtivo(s: SupabaseClient, usuarioId: string, id?: string) {
  let q = s.from("perfis").select("id").eq("usuario_id", usuarioId).neq("status", "oculto");
  if (id) q = q.eq("id", id);
  const { data, error } = await q.order("criado_em", { ascending: false }).limit(1).maybeSingle();
  falhou("anuncioAtivo", error);
  return (data?.id as string) ?? null;
}

/** Guarda a foto no Storage e deixa pendente de moderação. */
export async function adicionarFoto(usuarioId: string, bytes: Uint8Array, tipo: "image/jpeg" | "image/webp") {
  const s = db();
  if (!s) return { id: "demo" };
  const perfil = await anuncioAtivo(s, usuarioId);
  if (!perfil) throw new ErroConta("Crie seu anúncio antes de pôr fotos.", 400);
  const { count } = await s.from("perfil_fotos").select("id", { count: "exact", head: true }).eq("perfil_id", perfil).neq("status", "recusada");
  if ((count ?? 0) >= MAX_FOTOS) throw new ErroConta(`Cabem até ${MAX_FOTOS} fotos. Apague uma para pôr outra.`, 400);
  const caminho = `${perfil}/${crypto.randomUUID()}.${tipo === "image/webp" ? "webp" : "jpg"}`;
  const up = await s.storage.from("fotos").upload(caminho, bytes, { contentType: tipo, upsert: false });
  if (up.error) throw new Error(`upload: ${up.error.message}`);
  const { data, error } = await s.from("perfil_fotos").insert({ perfil_id: perfil, caminho }).select("id").single();
  // Sem a linha no banco, o arquivo ficaria solto no bucket público.
  if (error) await s.storage.from("fotos").remove([caminho]);
  falhou("adicionarFoto", error);
  return { id: data!.id as string };
}

export async function apagarFoto(usuarioId: string, fotoId: string) {
  const s = db();
  if (!s) return true;
  const { data } = await s.from("perfil_fotos").select("id, caminho, perfis!inner(usuario_id)").eq("id", fotoId).eq("perfis.usuario_id", usuarioId).maybeSingle();
  if (!data) return false;
  await s.storage.from("fotos").remove([data.caminho as string]);
  const { error } = await s.from("perfil_fotos").delete().eq("id", fotoId);
  falhou("apagarFoto", error);
  return true;
}

export async function pausarAnuncio(usuarioId: string, id: string, pausado: boolean) {
  const s = db();
  if (!s) return true;
  const { error, count } = await s.from("perfis").update({ pausado }, { count: "exact" }).eq("id", id).eq("usuario_id", usuarioId).neq("status", "oculto");
  falhou("pausarAnuncio", error);
  return (count ?? 0) > 0;
}
