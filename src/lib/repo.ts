import "server-only";
import { formatarCnpj, mascararCpf } from "./documento";
import { identificacoesDasContas } from "./identificacao";
import { habilitacoesDosPerfis } from "./habilitacoes";
import { conselhosExigidos, consultarConselho, exigeAntecedentes } from "./regras";
import { cache } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as demo from "./dados";
import type { Avaliacao, Dia, FiltroOportunidades, FiltroPerfis, Oportunidade, Perfil, Turno } from "./dados";
import * as pedidosDemo from "./pedidos";
import { erroDoBanco } from "./erros";
import type { Agenda } from "./quando";
import { ordenarComDestaque } from "./destaque";
import { anuncioFalaDe, combinaComBusca, entenderBusca } from "./busca";
import type { DadosMetas } from "./metas";
import { urlFoto } from "./fotos";
import { faltaMigracao, precisaRevisao, UNIDADES_PRECO } from "./edicao";

/**
 * Acesso aos dados do site.
 * Com NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY configurados, usa o
 * banco. Sem eles, usa os dados de demonstração de `dados.ts`.
 * Só roda no servidor: a chave de serviço nunca vai para o navegador.
 */

let cliente: SupabaseClient | null | undefined;

export function db(): SupabaseClient | null {
  if (cliente !== undefined) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cliente = url && chave ? createClient(url, chave, { auth: { persistSession: false } }) : null;
  return cliente;
}

export const modoDemonstracao = () => db() === null;

// Conversões ------------------------------------------------------------------

type LinhaPerfil = {
  id: string;
  nome: string;
  whatsapp: string;
  categoria: string;
  titulo: string;
  descricao: string;
  servicos: string[];
  regioes: string[];
  dias: string[];
  turnos?: string[] | null;
  preco_min_centavos: number | null;
  preco_max_centavos: number | null;
  unidade_preco: string;
  nivel_verificacao: number;
  destaque_ate: string | null;
  destaque_regioes?: string[] | null;
  contratado_por_vizinhos: number;
  nota_media: number | null;
  num_avaliacoes: number;
  pausado?: boolean;
  fotos?: string[];
  compareceu_vezes?: number;
  comparecimento_total?: number;
  responde_rapido?: number;
  fundador_em?: string | null;
};

type LinhaAvaliacao = {
  id?: string;
  resposta?: string | null;
  autor_rotulo: string;
  nota: number;
  criado_em: string;
  comentario: string | null;
  criterios: string[];
};

const reais = (c: number | null) => (c == null ? undefined : Math.round(c / 100));

export function linhaParaPerfil(l: LinhaPerfil, avaliacoes: Avaliacao[] = []): Perfil {
  return {
    id: l.id,
    nome: l.nome,
    categoria: l.categoria,
    titulo: l.titulo,
    descricao: l.descricao,
    servicos: l.servicos ?? [],
    regioes: l.regioes ?? [],
    dias: (l.dias ?? []) as Dia[],
    turnos: (l.turnos ?? []) as Turno[],
    precoMin: reais(l.preco_min_centavos),
    precoMax: reais(l.preco_max_centavos),
    unidadePreco: l.unidade_preco,
    verificacao: Math.min(3, Math.max(0, l.nivel_verificacao)) as Perfil["verificacao"],
    contratadoPorVizinhos: Number(l.contratado_por_vizinhos ?? 0),
    whatsapp: l.whatsapp,
    destaqueAte: l.destaque_ate?.slice(0, 10),
    destaqueRegioes: l.destaque_regioes ?? undefined,
    pausado: !!l.pausado,
    fotos: (l.fotos ?? []).map(urlFoto),
    respondeRapido: Number(l.responde_rapido ?? 0),
    fundador: !!l.fundador_em,
    comparecimento: Number(l.comparecimento_total ?? 0) > 0 ? { foi: Number(l.compareceu_vezes ?? 0), total: Number(l.comparecimento_total) } : undefined,
    // Na listagem, a média vem pronta da visão; repetimos a nota para os cartões calcularem igual.
    avaliacoes: avaliacoes.length
      ? avaliacoes
      : Array.from({ length: Number(l.num_avaliacoes ?? 0) }, () => ({
          autor: "",
          nota: Number(l.nota_media ?? 0),
          data: "",
          comentario: "",
          criterios: [],
        })),
  };
}

export function linhaParaAvaliacao(l: LinhaAvaliacao): Avaliacao {
  return {
    autor: l.autor_rotulo,
    nota: l.nota,
    data: l.criado_em.slice(0, 10),
    comentario: l.comentario ?? "",
    criterios: l.criterios ?? [],
    id: l.id,
    resposta: l.resposta ?? undefined,
  };
}

type LinhaOportunidade = {
  id: string;
  contratante_nome: string;
  whatsapp: string;
  categoria: string;
  regiao: string;
  titulo: string;
  descricao: string;
  quando: string;
  remuneracao_centavos: number | null;
  unidade: string;
  requisitos: string | null;
  destaque: boolean;
  criado_em: string;
  tipo?: string | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  data_flexivel?: boolean | null;
};

export function linhaParaOportunidade(l: LinhaOportunidade): Oportunidade {
  return {
    id: l.id,
    contratante: l.contratante_nome,
    categoria: l.categoria,
    regiao: l.regiao,
    titulo: l.titulo,
    descricao: l.descricao,
    quando: l.quando,
    remuneracao: reais(l.remuneracao_centavos),
    unidade: l.unidade,
    requisitos: l.requisitos ?? undefined,
    whatsapp: l.whatsapp,
    destaque: l.destaque,
    publicadaEm: l.criado_em.slice(0, 10),
    tipo: (l.tipo as Oportunidade["tipo"]) ?? "diaria",
    dataInicio: l.data_inicio ?? undefined,
    dataFim: l.data_fim ?? undefined,
    dataFlexivel: !!l.data_flexivel,
  };
}

/** Telefone digitado ("(61) 9 9999-0000") para o formato do banco ("5561999990000"). */
export function normalizarTelefone(t: string): string | null {
  let d = t.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  // 55 + DDD (dois dígitos, sem zero) + fixo de 8 dígitos (2 a 5) ou celular de 9 dígitos (começa com 9).
  return /^55[1-9][1-9](?:[2-5]\d{7}|9\d{8})$/.test(d) ? d : null;
}

function falhou(contexto: string, erro: { message: string } | null) {
  if (erro) throw new Error(`${contexto}: ${erro.message}`);
}

// Leitura ---------------------------------------------------------------------

