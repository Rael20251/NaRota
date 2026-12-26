import "server-only";
import { after, NextResponse, type NextRequest } from "next/server";
import { cookies, headers } from "next/headers";
import { COOKIE_ORIGEM } from "@/proxy";
import { sessaoAtual } from "./auth";
import { db } from "./repo";

/**
 * Área atendida: publicar anúncio, abrir vaga, pedir orçamento e pegar o WhatsApp de alguém
 * só para quem está no DF e Entorno. Ver, buscar e entrar na conta continuam livres para todos.
 *
 * A Vercel informa país e estado de cada acesso pelo IP (x-vercel-ip-country e x-vercel-ip-country-region).
 * O Entorno fica em Goiás, por isso GO também passa. Fora da Vercel (no computador) não há esses dados e nada é barrado.
 * Anunciar é diferente: no Brasil ninguém é barrado, porque o 4G erra o estado. O cadastro só tem cidades do DF e do
 * Entorno, o botão "Usar minha localização" confirma pelo GPS, e sem essa confirmação o anúncio chega marcado para a equipe
 * conferir (localPrecisaConferir). De fora do Brasil continua barrado.
 * Quem estiver no DF e for barrado por engano (4G ou VPN mostrando outro estado) é liberado no /admin, por conta.
 * Quem chegou pelo QR de um motorista ativo pode chamar e pedir orçamento mesmo com o 4G mostrando outro estado
 * (o passageiro está dentro do carro, aqui). Publicar vaga continua só para o DF e Entorno.
 * Desligar tudo em emergência: TRAVA_AREA=desligada na Vercel.
 */
export const UFS_ATENDIDAS = ["DF", "GO"] as const;

export const MENSAGEM_FORA_DA_AREA =
  "Por enquanto o NaRota atende só o DF e o Entorno, e o seu acesso aparece como de outro lugar. Se você está aqui, fale com a gente que liberamos a sua conta.";

export type AcaoArea = "anuncio" | "vaga" | "contato" | "orcamento" | "lembrete";
export type Local = { pais: string | null; uf: string | null; cidade: string | null };

export function localDoAcesso(h: Pick<Headers, "get">): Local {
  const pais = h.get("x-vercel-ip-country")?.trim().toUpperCase() || null;
  const uf = h.get("x-vercel-ip-country-region")?.trim().toUpperCase() || null;
  let cidade = h.get("x-vercel-ip-city")?.trim() || null;
  if (cidade) {
    try {
      cidade = decodeURIComponent(cidade);
    } catch {
      /* fica como veio */
    }
    cidade = cidade.slice(0, 80);
  }
  return {
    pais: pais && /^[A-Z]{2}$/.test(pais) ? pais : null,
    uf: uf && /^[A-Z0-9]{1,3}$/.test(uf) ? uf : null,
    cidade,
  };
}

export const travaLigada = () => process.env.TRAVA_AREA?.trim().toLowerCase() !== "desligada";

/** true só quando a Vercel diz com certeza que o acesso é de fora (outro país, ou outro estado do Brasil). */
export function foraDaArea(l: Local) {
  if (!travaLigada() || !l.pais) return false;
  if (l.pais !== "BR") return true;
  return !!l.uf && !(UFS_ATENDIDAS as readonly string[]).includes(l.uf);
}

/** O que o passageiro que leu o QR pode fazer mesmo se a internet dele mostrar outro estado do Brasil. */
const LIBERADO_PELO_QR: readonly AcaoArea[] = ["contato", "orcamento", "lembrete"];

async function chegouPeloQr(acao: AcaoArea, l: Local, codigo: string | undefined) {
  if (l.pais !== "BR" || !codigo || !LIBERADO_PELO_QR.includes(acao)) return false;
  const s = db();
  if (!s) return false;
  const { data } = await s.from("motoristas").select("id").eq("codigo", codigo).eq("status", "ativo").eq("ativo", true).maybeSingle();
  return !!data;
}

/** Conta de quem está logado (id e se foi liberada no /admin). */
async function contaLogada(): Promise<{ id: string; liberado: boolean } | null> {
  const s = db();
  if (!s) return null;
  const sessao = await sessaoAtual().catch(() => null);
  if (!sessao) return null;
  const { data } = await s.from("usuarios").select("id, liberado_fora_area").eq("auth_id", sessao.authId).maybeSingle();
  return data ? { id: data.id as string, liberado: data.liberado_fora_area === true } : null;
}

/** Anúncio vindo do Brasil passa mesmo com a internet mostrando outro estado (o GPS ou a equipe conferem). */
const passaPorAnuncio = (acao: AcaoArea, l: Local) => acao === "anuncio" && l.pais === "BR";

/** true se a internet mostra outro estado, o GPS não confirmou e a conta não foi liberada: a equipe confere antes de aprovar. */
export async function localPrecisaConferir(req: NextRequest, gpsConfirmado: boolean) {
  if (gpsConfirmado || !foraDaArea(localDoAcesso(req.headers))) return false;
  const conta = await contaLogada().catch(() => null);
  return !conta?.liberado;
}

async function registrarBloqueio(acao: AcaoArea, l: Local, usuarioId: string | null) {
  const s = db();
  if (!s) return;
  const { error } = await s.from("bloqueios_area").insert({ acao, pais: l.pais, uf: l.uf, cidade: l.cidade, usuario_id: usuarioId });
  if (error) console.error("[bloqueio área]", error.message);
}

/**
 * Para as rotas que publicam ou entregam contato. Devolve null se pode seguir,
 * ou uma resposta 403 pronta (e registra a tentativa para o /admin).
 */
