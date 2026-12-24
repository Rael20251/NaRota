import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { avisarEquipe, enviarEmail, urlDoSite } from "./avisar";
import { faltaMigracao } from "./edicao";
import { ErroConta } from "./erros";
import { escolherLojas, lojaExemplo, nomeRamo, numerosExemplo, OFERTA_LOJA, pareceRobo, reaisLoja, slugDaLoja, type LojaPublica, type StatusLoja } from "./lojas";
import { db } from "./repo";
import { nomeRegiao } from "./catalogo";

const COLUNAS_PUBLICAS = "id, slug, nome, ramo, regioes, endereco, descricao, oferta, logo";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIA_MS = 86400000;

/** Lojas no ar agora. Sem banco, sem a tabela ou com falha: nenhuma, e a página abre igual. */
async function lojasNoAr(): Promise<LojaPublica[]> {
  const s = db();
  if (!s) return [];
  const { data, error } = await s.from("lojas").select(COLUNAS_PUBLICAS).eq("status", "ativa").gt("ativa_ate", new Date().toISOString()).limit(500);
  if (error) {
    if (!faltaMigracao(error)) console.error("[lojas]", error.message);
    return [];
  }
  return data as LojaPublica[];
}

/** Lojas para mostrar numa página de busca ou de profissão. Conta a exibição depois de responder. */
export async function lojasParaPagina(f: { categoria?: string; regiao?: string }) {
  if (!f.categoria && !f.regiao) return [];
  const lojas = escolherLojas(await lojasNoAr(), f, Math.floor(Date.now() / DIA_MS));
  if (lojas.length) await contarDepois(lojas.map((l) => l.id), "vista");
  return lojas;
}

/** Soma nos números da loja, sem guardar nada de quem viu. Robô não conta. */
export async function contarDepois(ids: string[], tipo: "vista" | "abertura" | "chamada") {
  const h = await headers();
  const s = db();
  if (!s || pareceRobo(h.get("user-agent")) || h.get("next-router-prefetch") || h.get("purpose") === "prefetch") return;
  after(async () => {
    const { error } = await s.rpc("contar_loja", { p_lojas: ids, p_tipo: tipo });
    if (error) console.error("[contar loja]", error.message);
  });
}

export async function lojaPorSlug(slug: string): Promise<(LojaPublica & { telefone: string }) | null> {
  if (slug === lojaExemplo.slug) return { ...lojaExemplo, telefone: "" };
  const s = db();
  if (!s || !/^[a-z0-9-]{2,34}$/.test(slug)) return null;
  const { data, error } = await s
    .from("lojas")
    .select(`${COLUNAS_PUBLICAS}, telefone`)
    .eq("slug", slug)
    .eq("status", "ativa")
    .gt("ativa_ate", new Date().toISOString())
    .maybeSingle();
  if (error && !faltaMigracao(error)) throw new Error(`loja: ${error.message}`);
  return (data as (LojaPublica & { telefone: string }) | null) ?? null;
}

// Interesse ---------------------------------------------------------------------

export type NovoInteresse = { nome: string; responsavel: string; telefone: string; ramo: string; regioes: string[]; origem?: string | null };

/** Guarda o interesse e avisa a equipe. Dá erro se não guardar, para a loja não achar que o pedido chegou. */
export async function registrarInteresse(i: NovoInteresse) {
  const s = db();
  if (!s) return;
  const { data: igual } = await s.from("lojas").select("id").eq("telefone", i.telefone).eq("ramo", i.ramo).eq("status", "interesse").limit(1).maybeSingle();
  const { error } = igual
    ? await s.from("lojas").update({ nome: i.nome, responsavel: i.responsavel, regioes: i.regioes, atualizado_em: new Date().toISOString() }).eq("id", igual.id)
    : await s.from("lojas").insert({ nome: i.nome, responsavel: i.responsavel, telefone: i.telefone, ramo: i.ramo, regioes: i.regioes, origem: i.origem ?? null });
  if (error) throw new Error(`interesse da loja: ${error.message}`);
  if (!igual)
    await avisarEquipe(`loja interessada: ${i.nome}`, [
      `${i.nome} (${nomeRamo(i.ramo)}) quer ser loja parceira em ${i.regioes.map(nomeRegiao).join(", ")}.`,
      `Falar com ${i.responsavel}. O WhatsApp está no /admin, na aba Lojas.`,
    ]);
}

// Painel da loja ----------------------------------------------------------------

export type NumerosLoja = { vistas30: number; aberturas30: number; chamadas30: number; vistas: number; aberturas: number; chamadas: number; cartaz30: number; cartaz: number; anuncios: number };
export type LojaDoPainel = LojaPublica & { token: string; status: StatusLoja; telefone: string; email: string | null; precoCentavos: number; ativaAte: string };