export async function listarPerfis(f: FiltroPerfis): Promise<Perfil[]> {
  const s = db();
  if (!s) return demo.buscarPerfis(f);
  // O texto é entendido aqui (acento, erro de digitação, serviços, cidade), não por um filtro do banco.
  const busca = f.q?.trim() ? entenderBusca(f.q) : null;
  f = { ...f, regiao: f.regiao || busca?.regiao };
  let q = s.from("vw_perfis").select("*").eq("status", "publicado");
  if (f.categoria) q = q.eq("categoria", f.categoria);
  if (f.regiao) q = q.contains("regioes", [f.regiao]);
  if (f.dia) q = q.contains("dias", [f.dia]);
  const { data, error } = await q.limit(500);
  falhou("listarPerfis", error);
  const hoje = new Date().toISOString().slice(0, 10);
  const comparar = (a: Perfil, b: Perfil) => {
    // Anúncio em pausa continua aparecendo, mas depois dos disponíveis.
    if (!!a.pausado !== !!b.pausado) return a.pausado ? 1 : -1;
    // Quem escreveu no anúncio exatamente o que foi procurado vem antes de quem só tem a mesma profissão.
    const fala = busca ? Number(anuncioFalaDe(b, busca.termos)) - Number(anuncioFalaDe(a, busca.termos)) : 0;
    return fala || pontuacao(b) - pontuacao(a);
  };
  const achados = (data as LinhaPerfil[]).map((l) => linhaParaPerfil(l)).filter((p) => !busca || combinaComBusca(p, busca));
  return ordenarComDestaque(achados, f, comparar, hoje);
}

function pontuacao(p: Perfil) {
  return p.verificacao * 0.5 + (demo.mediaNotas(p) ?? 3.5);
}

// cache: a página e o título (generateMetadata) fazem uma consulta só.
export const obterPerfil = cache(async (id: string): Promise<Perfil | null> => {
  const s = db();
  if (!s) return demo.perfilPorId(id);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await s.from("vw_perfis").select("*").eq("id", id).eq("status", "publicado").maybeSingle();
  falhou("obterPerfil", error);
  if (!data) return null;
  const av = await s
    .from("vw_avaliacoes_publicas")
    .select("id, resposta, autor_rotulo, nota, criado_em, comentario, criterios")
    .eq("perfil_id", id)
    .eq("papel", "profissional")
    .order("criado_em", { ascending: false })
    .limit(50);
  falhou("avaliacoes", av.error);
  return linhaParaPerfil(data as LinhaPerfil, (av.data as LinhaAvaliacao[]).map(linhaParaAvaliacao));
});

/** Conta uma busca (só profissão, cidade e se digitou algo; nunca o texto). Falhas são ignoradas. */
export async function registrarBusca(categoria: string | undefined, regiao: string | undefined, comTexto: boolean) {
  const s = db();
  if (!s) return;
  const { error } = await s.rpc("registrar_busca", { p_categoria: categoria ?? "", p_regiao: regiao ?? "", p_com_texto: comTexto });
  if (error) console.error("[busca]", error.message);
}

