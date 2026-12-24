import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { avisarUsuario } from "./avisos";
import { faltaMigracao } from "./edicao";
import { db, ErroCodigo } from "./repo";

/** Recado da equipe sobre um anúncio ou vaga recusado. */
export type Recado = { motivo: string; podeCorrigir: boolean };

const AVISO_MIGRACAO = "Falta aplicar a migração 20261224120000 no Supabase para usar isto.";

/**
 * Guarda o motivo da recusa e avisa a pessoa por e-mail. O e-mail sai mesmo se a tabela ainda não existe;
 * nesse caso só não aparece em Minha conta. Edição recusada: o anúncio de antes continua no ar.
 */
export async function recusarComMotivo(tipo: "perfil" | "edicao" | "vaga", id: string, motivo: string, podeCorrigir: boolean) {
  const s = db();
  if (!s) return;
  const coluna = tipo === "vaga" ? "oportunidade_id" : "perfil_id";
  const { error } = await s
    .from("recados_moderacao")
    .upsert({ [coluna]: id, motivo, pode_corrigir: podeCorrigir, criado_em: new Date().toISOString() }, { onConflict: coluna });
  if (error && !faltaMigracao(error)) console.error("[recado]", error.message);
  const alvo =
    tipo === "vaga"
      ? await s.from("oportunidades").select("dono:contratante_id, titulo").eq("id", id).maybeSingle()
      : await s.from("perfis").select("dono:usuario_id, titulo").eq("id", id).maybeSingle();
  const d = alvo.data as unknown as { dono: string; titulo: string } | null;
  if (!d) return;
  // Editar só existe para anúncio de profissional; vaga recusada se publica de novo.
  const corrigir = podeCorrigir && tipo !== "vaga" && !error;
  const oque = tipo === "vaga" ? "A vaga" : tipo === "edicao" ? "A mudança no anúncio" : "O anúncio";
  await avisarUsuario(d.dono, {
    chave: `recusado:${tipo}:${id}:${Date.now()}`,
    assunto: podeCorrigir ? "falta um ajuste para publicar" : "não foi possível publicar",
    texto: [
      `${oque} "${d.titulo}" ${podeCorrigir ? "precisa de um ajuste antes de aparecer" : "não foi aprovado"}. Recado da equipe: ${motivo}`,
      ...(tipo === "edicao" ? ["Enquanto isso, a versão de antes continua no ar."] : []),
      ...(corrigir ? ["Abra o link, corrija e envie de novo. Leva 1 minuto."] : []),
    ].join("\n\n"),
    caminho: corrigir ? "/ofereco?editar=1" : tipo === "vaga" && podeCorrigir ? "/contratar" : "/conta",
  });
}

/** Recados que ainda valem, por id do anúncio ou da vaga. */
export async function recadosDe(s: SupabaseClient, coluna: "perfil_id" | "oportunidade_id", ids: string[]): Promise<Map<string, Recado>> {
  if (!ids.length) return new Map();
  const { data, error } = await s.from("recados_moderacao").select(`${coluna}, motivo, pode_corrigir`).in(coluna, ids);
  if (faltaMigracao(error)) return new Map();
  if (error) throw new Error(`recados: ${error.message}`);
  return new Map(((data ?? []) as unknown as Record<string, unknown>[]).map((r) => [r[coluna] as string, { motivo: r.motivo as string, podeCorrigir: !!r.pode_corrigir }]));
}

// Contas -----------------------------------------------------------------------------

export type ContaBloqueada = { id: string; nome: string; email: string | null; motivo: string; em: string };

/** Contas bloqueadas, da mais recente para a mais antiga. null: a migração ainda não foi aplicada. */
export async function contasBloqueadas(): Promise<ContaBloqueada[] | null> {
  const s = db();
  if (!s) return [];
  const { data, error } = await s.from("contas_bloqueadas").select("usuario_id, motivo, criado_em, usuarios(nome_publico, email)").order("criado_em", { ascending: false }).limit(200);
  if (faltaMigracao(error)) return null;
  if (error) throw new Error(`contas bloqueadas: ${error.message}`);
  type Linha = { usuario_id: string; motivo: string; criado_em: string; usuarios: { nome_publico: string; email: string | null } | null };
  return ((data ?? []) as unknown as Linha[]).map((l) => ({ id: l.usuario_id, nome: l.usuarios?.nome_publico ?? "Conta", email: l.usuarios?.email ?? null, motivo: l.motivo, em: l.criado_em }));
}

/** Bloqueia (tudo da conta sai do ar) ou desbloqueia (os anúncios voltam para a fila). */
export async function mudarBloqueio(usuarioId: string, bloquear: boolean, motivo: string) {
  const s = db();
  if (!s) return;
  const { data, error } = bloquear
    ? await s.rpc("bloquear_conta", { p_usuario: usuarioId, p_motivo: motivo })
    : await s.rpc("desbloquear_conta", { p_usuario: usuarioId });
  if (faltaMigracao(error)) throw new ErroCodigo(AVISO_MIGRACAO);
  if (error) throw new Error(`bloqueio: ${error.message}`);
  if (data !== true) throw new ErroCodigo("Não achei essa conta. Atualize a página.");
}