/** Loja pelo link secreto. Só existe depois que a equipe ativa. */
export async function lojaPorToken(token: string): Promise<LojaDoPainel | null> {
  if (token === lojaExemplo.slug)
    return { ...lojaExemplo, token, status: "ativa", telefone: "", email: null, precoCentavos: OFERTA_LOJA.precoLancamentoCentavos, ativaAte: new Date(Date.now() + 18 * 864e5).toISOString() };
  const s = db();
  if (!s || !UUID.test(token)) return null;
  const { data, error } = await s
    .from("lojas")
    .select(`${COLUNAS_PUBLICAS}, token, status, telefone, email, preco_centavos, ativa_ate`)
    .eq("token", token)
    .not("slug", "is", null)
    .maybeSingle();
  if (error && !faltaMigracao(error)) throw new Error(`painel da loja: ${error.message}`);
  if (!data) return null;
  const { preco_centavos, ativa_ate, ...resto } = data as unknown as LojaPublica & { token: string; status: StatusLoja; telefone: string; email: string | null; preco_centavos: number; ativa_ate: string };
  return { ...resto, precoCentavos: preco_centavos, ativaAte: ativa_ate };
}

export async function numerosDaLoja(id: string): Promise<NumerosLoja> {
  if (id === lojaExemplo.id) return numerosExemplo;
  const { data, error } = await db()!.rpc("relatorio_loja", { p_loja: id });
  if (error) throw new Error(`números da loja: ${error.message}`);
  const l = ((data ?? []) as Record<string, unknown>[])[0] ?? {};
  const n = (k: string) => Number(l[k] ?? 0);
  return {
    vistas30: n("vistas_30d"), aberturas30: n("aberturas_30d"), chamadas30: n("chamadas_30d"),
    vistas: n("vistas"), aberturas: n("aberturas"), chamadas: n("chamadas"),
    cartaz30: n("cartaz_30d"), cartaz: n("cartaz"), anuncios: n("anuncios"),
  };
}

// Administração -------------------------------------------------------------------

export type LojaAdmin = {
  id: string; token: string; slug: string | null; status: StatusLoja; nome: string; responsavel: string | null; telefone: string; email: string | null;
  ramo: string; regioes: string[]; endereco: string | null; descricao: string | null; oferta: string | null; logo: string | null;
  precoCentavos: number; ativaAte: string | null; origem: string | null; em: string;
};

/** Sem banco (demonstração), o painel mostra três lojas inventadas. */
export function lojasDemonstracao(): LojaAdmin[] {
  const em = new Date(Date.now() - 2 * 864e5).toISOString();
  const base = { token: lojaExemplo.slug, telefone: "5561900000000", email: null, endereco: "Avenida de exemplo, 100", descricao: null, oferta: lojaExemplo.oferta, logo: null, precoCentavos: OFERTA_LOJA.precoLancamentoCentavos, em };
  return [
    { ...base, id: "d1", slug: null, status: "interesse", nome: "Tintas Exemplo", responsavel: "Carla", ramo: "tintas", regioes: ["guara"], ativaAte: null, origem: "folha-lojas" },
    { ...base, id: "d2", slug: "exemplo", status: "ativa", nome: "Ferragens Modelo", responsavel: "Paulo", ramo: "ferragens", regioes: ["taguatinga", "aguas-claras"], ativaAte: new Date(Date.now() + 18 * 864e5).toISOString(), origem: null },
    { ...base, id: "d3", slug: "exemplo", status: "ativa", nome: "Pet Fictício", responsavel: "Bia", ramo: "pet", regioes: ["asa-sul"], ativaAte: new Date(Date.now() + 3 * 864e5).toISOString(), origem: null },
  ];
}

export async function lojasAdmin(): Promise<LojaAdmin[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s.from("lojas").select("*").order("criado_em", { ascending: false }).limit(300);
  if (error) throw new Error(`lojas do admin: ${error.message}`);
  return (data ?? []).map((l) => ({
    id: l.id, token: l.token, slug: l.slug, status: l.status, nome: l.nome, responsavel: l.responsavel, telefone: l.telefone, email: l.email,
    ramo: l.ramo, regioes: l.regioes, endereco: l.endereco, descricao: l.descricao, oferta: l.oferta, logo: l.logo,
    precoCentavos: l.preco_centavos, ativaAte: l.ativa_ate, origem: l.origem, em: l.criado_em,
  }));
}

export type DadosLoja = {
  nome: string; responsavel: string | null; telefone: string; email: string | null; ramo: string; regioes: string[];
  endereco: string | null; descricao: string | null; oferta: string | null; precoCentavos: number;
};

/** Cria (sem id) ou atualiza uma loja. Devolve o id. */
export async function salvarLoja(d: DadosLoja, id?: string) {
  const s = db()!;
  const { precoCentavos, ...resto } = d;
  const linha = { ...resto, preco_centavos: precoCentavos, atualizado_em: new Date().toISOString() };
  const r = id ? await s.from("lojas").update(linha).eq("id", id).select("id").maybeSingle() : await s.from("lojas").insert(linha).select("id").single();
  conferirErro(r.error);
  if (!r.data) throw new ErroConta("Loja não encontrada.", 404);
  return r.data.id as string;
}

