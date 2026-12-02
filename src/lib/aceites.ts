import "server-only";
import { ipDoPedido } from "./antispam";
import { db } from "./repo";
import { VERSAO_TERMOS } from "./termos";

export type ContextoAceite = "conta" | "perfil" | "vaga" | "orcamento" | "motorista" | "contato" | "alerta" | "indicacao";

/**
 * Guarda a prova do aceite dos Termos e da Privacidade (versão, data e IP).
 * Nunca atrapalha quem está usando o site: se falhar, só registra o erro.
 */
export async function registrarAceite(cabecalhos: Pick<Headers, "get"> | null, d: { contexto: ContextoAceite; usuarioId?: string | null; telefone?: string | null }) {
  const s = db();
  if (!s) return;
  try {
    const ip = cabecalhos ? ipDoPedido(cabecalhos) : "sem-ip";
    const { error } = await s.from("aceites").insert({
      contexto: d.contexto,
      usuario_id: d.usuarioId ?? null,
      telefone: d.telefone ?? null,
      versao: VERSAO_TERMOS,
      ip: ip === "sem-ip" ? null : ip.slice(0, 64),
    });
    if (error) throw new Error(error.message);
    if (d.usuarioId) await s.from("usuarios").update({ termos_versao: VERSAO_TERMOS }).eq("id", d.usuarioId);
  } catch (e) {
    console.error("[aceite]", e);
  }
}

/** Marco Civil (art. 15): o IP fica 6 meses. Depois some; a prova do aceite continua (sem IP) por 5 anos. */
export async function limparAceitesAntigos() {
  const s = db();
  if (!s) return { ips: 0, apagados: 0 };
  const seisMeses = new Date(Date.now() - 183 * 86400000).toISOString();
  const cincoAnos = new Date(Date.now() - 5 * 366 * 86400000).toISOString();
  const [ips, velhos] = await Promise.all([
    s.from("aceites").update({ ip: null }).lt("criado_em", seisMeses).not("ip", "is", null).select("id"),
    s.from("aceites").delete().lt("criado_em", cincoAnos).select("id"),
  ]);
  if (ips.error) throw new Error(`limparAceites ip: ${ips.error.message}`);
  if (velhos.error) throw new Error(`limparAceites: ${velhos.error.message}`);
  return { ips: ips.data?.length ?? 0, apagados: velhos.data?.length ?? 0 };
}
