import "server-only";
import { randomBytes } from "node:crypto";
import { emailPublicoAtivo, enviarEmail, urlDoSite } from "./avisar";
import { nomeCategoria, nomeRegiao, semAcento } from "./catalogo";
import { db } from "./repo";

/** Critérios salvos de uma busca. Só o que a pessoa escolheu nos filtros. */
export type CriteriosAlerta = {
  tipo: "perfil" | "vaga";
  categoria?: string | null;
  regiao?: string | null;
  dia?: string | null;
  tipoVaga?: string | null;
  termo?: string | null;
};

export const alertasDisponiveis = () => emailPublicoAtivo() && !!db();

/** Texto curto do que o alerta procura ("Eletricista em Asa Norte"). */
export function descreverAlerta(c: CriteriosAlerta) {
  const oque = c.categoria ? nomeCategoria(c.categoria) : c.termo ? `“${c.termo}”` : c.tipo === "perfil" ? "Profissionais" : "Vagas";
  return `${oque}${c.regiao ? ` em ${nomeRegiao(c.regiao)}` : ""}`;
}

export async function criarAlerta(c: CriteriosAlerta, email: string) {
  const s = db();
  if (!s) return { ok: true };
  const ativos = await s.from("alertas_busca").select("id", { count: "exact", head: true }).eq("email", email).eq("ativo", true);
  if ((ativos.count ?? 0) >= 10) return { ok: false, erro: "Este e-mail já tem 10 alertas ativos. Cancele algum antes." };
  const { error } = await s.from("alertas_busca").insert({
    tipo: c.tipo,
    categoria: c.categoria || null,
    regiao: c.regiao || null,
    dia: c.dia || null,
    tipo_vaga: c.tipoVaga || null,
    termo: c.termo?.trim() || null,
    email,
    token: randomBytes(24).toString("base64url"),
    consentiu_em: new Date().toISOString(),
  });
  if (error) throw new Error(`criarAlerta: ${error.message}`);
  return { ok: true };
}

export async function cancelarAlerta(token: string) {
  const s = db();
  if (!s) return true;
  const { error, count } = await s
    .from("alertas_busca")
    .update({ ativo: false, cancelado_em: new Date().toISOString() }, { count: "exact" })
    .eq("token", token)
    .eq("ativo", true);
  if (error) throw new Error(`cancelarAlerta: ${error.message}`);
  return (count ?? 0) > 0;
}

export async function alertaPorToken(token: string) {
  const s = db();
  if (!s) return null;
  const { data } = await s.from("alertas_busca").select("tipo, categoria, regiao, termo, ativo").eq("token", token).maybeSingle();
  return data as { tipo: "perfil" | "vaga"; categoria: string | null; regiao: string | null; termo: string | null; ativo: boolean } | null;
}

type Alvo = { categoria: string; regioes: string[]; dias: string[]; tipoVaga?: string; texto: string };

type LinhaAlerta = { id: string; email: string; token: string; categoria: string | null; regiao: string | null; dia: string | null; tipo_vaga: string | null; termo: string | null; tipo: "perfil" | "vaga" };

/** O anúncio aprovado combina com o alerta? */
export function combina(a: Omit<LinhaAlerta, "id" | "email" | "token">, alvo: Alvo) {
  if (a.categoria && a.categoria !== alvo.categoria) return false;
  if (a.regiao && !alvo.regioes.includes(a.regiao)) return false;
  if (a.dia && alvo.dias.length && !alvo.dias.includes(a.dia)) return false;
  if (a.tipo_vaga && alvo.tipoVaga && a.tipo_vaga !== alvo.tipoVaga) return false;
  if (a.termo && !semAcento(alvo.texto).includes(semAcento(a.termo))) return false;
  return true;
}

/** Depois de aprovar um perfil ou vaga, avisa quem tinha alerta compatível (uma vez por anúncio). */
export async function notificarAlertas(tipo: "perfil" | "vaga", id: string) {
  const s = db();
  if (!s || !emailPublicoAtivo()) return;
  let alvo: Alvo | null = null;
  let titulo = "";
  if (tipo === "perfil") {
    const { data } = await s.from("vw_perfis").select("categoria, regioes, dias, titulo, descricao, nome").eq("id", id).maybeSingle();
    if (data) {
      alvo = { categoria: data.categoria, regioes: data.regioes ?? [], dias: data.dias ?? [], texto: `${data.titulo} ${data.descricao}` };
      titulo = `${data.nome} · ${data.titulo}`;
    }
  } else {
    const { data } = await s.from("vw_oportunidades").select("categoria, regiao, tipo, titulo, descricao").eq("id", id).maybeSingle();
    if (data) {
      alvo = { categoria: data.categoria, regioes: [data.regiao], dias: [], tipoVaga: data.tipo ?? undefined, texto: `${data.titulo} ${data.descricao}` };
      titulo = data.titulo;
    }
  }
  if (!alvo) return;
  const { data: alertas, error } = await s
    .from("alertas_busca")
    .select("id, email, token, tipo, categoria, regiao, dia, tipo_vaga, termo")
    .eq("tipo", tipo)
    .eq("ativo", true)
    .or(`categoria.is.null,categoria.eq.${alvo.categoria}`)
    .limit(500);
  if (error) return console.error("[alertas]", error.message);
  const base = urlDoSite();
  for (const a of (alertas ?? []) as LinhaAlerta[]) {
    if (!combina(a, alvo)) continue;
    const marca = await s.from("alertas_enviados").insert({ alerta_id: a.id, alvo_id: id });
    if (marca.error) continue; // já avisado (ou falhou): não manda de novo
    const link = `${base}/${tipo === "perfil" ? "profissional" : "oportunidade"}/${id}`;
    await enviarEmail(
      [a.email],
      `NaRota: apareceu ${tipo === "perfil" ? "um profissional" : "uma vaga"} para sua busca`,
      [
        `Apareceu algo para o seu alerta “${descreverAlerta({ ...a, tipoVaga: a.tipo_vaga })}”:`,
        "",
        titulo,
        link,
        "",
        `Não quer mais receber? Cancele aqui: ${base}/alertas/cancelar?token=${a.token}`,
      ].join("\n"),
    );
  }
}