/** Muda a situação. Na primeira ativação a loja ganha o endereço da página e o mês grátis. */
export async function mudarStatusLoja(id: string, status: Exclude<StatusLoja, "interesse">) {
  const s = db()!;
  const { data: l, error } = await s.from("lojas").select("nome, slug, ativa_ate").eq("id", id).maybeSingle();
  conferirErro(error);
  if (!l) throw new ErroConta("Loja não encontrada.", 404);
  const muda: Record<string, unknown> = { status, atualizado_em: new Date().toISOString() };
  if (status !== "ativa") return void conferirErro((await s.from("lojas").update(muda).eq("id", id)).error);
  if (!l.ativa_ate) muda.ativa_ate = new Date(Date.now() + OFERTA_LOJA.diasGratis * DIA_MS).toISOString();
  if (l.slug) return void conferirErro((await s.from("lojas").update(muda).eq("id", id)).error);
  const doNome = slugDaLoja(l.nome as string) ?? "loja";
  const base = doNome === lojaExemplo.slug ? `loja-${doNome}` : doNome; // /lojas/exemplo é a página de demonstração
  for (let i = 1; i <= 20; i++) {
    const r = await s.from("lojas").update({ ...muda, slug: i === 1 ? base : `${base}-${i}` }).eq("id", id);
    if (r.error?.code !== "23505") return void conferirErro(r.error);
  }
  throw new Error("sem slug livre para a loja");
}

function conferirErro(e: { message: string } | null) {
  if (!e) return;
  if (e.message.startsWith("loja_ocupada")) throw new ErroConta("Já existe uma loja ativa deste ramo em uma destas regiões.", 409);
  throw new Error(`loja: ${e.message}`);
}

/** Troca o logo e apaga o arquivo antigo. O nome muda a cada envio para o celular não mostrar o velho guardado. */
export async function trocarLogoLoja(id: string, bytes: Uint8Array, tipo: "image/jpeg" | "image/webp") {
  const s = db()!;
  const { data: l, error } = await s.from("lojas").select("logo").eq("id", id).maybeSingle();
  conferirErro(error);
  if (!l) throw new ErroConta("Loja não encontrada.", 404);
  const caminho = `${id}/${Date.now()}.${tipo === "image/webp" ? "webp" : "jpg"}`;
  const bucket = s.storage.from("lojas");
  const envio = await bucket.upload(caminho, bytes, { contentType: tipo });
  if (envio.error) throw new Error(`logo da loja: ${envio.error.message}`);
  const up = await s.from("lojas").update({ logo: caminho }).eq("id", id);
  if (up.error) {
    await bucket.remove([caminho]);
    throw new Error(`salvar logo: ${up.error.message}`);
  }
  if (l.logo) await bucket.remove([l.logo as string]);
  return caminho;
}

// Rotina diária --------------------------------------------------------------------

/** Avisa a loja (se tiver e-mail) e a equipe 5 dias antes do fim, uma vez por período; e apaga interesses parados há 6 meses. */
export async function cuidarDasLojas(agora = Date.now()) {
  const s = db();
  if (!s) return { avisadas: 0, apagadas: 0 };
  const { data, error } = await s
    .from("lojas")
    .select("id, nome, email, token, preco_centavos, ativa_ate")
    .eq("status", "ativa")
    .is("aviso_fim_em", null)
    .lt("ativa_ate", new Date(agora + 5 * DIA_MS).toISOString())
    .limit(100);
  if (error) {
    if (faltaMigracao(error)) return { avisadas: 0, apagadas: 0 };
    throw new Error(`lojas perto do fim: ${error.message}`);
  }
  for (const l of data ?? []) {
    // Marca antes de mandar: melhor perder um aviso do que mandar dois.
    const m = await s.from("lojas").update({ aviso_fim_em: new Date(agora).toISOString() }).eq("id", l.id).is("aviso_fim_em", null).select("id");
    if (m.error || !m.data?.length) continue;
    const dia = new Date(l.ativa_ate as string).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const foi = l.email
      ? await enviarEmail([l.email as string], "NaRota: sua loja fica no ar até " + dia, [
          `Olá! ${l.nome} aparece no NaRota até ${dia}.`,
          `Para ficar mais 30 dias, pague ${reaisLoja(l.preco_centavos as number)} por Pix no seu painel. Lá também estão os números do mês.`,
          "Se não quiser continuar, não precisa fazer nada: a loja sai do ar sozinha e nada é cobrado.",
          "",
          `Seu painel: ${urlDoSite()}/parceiro/${l.token}`,
        ].join("\n"))
      : false;
    await avisarEquipe(`loja perto do fim: ${l.nome}`, [`${l.nome} fica no ar até ${dia}.`, foi ? "A loja já foi avisada por e-mail." : "Avise pelo WhatsApp: o link do painel está no /admin, na aba Lojas."]);
  }
  const velhos = await s.from("lojas").delete().eq("status", "interesse").lt("atualizado_em", new Date(agora - 180 * DIA_MS).toISOString()).select("id");
  if (velhos.error) throw new Error(`apagar interesses: ${velhos.error.message}`);
  return { avisadas: data?.length ?? 0, apagadas: velhos.data?.length ?? 0 };
}