/** Soma uma visita ao perfil (para o "Meu desempenho"). Falhas são ignoradas. */
export async function registrarVisitaPerfil(id: string) {
  const s = db();
  if (!s || !/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await s.rpc("registrar_visita_perfil", { p_perfil: id });
  if (error) console.error("[visita]", error.message);
}

export async function listarOportunidades(f: FiltroOportunidades): Promise<Oportunidade[]> {
  const s = db();
  if (!s) return demo.buscarOportunidades(f);
  let q = s.from("vw_oportunidades").select("*").eq("status", "aberta");
  if (f.categoria) q = q.eq("categoria", f.categoria);
  if (f.regiao) q = q.eq("regiao", f.regiao);
  if (f.tipo) q = q.eq("tipo", f.tipo);
  const { data, error } = await q.order("destaque", { ascending: false }).order("criado_em", { ascending: false }).limit(300);
  falhou("listarOportunidades", error);
  // Período, vagas vencidas e ordenação: mesma regra da demonstração, sobre os registros do banco.
  return demo.filtrarOportunidades((data as LinhaOportunidade[]).map(linhaParaOportunidade), f);
}

// cache: a página e o título (generateMetadata) fazem uma consulta só.
export const obterOportunidade = cache(async (id: string): Promise<Oportunidade | null> => {
  const s = db();
  if (!s) return demo.oportunidadePorId(id);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await s.from("vw_oportunidades").select("*").eq("id", id).eq("status", "aberta").maybeSingle();
  falhou("obterOportunidade", error);
  return data ? linhaParaOportunidade(data as LinhaOportunidade) : null;
});

// Pedidos de contato e "Fechou?" -----------------------------------------------

export type Papel = "contratante" | "profissional";
/**
 * Quem está respondendo a um contato. Quem clicou no WhatsApp usa o link do próprio contato;
 * quem publicou (dono) só entra com o token que chega pelo WhatsApp.
 * No perfil, quem clica é o contratante; na vaga, é o profissional.
 */
export type ResumoPedido = { id: string; nomeProfissional: string | null; tituloVaga: string | null; papel: Papel; lado: "dono" | "clicou"; token: string | null };

/** Dono de um anúncio (perfil) ou de uma vaga. */
export async function donoDoAlvo(s: SupabaseClient, tipo: "perfil" | "vaga", id: string): Promise<string | null> {
  const r =
    tipo === "perfil"
      ? await s.from("perfis").select("usuario_id").eq("id", id).maybeSingle()
      : await s.from("oportunidades").select("usuario_id:contratante_id").eq("id", id).maybeSingle();
  return (r.data?.usuario_id as string | undefined) ?? null;
}

/**
 * Motorista do QR (cookie de origem) a quem o contato ou o pagamento conta.
 * Não conta quando a própria conta do motorista é uma das partes: senão daria para ganhar comissão
 * pondo o próprio código no navegador e chamando ou pagando o próprio anúncio.
 */
export async function motoristaDaOrigem(s: SupabaseClient, codigo: string | undefined, partes: (string | null | undefined)[]) {
  if (!codigo) return null;
  const { data } = await s.from("motoristas").select("id, usuario_id").eq("codigo", codigo).eq("status", "ativo").maybeSingle();
  if (!data) return null;
  if (data.usuario_id && partes.some((p) => p && p === data.usuario_id)) return null;
  return { id: data.id as string };
}

export async function criarPedido(d: { perfilId?: string; oportunidadeId?: string; motorista?: string; usuarioId?: string | null }) {
  const s = db();
  if (!s) {
    const ok = (d.perfilId && demo.perfilPorId(d.perfilId)) || (d.oportunidadeId && demo.oportunidadePorId(d.oportunidadeId));
    return ok ? { ...pedidosDemo.criarPedido(d), whatsapp: (d.perfilId ? demo.perfilPorId(d.perfilId)?.whatsapp : demo.oportunidadePorId(d.oportunidadeId!)?.whatsapp) ?? null } : null;
  }
  const perfil = d.perfilId ? await obterPerfil(d.perfilId) : null;
  const vaga = !perfil && d.oportunidadeId ? await obterOportunidade(d.oportunidadeId) : null;
  if (!perfil && !vaga) return null;
  const motorista = await motoristaDaOrigem(s, d.motorista, [d.usuarioId, await donoDoAlvo(s, perfil ? "perfil" : "vaga", (perfil ? d.perfilId : d.oportunidadeId)!)]);
  const { data, error } = await s
    .from("pedidos_contato")
    .insert({
      perfil_id: perfil ? d.perfilId : null,
      oportunidade_id: vaga ? d.oportunidadeId : null,
      motorista_id: motorista?.id ?? null,
      usuario_id: d.usuarioId ?? null,
      // Diária com data marcada: o dia do serviço já fica registrado para a confirmação da véspera.
      data_servico: vaga?.dataInicio && !vaga.dataFlexivel ? vaga.dataInicio : null,
    })
    .select("id, perguntar_em")
    .single();
  falhou("criarPedido", error);
  // O número só sai daqui, depois de registrar o pedido: ele não vai escrito em nenhuma página.
  return { id: data!.id as string, perguntarEm: data!.perguntar_em as string, whatsapp: (perfil?.whatsapp ?? vaga?.whatsapp ?? null) as string | null };
}

type LinhaPedidoResumo = {
  id: string;
  token_dono: string;
  token_clicou: string;
  perfil_id: string | null;
  perfis: { usuarios: { nome_publico: string } } | null;
  oportunidades: { titulo: string } | null;
};

function resumir(d: LinhaPedidoResumo, token?: string | null): ResumoPedido | null {
  const clicou: Papel = d.perfil_id ? "contratante" : "profissional";
  const dono: Papel = clicou === "contratante" ? "profissional" : "contratante";
  let lado: "dono" | "clicou" = "clicou";
  if (token) {
    if (token === d.token_dono) lado = "dono";
    else if (token !== d.token_clicou) return null;
  }
  const papel = lado === "dono" ? dono : clicou;
  return { id: d.id, nomeProfissional: d.perfis?.usuarios.nome_publico ?? null, tituloVaga: d.oportunidades?.titulo ?? null, papel, lado, token: token ?? null };
}

const COLUNAS_PEDIDO = "id, token_dono, token_clicou, perfil_id, perfis(usuarios(nome_publico)), oportunidades(titulo)";

/** Sem token: visão de quem clicou. Com token: a parte dona do token (token errado = não encontrado). */
export async function obterPedido(id: string, token?: string | null): Promise<ResumoPedido | null> {
  const s = db();
  if (!s) {
    const p = pedidosDemo.pedidoPorId(id);
    const perfil = demo.perfilPorId(p?.perfilId ?? "p1");
    return { id, nomeProfissional: perfil?.nome ?? null, tituloVaga: null, papel: "contratante", lado: "clicou", token: null };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await s.from("pedidos_contato").select(COLUNAS_PEDIDO).eq("id", id).maybeSingle();
  falhou("obterPedido", error);
  return data ? resumir(data as unknown as LinhaPedidoResumo, token) : null;
}

/** Link curto do WhatsApp: /f/<token>. */
export async function pedidoPorToken(token: string): Promise<ResumoPedido | null> {
  const s = db();
  if (!s || !/^[0-9a-f]{32}$/.test(token)) return null;
  const { data, error } = await s.from("pedidos_contato").select(COLUNAS_PEDIDO).or(`token_dono.eq.${token},token_clicou.eq.${token}`).maybeSingle();
  falhou("pedidoPorToken", error);
  return data ? resumir(data as unknown as LinhaPedidoResumo, token) : null;
}

export type RespostaFechou = "fechou" | "ainda_nao" | "nao_fechou";
const outroPapel = (p: Papel): Papel => (p === "contratante" ? "profissional" : "contratante");

/**
 * Só avalia quem confirmou que o serviço fechou. Quem responde como contratante avalia o profissional,
 * e vice-versa. Na demonstração, sempre pode.
 */
export async function podeAvaliar(pedido: ResumoPedido) {
  const s = db();
  if (!s) return true;
  const { data, error } = await s.from("pedidos_contato").select("estado_contratante, estado_profissional").eq("id", pedido.id).maybeSingle();
  falhou("podeAvaliar", error);
  if (!data) return false;
  return (pedido.papel === "contratante" ? data.estado_contratante : data.estado_profissional) === "fechou";
}
export const papelAvaliado = (pedido: ResumoPedido) => outroPapel(pedido.papel);

export async function responderFechou(pedido: ResumoPedido, resposta: RespostaFechou) {
  const s = db();
  if (!s) return !!pedidosDemo.responderPedido(pedido.id, resposta === "ainda_nao" ? "aberto" : resposta);
  const campo = pedido.papel === "contratante" ? "estado_contratante" : "estado_profissional";
  // "Ainda não": volta a perguntar em 3 dias para este lado.
  const extra =
    resposta === "ainda_nao"
      ? { perguntar_em: new Date(Date.now() + 3 * 86400000).toISOString(), perguntado_em: null, [pedido.lado === "dono" ? "avisado_dono_em" : "avisado_clicou_em"]: null }
      : { perguntado_em: new Date().toISOString() };
  const { error, count } = await s
    .from("pedidos_contato")
    .update({ [campo]: resposta, ...extra }, { count: "exact" })
    .eq("id", pedido.id);
  falhou("responderFechou", error);
  return (count ?? 0) > 0;
}

/** Quem clicou pode deixar o número (com consentimento) para receber o "Fechou?" — só no primeiro dia. */
export async function guardarTelefoneDoClique(id: string, telefone: string) {
  const s = db();
  if (!s || !/^[0-9a-f-]{36}$/i.test(id)) return false;
  const { error, count } = await s
    .from("pedidos_contato")
    .update({ telefone_clicou: telefone }, { count: "exact" })
    .eq("id", id)
    .is("telefone_clicou", null)
    .gte("criado_em", new Date(Date.now() - 86400000).toISOString());
  falhou("guardarTelefoneDoClique", error);
  return (count ?? 0) > 0;
}

// Escrita ---------------------------------------------------------------------

async function usuarioPorTelefone(s: SupabaseClient, telefone: string, nome: string, motorista?: string) {
  const existente = await s.from("usuarios").select("id").eq("telefone", telefone).is("auth_id", null).limit(1).maybeSingle();
  falhou("usuario", existente.error);
  if (existente.data) return existente.data.id as string;
  const origem = motorista ? (await s.from("motoristas").select("id").eq("codigo", motorista).maybeSingle()).data : null;
  const novo = await s
    .from("usuarios")
    .insert({ nome_publico: nome, telefone, aceitou_termos_em: new Date().toISOString(), origem_motorista: origem?.id ?? null })
    .select("id")
    .single();
  falhou("criar usuario", novo.error);
  return novo.data!.id as string;
}

async function idCategoria(s: SupabaseClient, slug: string) {
  const { data } = await s.from("categorias").select("id").eq("slug", slug).maybeSingle();
  if (!data) throw new Error("Categoria inválida");
  return data.id as number;
}

export type NovoPerfil = {
  nome: string;
  telefone: string;
  tipo: "servicos" | "trabalho";
  categoria: string;
  titulo: string;
  descricao: string;
  servicos: string[];
  regioes: string[];
  dias: string[];
  turnos?: string[];
  precoMin: number | null;
  precoMax: number | null;
  unidadePreco: string;
  geradoPorIa: boolean;
  motorista?: string;
  /** Conta logada (com login ligado). Sem ela, o usuário é achado pelo telefone. */
  usuarioId?: string;
  /** Editar este anúncio da conta em vez de criar outro. */
  editarId?: string;
  /** Edição que não pode esperar com a versão antiga no ar (ex.: trocou o registro no conselho). */
  tirarDoAr?: boolean;
};

/** no_ar: a mudança já vale. mudanca_em_revisao: a versão aprovada segue no ar. em_revisao: só aparece depois de aprovado. */
export type SituacaoPublicacao = "no_ar" | "mudanca_em_revisao" | "em_revisao";

/** Anúncio recusado com "pedir ajuste": a pessoa pode corrigir e mandar de novo. */
async function podeCorrigir(s: SupabaseClient, perfilId: string) {
  const { data, error } = await s.from("recados_moderacao").select("pode_corrigir").eq("perfil_id", perfilId).maybeSingle();
  if (error && !faltaMigracao(error)) falhou("recado", error);
  return data?.pode_corrigir === true;
}

/** Mandou de novo ou foi aprovado: o recado antigo não vale mais. */
async function limparRecado(s: SupabaseClient, coluna: "perfil_id" | "oportunidade_id", id: string) {
  const { error } = await s.from("recados_moderacao").delete().eq(coluna, id);
  if (error && !faltaMigracao(error)) falhou("limpar recado", error);
}

/** Tira a mudança que esperava aprovação (se a tabela ainda não existe, não há o que tirar). */
async function descartarEdicao(s: SupabaseClient, perfilId: string) {
  const { error } = await s.from("edicoes_perfil").delete().eq("perfil_id", perfilId);
  if (error && !faltaMigracao(error)) falhou("descartarEdicao", error);
}

/**
 * Edição de um anúncio publicado, sem tirá-lo do ar. Preço, dias e turnos mudam na hora;
 * o resto fica em edicoes_perfil até a aprovação. Devolve null quando a edição precisa seguir o caminho antigo
 * (anúncio ainda em revisão, ou banco sem a migração).
 */
async function editarSemTirarDoAr(s: SupabaseClient, usuarioId: string, categoriaId: number, p: NovoPerfil): Promise<SituacaoPublicacao | null> {
  const { data, error } = await s
    .from("perfis")
    .select("tipo, titulo, descricao, servicos, unidade_preco, categorias(slug), perfil_regioes(regioes(slug))")
    .eq("id", p.editarId!)
    .eq("usuario_id", usuarioId)
    .eq("status", "publicado")
    .maybeSingle();
  falhou("anuncio no ar", error);
  if (!data) return null;
  const a = data as unknown as {
    tipo: string; titulo: string; descricao: string; servicos: string[] | null; unidade_preco: string;
    categorias: { slug: string } | null; perfil_regioes: { regioes: { slug: string } | null }[];
  };
  const servicos = p.servicos.slice(0, 10);
  const revisar = precisaRevisao(
    {
      tipo: a.tipo, categoria: a.categorias?.slug ?? "", titulo: a.titulo, descricao: a.descricao, servicos: a.servicos ?? [],
      regioes: a.perfil_regioes.map((r) => r.regioes?.slug).filter((x): x is string => !!x), unidadePreco: a.unidade_preco,
    },
    { ...p, servicos },
  );
  if (revisar) {
    const { data: rs, error: er } = await s.from("regioes").select("id").in("slug", p.regioes);
    falhou("regioes da edição", er);
    const { error: e } = await s.from("edicoes_perfil").upsert(
      {
        perfil_id: p.editarId, versao: crypto.randomUUID(), categoria_id: categoriaId, tipo: p.tipo, titulo: p.titulo, descricao: p.descricao,
        servicos, unidade_preco: p.unidadePreco, regioes: (rs ?? []).map((r) => r.id), criado_em: new Date().toISOString(),
      },
      { onConflict: "perfil_id" },
    );
    if (faltaMigracao(e)) return null;
    falhou("guardar edição", e);
  }
  const { error: eu } = await s
    .from("perfis")
    .update({
      dias: p.dias,
      turnos: p.turnos ?? [],
      preco_min_centavos: p.precoMin == null ? null : p.precoMin * 100,
      preco_max_centavos: p.precoMax == null ? null : p.precoMax * 100,
      ...(UNIDADES_PRECO.includes(p.unidadePreco) ? { unidade_preco: p.unidadePreco } : {}),
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", p.editarId!)
    .eq("usuario_id", usuarioId)
    .eq("status", "publicado");
  falhou("mudar preço e dias", eu);
  await limparRecado(s, "perfil_id", p.editarId!);
  if (revisar) return "mudanca_em_revisao";
  // Voltou ao texto que está no ar: a mudança que esperava não vale mais.
  await descartarEdicao(s, p.editarId!);
  return "no_ar";
}

/** Publica o perfil "em revisão": só aparece na busca depois de aprovado no /admin. Na edição, veja editarSemTirarDoAr. */
export async function publicarPerfil(p: NovoPerfil): Promise<{ id: string; usuarioId?: string; situacao: SituacaoPublicacao } | null> {
  const s = db();
  if (!s) return { id: "demo", situacao: "em_revisao" };
  const usuario = p.usuarioId ?? (await usuarioPorTelefone(s, p.telefone, p.nome, p.motorista));
  const categoriaId = await idCategoria(s, p.categoria);
  if (p.editarId && !p.tirarDoAr) {
    const situacao = await editarSemTirarDoAr(s, usuario, categoriaId, p);
    if (situacao) return { id: p.editarId, usuarioId: usuario, situacao };
  }
  const campos = {
    usuario_id: usuario,
    categoria_id: categoriaId,
    tipo: p.tipo,
    titulo: p.titulo,
    descricao: p.descricao,
    servicos: p.servicos.slice(0, 10),
    dias: p.dias,
    turnos: p.turnos ?? [],
    preco_min_centavos: p.precoMin == null ? null : p.precoMin * 100,
    preco_max_centavos: p.precoMax == null ? null : p.precoMax * 100,
    unidade_preco: p.unidadePreco,
    gerado_por_ia: p.geradoPorIa,
  };
  let id: string;
  if (p.editarId) {
    // Aqui a edição volta inteira para revisão. Anúncio escondido pela moderação não pode ser editado.
    const { data, error } = await s
      .from("perfis")
      .update({ ...campos, status: "em_revisao", atualizado_em: new Date().toISOString() })
      .eq("id", p.editarId)
      .eq("usuario_id", usuario)
      .in("status", (await podeCorrigir(s, p.editarId)) ? ["em_revisao", "publicado", "oculto"] : ["em_revisao", "publicado"])
      .select("id")
      .maybeSingle();
    erroDoBanco("editarPerfil", error);
    if (!data) return null;
    id = data.id as string;
    await Promise.all([descartarEdicao(s, id), limparRecado(s, "perfil_id", id)]);
    const del = await s.from("perfil_regioes").delete().eq("perfil_id", id);
    falhou("limpar regioes", del.error);
  } else {
    const { data, error } = await s.from("perfis").insert(campos).select("id").single();
    erroDoBanco("publicarPerfil", error);
    id = data!.id as string;
  }
  if (p.regioes.length) {
    const { data: rs } = await s.from("regioes").select("id, slug").in("slug", p.regioes);
    const ins = await s.from("perfil_regioes").insert((rs ?? []).map((r) => ({ perfil_id: id, regiao_id: r.id })));
    falhou("regioes do perfil", ins.error);
  }
  return { id, usuarioId: usuario, situacao: "em_revisao" };
}

export type NovaVaga = {
  quem: string;
  telefone: string;
  titulo: string;
  categoria: string;
  regiao: string;
  quando: string;
  valor: number | null;
  unidade: string;
  descricao: string;
  requisitos: string;
  motorista?: string;
  usuarioId?: string;
  tipo?: string;
  agenda?: Agenda;
};

export async function publicarVaga(v: NovaVaga): Promise<{ id: string } | null> {
  const s = db();
  if (!s) return { id: "demo" };
  const usuario = v.usuarioId ?? (await usuarioPorTelefone(s, v.telefone, v.quem.slice(0, 60), v.motorista));
  const { data: regiao } = await s.from("regioes").select("id").eq("slug", v.regiao).maybeSingle();
  if (!regiao) throw new Error("Cidade inválida");
  const { data, error } = await s
    .from("oportunidades")
    .insert({
      contratante_id: usuario,
      contratante_nome: v.quem,
      categoria_id: await idCategoria(s, v.categoria),
      regiao_id: regiao.id,
      titulo: v.titulo,
      descricao: v.descricao,
      quando: v.quando,
      tipo: v.tipo ?? "diaria",
      ...(v.agenda
        ? {
            data_inicio: v.agenda.dataFlexivel ? null : v.agenda.dataInicio,
            data_fim: v.agenda.dataFlexivel ? null : v.agenda.dataFim,
            hora_inicio: v.agenda.horarioACombinar ? null : v.agenda.horaInicio,
            hora_fim: v.agenda.horarioACombinar ? null : v.agenda.horaFim,
            data_flexivel: v.agenda.dataFlexivel,
            horario_a_combinar: v.agenda.horarioACombinar,
          }
        : {}),
      remuneracao_centavos: v.valor == null ? null : v.valor * 100,
      unidade: v.unidade,
      requisitos: v.requisitos || null,
    })
    .select("id")
    .single();
  erroDoBanco("publicarVaga", error);
  return { id: data!.id as string };
}

export type NovaAvaliacao = {
  pedidoId: string;
  papel: "profissional" | "contratante";
  autor: string;
  nota: number;
  criterios: string[];
  comentario: string;
};

export async function enviarAvaliacao(a: NovaAvaliacao) {
  const s = db();
  if (!s) return true;
  const criterios = a.criterios.slice(0, 8);
  const comentario = a.comentario || null;
  const { data: atual, error: e1 } = await s.from("avaliacoes").select("nota, criterios, comentario").eq("pedido_id", a.pedidoId).eq("papel", a.papel).maybeSingle();
  falhou("avaliacao atual", e1);
  // Reenvio igual (toque duplo, página aberta de novo): nada muda, nem a aprovação.
  if (atual && atual.nota === a.nota && (atual.comentario ?? null) === comentario && JSON.stringify(atual.criterios ?? []) === JSON.stringify(criterios)) return true;
  const { error } = await s.from("avaliacoes").upsert(
    {
      pedido_id: a.pedidoId,
      papel: a.papel,
      autor_rotulo: a.autor,
      nota: a.nota,
      criterios,
      comentario,
      // Avaliação mudada volta para a fila: o texto novo nunca aparece com a aprovação do antigo.
      moderacao: "pendente",
    },
    { onConflict: "pedido_id,papel" },
  );
  falhou("enviarAvaliacao", error);
  return true;
}

export async function enviarDenuncia(d: { alvoTipo: string; alvoId?: string; motivo: string; detalhe?: string }) {
  const s = db();
  if (!s) return true;
  const { error } = await s.from("denuncias").insert({
    alvo_tipo: ["perfil", "oportunidade", "avaliacao"].includes(d.alvoTipo) ? d.alvoTipo : "outro",
    alvo_id: d.alvoId && /^[0-9a-f-]{36}$/i.test(d.alvoId) ? d.alvoId : null,
    motivo: d.motivo,
    detalhe: d.detalhe || null,
  });
  falhou("enviarDenuncia", error);
  return true;
}

// Motoristas ------------------------------------------------------------------

export type SemanaMotorista = { semana: string; acessos: number; cadastros: number; contatos: number };

export async function metricasMotorista(codigo: string): Promise<SemanaMotorista[] | null> {
  const s = db();
  if (!s) return null;
  const { data: m } = await s.from("motoristas").select("id").eq("codigo", codigo).maybeSingle();
  if (!m) return [];
  const { data, error } = await s.rpc("metricas_motorista", { p_codigo: codigo });
  falhou("metricasMotorista", error);
  return (data as { semana: string; acessos: number; cadastros: number; contatos: number }[]).map((l) => ({
    semana: l.semana,
    acessos: Number(l.acessos),
    cadastros: Number(l.cadastros),
    contatos: Number(l.contatos),
  }));
}

// Moderação -------------------------------------------------------------------

/** Dados de habilitação de um anúncio na fila (registro, certidões), para a equipe conferir. */
export type HabilitacaoFila = {
  conselhos: string[] | null;
  registro: string | null;
  registroConferido: boolean;
  consultar: string | null;
  assistenteMei: boolean;
  antecedentes: boolean;
  certidaoPf: string | null;
  certidaoEstadual: string | null;
  antecedentesConferidos: boolean;
  atencao: string[];
  outros: boolean;
};
/** O que está sendo aprovado, por inteiro, com o WhatsApp para confirmar com a pessoa. */
export type ConteudoFila = { nome: string; whatsapp: string | null; descricao: string; servicos: string[]; linhas: { rotulo: string; valor: string }[] };
/** Edição de anúncio no ar: como está e como fica. */
export type MudancaFila = { rotulo: string; antes: string; depois: string };
export type ItemModeracao = {
  id: string;
  tipo: "perfil" | "edicao" | "vaga" | "avaliacao" | "denuncia" | "motorista" | "foto";
  titulo: string;
  detalhe: string;
  imagem?: string;
  codigo?: string;
  habilitacao?: HabilitacaoFila;
  conteudo?: ConteudoFila;
  mudancas?: MudancaFila[];
  /** Versão da edição que a equipe leu. */
  versao?: string;
  /** Conta por trás do item, para bloquear quem age de má-fé. */
  conta?: { id: string; nome: string };
};

type LinhaFilaPerfil = {
  id: string; usuario_id: string; nome: string; whatsapp: string | null; tipo: string; titulo: string; descricao: string; categoria: string; servicos: string[] | null;
  regioes: string[] | null; dias: string[] | null; turnos: string[] | null; preco_min_centavos: number | null; preco_max_centavos: number | null;
  unidade_preco: string; nivel_verificacao: number;
};
const COLUNAS_FILA = "id, usuario_id, nome, whatsapp, tipo, titulo, descricao, categoria, servicos, regioes, dias, turnos, preco_min_centavos, preco_max_centavos, unidade_preco, nivel_verificacao";
const nomesRegioes = (r: string[] | null) => (r ?? []).map(demo.nomeRegiao).join(", ");
const nomeTipoAnuncio = (t: string) => (t === "trabalho" ? "Procura diárias e freelas" : "Oferece serviços");

function conteudoDoPerfil(x: LinhaFilaPerfil): ConteudoFila {
  const dias = (x.dias ?? []).map((d) => demo.dias.find((y) => y.slug === d)?.nome ?? d).join(", ");
  const turnos = demo.textoTurnos((x.turnos ?? []) as Turno[]);
  return {
    nome: x.nome,
    whatsapp: x.whatsapp,
    descricao: x.descricao,
    servicos: x.servicos ?? [],
    linhas: [
      { rotulo: "Tipo", valor: nomeTipoAnuncio(x.tipo) },
      { rotulo: "Profissão", valor: demo.nomeCategoria(x.categoria) },
      { rotulo: "Preço", valor: demo.faixaPreco({ precoMin: reais(x.preco_min_centavos), precoMax: reais(x.preco_max_centavos), unidadePreco: x.unidade_preco }) },
      { rotulo: "Atende", valor: [dias, turnos].filter(Boolean).join(" · ") || "Dias a combinar" },
    ],
  };
}

type LinhaEdicao = {
  perfil_id: string; versao: string; tipo: string; titulo: string; descricao: string; servicos: string[] | null; unidade_preco: string; regioes: number[]; categorias: { slug: string } | null;
};

/** Edições de anúncios no ar que esperam aprovação, já com o anúncio atual. Sem a migração, nenhuma. */
async function edicoesPendentes(s: SupabaseClient): Promise<{ antes: LinhaFilaPerfil; depois: LinhaFilaPerfil; versao: string }[]> {
  const { data, error } = await s
    .from("edicoes_perfil")
    .select("perfil_id, versao, tipo, titulo, descricao, servicos, unidade_preco, regioes, categorias(slug)")
    .order("criado_em")
    .limit(100);
  if (faltaMigracao(error)) return [];
  falhou("fila edições", error);
  const linhas = (data ?? []) as unknown as LinhaEdicao[];
  if (!linhas.length) return [];
  const [p, r] = await Promise.all([
    s.from("vw_perfis").select(COLUNAS_FILA).eq("status", "publicado").in("id", linhas.map((l) => l.perfil_id)),
    s.from("regioes").select("id, slug"),
  ]);
  falhou("anúncios das edições", p.error);
  falhou("regiões das edições", r.error);
  const slug = new Map((r.data ?? []).map((x) => [x.id as number, x.slug as string]));
  const atuais = new Map(((p.data ?? []) as unknown as LinhaFilaPerfil[]).map((x) => [x.id, x]));
  return linhas.flatMap((l) => {
    const antes = atuais.get(l.perfil_id);
    if (!antes) return [];
    const depois = {
      ...antes, tipo: l.tipo, titulo: l.titulo, descricao: l.descricao, servicos: l.servicos, unidade_preco: l.unidade_preco,
      categoria: l.categorias?.slug ?? antes.categoria, regioes: l.regioes.map((x) => slug.get(x)).filter((x): x is string => !!x),
    };
    return [{ antes, depois, versao: l.versao }];
  });
}

/** Só o que mudou, para a equipe não precisar comparar o anúncio inteiro. */
export function mudancasDaEdicao(antes: LinhaFilaPerfil, depois: LinhaFilaPerfil): MudancaFila[] {
  const partes: [string, (x: LinhaFilaPerfil) => string][] = [
    ["Tipo", (x) => nomeTipoAnuncio(x.tipo)],
    ["Profissão", (x) => demo.nomeCategoria(x.categoria)],
    ["Título", (x) => x.titulo],
    ["Descrição", (x) => x.descricao],
    ["Serviços", (x) => [...(x.servicos ?? [])].sort().join(", ") || "Nenhum"],
    ["Cidades", (x) => [...(x.regioes ?? [])].map(demo.nomeRegiao).sort().join(", ")],
    ["Cobra", (x) => x.unidade_preco],
  ];
  return partes.map(([rotulo, f]) => ({ rotulo, antes: f(antes), depois: f(depois) })).filter((m) => m.antes !== m.depois);
}

export async function filaModeracao(): Promise<ItemModeracao[] | null> {
  const s = db();
  if (!s) return null;
  const [p, o, a, d, m, f, edicoes] = await Promise.all([
    s.from("vw_perfis").select(COLUNAS_FILA).eq("status", "em_revisao").limit(100),
    s.from("vw_oportunidades").select("id, contratante_nome, whatsapp, titulo, descricao, categoria, regiao, quando, remuneracao_centavos, unidade, requisitos").eq("status", "em_revisao").limit(100),
    s.from("avaliacoes").select("id, papel, nota, comentario, criterios").eq("moderacao", "pendente").limit(100),
    s.from("denuncias").select("id, alvo_tipo, alvo_id, motivo, detalhe").eq("resolvida", false).limit(100),
    s.from("motoristas").select("id, codigo, nome, telefone, aplicativo, carro").eq("status", "pendente").limit(100),
    s.from("perfil_fotos").select("id, caminho, perfis(titulo, usuarios(nome_publico))").eq("status", "pendente").order("criado_em").limit(100),
    edicoesPendentes(s),
  ]);
  const denunciados = (d.data ?? []).filter((x) => x.alvo_id);
  const alvos = (tipo: string) => denunciados.filter((x) => x.alvo_tipo === tipo).map((x) => x.alvo_id as string);
  const [donosPerfis, donosVagas] = await Promise.all([
    s.from("perfis").select("id, titulo, descricao, usuarios(id, nome_publico, telefone)").in("id", alvos("perfil")),
    s.from("oportunidades").select("id, titulo, descricao, usuarios(id, nome_publico, telefone)").in("id", [...alvos("oportunidade"), ...(o.data ?? []).map((x) => x.id as string)]),
  ]);
  falhou("donos dos anúncios denunciados", donosPerfis.error);
  falhou("donos das vagas", donosVagas.error);
  type Alvo = { id: string; titulo: string; descricao: string; usuarios: { id: string; nome_publico: string; telefone: string | null } | null };
  const alvo = new Map([...(donosPerfis.data ?? []), ...(donosVagas.data ?? [])].map((x) => [x.id as string, x as unknown as Alvo]));
  const contaDoAlvo = (id: string | null) => {
    const u = id ? alvo.get(id)?.usuarios : null;
    return u ? { id: u.id, nome: u.nome_publico } : undefined;
  };
  falhou("fila fotos", f.error);
  falhou("fila motoristas", m.error);
  falhou("fila avaliacoes", a.error);
  falhou("fila perfis", p.error);
  falhou("fila vagas", o.error);
  falhou("fila denuncias", d.error);
  const novos = (p.data ?? []) as unknown as LinhaFilaPerfil[];
  const anuncios = [...novos, ...edicoes.map((e) => e.depois)];
  const [idents, habs] = await Promise.all([
    identificacoesDasContas(anuncios.map((x) => x.usuario_id).filter(Boolean)),
    habilitacoesDosPerfis(anuncios.map((x) => x.id)),
  ]);
  const habilitacaoFila = (x: LinhaFilaPerfil): HabilitacaoFila => {
    const h = habs.get(x.id);
    const conselhos = conselhosExigidos({ categoria: x.categoria, servicos: x.servicos ?? [], texto: `${x.titulo} ${x.descricao}`, assistenteMei: h?.assistente_mei });
    return {
      conselhos,
      registro: h?.conselho ? `${h.conselho} ${h.registro}/${h.registro_uf ?? "?"}` : null,
      registroConferido: !!h?.registro_conferido_em,
      consultar: h?.conselho ? consultarConselho(h.conselho) : null,
      assistenteMei: !!h?.assistente_mei,
      antecedentes: exigeAntecedentes(x.categoria),
      certidaoPf: h?.certidao_pf ?? null,
      certidaoEstadual: h?.certidao_estadual ?? null,
      antecedentesConferidos: !!h?.antecedentes_conferido_em,
      atencao: h?.atencao ?? [],
      outros: x.categoria === "outros",
    };
  };
  const textoIdent = (usuarioId: string) => {
    const l = idents.get(usuarioId);
    if (!l) return "";
    if (l.tipo === "cpf") return ` · CPF ${mascararCpf(l.cpf!)}`;
    const situacao = l.cnpj_ativo == null ? "não consultado" : `${l.cnpj_ativo ? "ativo" : "inativo"}${l.cnpj_mei ? ", MEI" : ""}`;
    return ` · CNPJ ${formatarCnpj(l.cnpj!)} (${situacao}${l.razao_social ? `: ${l.razao_social}` : ""})`;
  };
  return [
    ...novos.map((x) => ({
      id: x.id,
      tipo: "perfil" as const,
      titulo: `${x.nome} · ${x.titulo}`,
      detalhe: `${nomesRegioes(x.regioes)} · verificação nível ${x.nivel_verificacao}${textoIdent(x.usuario_id)}`,
      habilitacao: habilitacaoFila(x),
      conteudo: conteudoDoPerfil(x),
      conta: { id: x.usuario_id, nome: x.nome },
    })),
    ...edicoes.map(({ antes, depois, versao }) => ({
      id: depois.id,
      tipo: "edicao" as const,
      titulo: `${depois.nome} · ${depois.titulo}`,
      detalhe: `A versão aprovada continua no ar · verificação nível ${depois.nivel_verificacao}${textoIdent(depois.usuario_id)}`,
      habilitacao: habilitacaoFila(depois),
      conteudo: conteudoDoPerfil(depois),
      mudancas: mudancasDaEdicao(antes, depois),
      versao,
      conta: { id: depois.usuario_id, nome: depois.nome },
    })),
    ...(o.data ?? []).map((x) => ({
      id: x.id,
      tipo: "vaga" as const,
      titulo: x.titulo,
      detalhe: `${x.contratante_nome} · ${demo.nomeRegiao(x.regiao)}`,
      conta: contaDoAlvo(x.id as string),
      conteudo: {
        nome: x.contratante_nome as string,
        whatsapp: (x.whatsapp as string | null) ?? null,
        descricao: x.descricao as string,
        servicos: [],
        linhas: [
          { rotulo: "Profissão", valor: demo.nomeCategoria(x.categoria as string) },
          { rotulo: "Quando", valor: x.quando as string },
          { rotulo: "Paga", valor: demo.faixaPreco({ precoMin: reais(x.remuneracao_centavos as number | null), precoMax: undefined, unidadePreco: x.unidade as string }).replace("Preço a", "A") },
          ...(x.requisitos ? [{ rotulo: "Requisitos", valor: x.requisitos as string }] : []),
        ],
      },
    })),
    ...(a.data ?? []).map((x) => ({
      id: x.id,
      tipo: "avaliacao" as const,
      titulo: `${"★".repeat(x.nota)} para ${x.papel === "profissional" ? "um profissional" : "um cliente"}`,
      detalhe: x.comentario || (x.criterios as string[]).join(", ") || "Sem comentário",
    })),
    ...(d.data ?? []).map((x) => ({
      id: x.id,
      tipo: "denuncia" as const,
      titulo: `${x.motivo}`,
      detalhe: `${x.alvo_tipo}${x.alvo_id ? ` ${x.alvo_id.slice(0, 8)}` : ""}${x.detalhe ? ` · ${x.detalhe}` : ""}`,
      conta: contaDoAlvo(x.alvo_id),
      // O anúncio denunciado, para decidir sem precisar procurar.
      conteudo: alvo.has(x.alvo_id ?? "")
        ? (({ titulo, descricao, usuarios }) => ({ nome: usuarios?.nome_publico ?? "", whatsapp: usuarios?.telefone ?? null, descricao, servicos: [], linhas: [{ rotulo: "Anúncio", valor: titulo }, { rotulo: "Conta", valor: usuarios?.nome_publico ?? "?" }] }))(alvo.get(x.alvo_id!)!)
        : undefined,
    })),
    ...(m.data ?? []).map((x) => ({
      id: x.id,
      tipo: "motorista" as const,
      titulo: `Motorista parceiro: ${x.nome} (${x.codigo})`,
      codigo: x.codigo as string,
      detalhe: [x.aplicativo, x.carro, x.telefone ? `WhatsApp ${x.telefone}` : "sem WhatsApp"].filter(Boolean).join(" · "),
    })),
    ...(f.data ?? []).map((x) => {
      const pf = x.perfis as unknown as { titulo: string; usuarios: { nome_publico: string } | null } | null;
      return {
        id: x.id as string,
        tipo: "foto" as const,
        titulo: `Foto de ${pf?.usuarios?.nome_publico ?? "profissional"}`,
        detalhe: pf?.titulo ?? "",
        imagem: urlFoto(x.caminho as string),
      };
    }),
  ];
}

/** Código de motorista: só letras e números, 3 a 12 caracteres (é impresso no adesivo e falado na corrida). */
export const CODIGO_MOTORISTA = /^[A-Z0-9]{3,12}$/;

export async function moderar(tipo: ItemModeracao["tipo"], id: string, aprovar: boolean, codigo?: string, versao?: string) {
  const s = db();
  if (!s) return true;
  if (tipo === "edicao") {
    const feito = versao
      ? aprovar
        ? await s.rpc("aplicar_edicao_perfil", { p_perfil: id, p_versao: versao }).then((x) => (falhou("aplicar edição", x.error), x.data === true))
        : await s.from("edicoes_perfil").delete({ count: "exact" }).eq("perfil_id", id).eq("versao", versao).then((x) => (falhou("recusar edição", x.error), (x.count ?? 0) > 0))
      : false;
    if (!feito) throw new ErroCodigo("Esse anúncio mudou depois que a página abriu. Atualize a página e leia de novo.");
    return true;
  }
  const r =
    tipo === "perfil"
      ? await s.from("perfis").update({ status: aprovar ? "publicado" : "oculto" }).eq("id", id)
      : tipo === "vaga"
        ? await s.from("oportunidades").update({ status: aprovar ? "aberta" : "oculta" }).eq("id", id)
        : tipo === "avaliacao"
          ? await s.from("avaliacoes").update({ moderacao: aprovar ? "publicada" : "oculta" }).eq("id", id)
          : tipo === "motorista"
            ? await moderarMotorista(s, id, aprovar, codigo)
            : tipo === "foto"
              ? await moderarFoto(s, id, aprovar)
              : await resolverDenuncia(s, id, aprovar);
  falhou("moderar", r.error);
  if (aprovar && (tipo === "perfil" || tipo === "vaga")) await limparRecado(s, tipo === "perfil" ? "perfil_id" : "oportunidade_id", id);
  return true;
}

/** Na aprovação, o admin pode trocar o código por um mais curto (só antes de ativar: depois o QR já foi impresso). */
async function moderarMotorista(s: SupabaseClient, id: string, aprovar: boolean, codigo?: string) {
  const novo = aprovar && codigo ? codigo.trim().toUpperCase() : undefined;
  if (novo && !CODIGO_MOTORISTA.test(novo)) throw new ErroCodigo("O código precisa ter de 3 a 12 letras ou números, sem espaço.");
  const r = await s
    .from("motoristas")
    .update({ status: aprovar ? "ativo" : "recusado", ativo: aprovar, ...(novo ? { codigo: novo } : {}) })
    .eq("id", id)
    .eq("status", "pendente");
  if (r.error?.code === "23505") throw new ErroCodigo(`O código ${novo} já é de outro motorista. Escolha outro.`);
  return r;
}

/** Erro que a API pode mostrar ao admin como está. */
export class ErroCodigo extends Error {}

/** Foto recusada sai do bucket público na hora (a linha fica, para contar no limite e no histórico). */
async function moderarFoto(s: SupabaseClient, id: string, aprovar: boolean) {
  const r = await s.from("perfil_fotos").update({ status: aprovar ? "aprovada" : "recusada" }).eq("id", id).select("caminho").maybeSingle();
  if (!aprovar && r.data?.caminho) {
    const rm = await s.storage.from("fotos").remove([r.data.caminho as string]);
    if (rm.error) console.error("[moderar foto] arquivo não apagado:", rm.error.message);
  }
  return r;
}

/** Denúncia aceita: oculta o perfil, a vaga ou a avaliação denunciada. Nos dois casos a denúncia é encerrada. */
async function resolverDenuncia(s: SupabaseClient, id: string, aceitar: boolean) {
  if (aceitar) {
    const { data } = await s.from("denuncias").select("alvo_tipo, alvo_id").eq("id", id).maybeSingle();
    if (data?.alvo_id && data.alvo_tipo === "perfil") await s.from("perfis").update({ status: "oculto" }).eq("id", data.alvo_id);
    if (data?.alvo_id && data.alvo_tipo === "oportunidade") await s.from("oportunidades").update({ status: "oculta" }).eq("id", data.alvo_id);
    // Contestação aceita: a avaliação sai do ar.
    if (data?.alvo_id && data.alvo_tipo === "avaliacao") await s.from("avaliacoes").update({ moderacao: "oculta" }).eq("id", data.alvo_id);
  }
  return s.from("denuncias").update({ resolvida: true }).eq("id", id);
}

export type ResumoAdmin = { perfis: number; vagas: number; contatosSemana: number };

export async function resumoAdmin(): Promise<ResumoAdmin | null> {
  const s = db();
  if (!s) return null;
  const semana = new Date(Date.now() - 7 * 86400000).toISOString();
  const [p, o, c] = await Promise.all([
    s.from("perfis").select("id", { count: "exact", head: true }).eq("status", "publicado"),
    s.from("oportunidades").select("id", { count: "exact", head: true }).eq("status", "aberta"),
    s.from("pedidos_contato").select("id", { count: "exact", head: true }).gte("criado_em", semana),
  ]);
  falhou("resumo", p.error ?? o.error ?? c.error);
  return { perfis: p.count ?? 0, vagas: o.count ?? 0, contatosSemana: c.count ?? 0 };
}

// Metas do piloto -------------------------------------------------------------

/** Números do piloto para o painel do /admin. Sem banco, devolve null. */
export async function dadosMetasPiloto(): Promise<DadosMetas | null> {
  const s = db();
  if (!s) return null;
  const [p, q, c, f, d] = await Promise.all([
    s.from("vw_perfis").select("categoria, regioes").eq("status", "publicado").limit(5000),
    s.from("acessos_qr").select("id", { count: "exact", head: true }),
    s.from("pedidos_contato").select("id", { count: "exact", head: true }),
    s.from("pedidos_contato").select("id", { count: "exact", head: true }).eq("estado_contratante", "fechou").eq("estado_profissional", "fechou"),
    s.from("destaques").select("id", { count: "exact", head: true }).eq("pagamento", "pago").neq("produto", "fundador"),
  ]);
  falhou("metas", p.error ?? q.error ?? c.error ?? f.error ?? d.error);
  return {
    perfis: (p.data ?? []).map((x) => ({ categoria: x.categoria as string, regioes: (x.regioes as string[]) ?? [] })),
    acessosQr: q.count ?? 0,
    contatos: c.count ?? 0,
    contratacoes: f.count ?? 0,
    pagos: d.count ?? 0,
  };
}