export async function barrarForaDaArea(req: NextRequest, acao: AcaoArea) {
  const l = localDoAcesso(req.headers);
  if (!foraDaArea(l) || passaPorAnuncio(acao, l)) return null;
  if (await chegouPeloQr(acao, l, req.cookies.get(COOKIE_ORIGEM)?.value).catch(() => false)) return null;
  const conta = await contaLogada().catch(() => null);
  if (conta?.liberado) return null;
  after(() => registrarBloqueio(acao, l, conta?.id ?? null));
  return NextResponse.json({ erro: MENSAGEM_FORA_DA_AREA, foraDaArea: true }, { status: 403 });
}

/** Para as páginas: true se o formulário deve dar lugar ao aviso. */
export async function paginaForaDaArea(acao: AcaoArea) {
  const l = localDoAcesso(await headers());
  if (!foraDaArea(l) || passaPorAnuncio(acao, l)) return false;
  if (await chegouPeloQr(acao, l, (await cookies()).get(COOKIE_ORIGEM)?.value).catch(() => false)) return false;
  const conta = await contaLogada().catch(() => null);
  return !conta?.liberado;
}

/* ---------- /admin ---------- */

export type BloqueioArea = { id: number; acao: AcaoArea; pais: string | null; uf: string | null; cidade: string | null; em: string; conta: { id: string; nome: string; email: string | null; liberado: boolean } | null };
export type ContaLiberada = { id: string; nome: string; email: string | null };

/** Tentativas barradas nos últimos 30 dias (as mais novas primeiro) e as contas liberadas. */
export async function dadosArea(): Promise<{ bloqueios: BloqueioArea[]; liberadas: ContaLiberada[] } | null> {
  const s = db();
  if (!s) return null;
  const desde = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [b, l] = await Promise.all([
    s
      .from("bloqueios_area")
      .select("id, acao, pais, uf, cidade, criado_em, usuarios(id, nome_publico, email, liberado_fora_area)")
      .gte("criado_em", desde)
      .order("criado_em", { ascending: false })
      .limit(200),
    s.from("usuarios").select("id, nome_publico, email").eq("liberado_fora_area", true).order("nome_publico").limit(200),
  ]);
  if (b.error) throw new Error(`bloqueios: ${b.error.message}`);
  if (l.error) throw new Error(`liberadas: ${l.error.message}`);
  type Linha = { id: number; acao: AcaoArea; pais: string | null; uf: string | null; cidade: string | null; criado_em: string; usuarios: { id: string; nome_publico: string; email: string | null; liberado_fora_area: boolean } | null };
  return {
    bloqueios: (b.data as unknown as Linha[]).map((x) => ({
      id: x.id,
      acao: x.acao,
      pais: x.pais,
      uf: x.uf,
      cidade: x.cidade,
      em: x.criado_em,
      conta: x.usuarios ? { id: x.usuarios.id, nome: x.usuarios.nome_publico, email: x.usuarios.email, liberado: x.usuarios.liberado_fora_area } : null,
    })),
    liberadas: (l.data ?? []).map((x) => ({ id: x.id as string, nome: x.nome_publico as string, email: (x.email as string) ?? null })),
  };
}

export async function liberarConta(usuarioId: string, liberado: boolean) {
  const s = db();
  if (!s) return;
  const { error } = await s.from("usuarios").update({ liberado_fora_area: liberado }).eq("id", usuarioId);
  if (error) throw new Error(`liberar conta: ${error.message}`);
}

/** Cron diário: tentativas com mais de 90 dias saem. */
export async function limparBloqueiosAntigos() {
  const s = db();
  if (!s) return 0;
  const antes = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await s.from("bloqueios_area").delete({ count: "exact" }).lt("criado_em", antes);
  if (error) throw new Error(`limpar bloqueios: ${error.message}`);
  return count ?? 0;
}

/* ---------- Sugira sua cidade ---------- */

export const UFS_BRASIL = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"] as const;

export type SugestaoCidade = { cidade: string; uf: string; nome?: string; contato?: string; recado?: string };
export type SugestaoGuardada = SugestaoCidade & { id: number; em: string };

export async function guardarSugestao(s: SugestaoCidade, usuarioId: string | null) {
  const c = db();
  if (!c) return;
  const { error } = await c.from("sugestoes_cidade").insert({
    cidade: s.cidade,
    uf: s.uf,
    nome: s.nome || null,
    contato: s.contato || null,
    recado: s.recado || null,
    usuario_id: usuarioId,
  });
  if (error) throw new Error(`sugestão: ${error.message}`);
}

/** Id da conta logada, se houver (para ligar a sugestão à conta). */
export async function idDaContaLogada() {
  return (await contaLogada().catch(() => null))?.id ?? null;
}

/** Sugestões mais novas primeiro (até 300). */
export async function sugestoesCidade(): Promise<SugestaoGuardada[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s.from("sugestoes_cidade").select("id, cidade, uf, nome, contato, recado, criado_em").order("criado_em", { ascending: false }).limit(300);
  if (error) throw new Error(`sugestões: ${error.message}`);
  return (data ?? []).map((x) => ({ id: x.id as number, cidade: x.cidade as string, uf: x.uf as string, nome: (x.nome as string) ?? undefined, contato: (x.contato as string) ?? undefined, recado: (x.recado as string) ?? undefined, em: x.criado_em as string }));
}

/** Cron diário: sugestões com mais de 1 ano saem. */
export async function limparSugestoesAntigas() {
  const s = db();
  if (!s) return 0;
  const antes = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await s.from("sugestoes_cidade").delete({ count: "exact" }).lt("criado_em", antes);
  if (error) throw new Error(`limpar sugestões: ${error.message}`);
  return count ?? 0;
}
