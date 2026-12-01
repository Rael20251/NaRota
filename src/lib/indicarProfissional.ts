import "server-only";
import { db, motoristaDaOrigem } from "./repo";

/**
 * "Indicar um profissional": quem conhece um bom profissional deixa o nome e o WhatsApp dele,
 * e a equipe convida para anunciar. O WhatsApp só serve para esse convite.
 */
export type NovaIndicacao = {
  nome: string;
  telefone: string;
  categoria: string;
  regiao?: string | null;
  motivo?: string | null;
  quemIndicou: string;
  usuarioId?: string | null;
  motorista?: string;
  /** Quem indicou deixou mostrar o primeiro nome e o motivo no perfil do profissional. */
  publicar?: boolean;
};

/** Anúncio publicado do dono deste WhatsApp, se houver. */
async function perfilPublicadoDoTelefone(s: NonNullable<ReturnType<typeof db>>, telefone: string) {
  const { data: donos } = await s.from("usuarios").select("id").eq("telefone", telefone).limit(5);
  if (!donos?.length) return null;
  const { data } = await s
    .from("perfis")
    .select("id")
    .in("usuario_id", donos.map((d) => d.id))
    .eq("status", "publicado")
    .order("criado_em", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/**
 * "nova": a equipe vai convidar. "no_site": o profissional já anuncia, e a indicação entra no perfil dele.
 * "repetida": esta pessoa já tinha indicado este profissional.
 */
export async function criarIndicacao(i: NovaIndicacao): Promise<{ situacao: "nova" | "no_site" | "repetida"; perfilId?: string }> {
  const s = db();
  if (!s) return { situacao: "nova" };
  const [{ data: cat }, { data: reg }, perfilId] = await Promise.all([
    s.from("categorias").select("id").eq("slug", i.categoria).maybeSingle(),
    i.regiao ? s.from("regioes").select("id").eq("slug", i.regiao).maybeSingle() : Promise.resolve({ data: null }),
    perfilPublicadoDoTelefone(s, i.telefone),
  ]);
  if (!cat) throw new Error("categoria inválida");
  const motorista = await motoristaDaOrigem(s, i.motorista, [i.usuarioId]);
  const { error } = await s.from("indicacoes_profissionais").insert({
    nome: i.nome,
    telefone: i.telefone,
    categoria_id: cat.id,
    regiao_id: reg?.id ?? null,
    motivo: i.motivo || null,
    quem_indicou: i.quemIndicou,
    usuario_id: i.usuarioId ?? null,
    motorista_id: motorista?.id ?? null,
    perfil_id: perfilId,
    publicar: !!i.publicar,
    convidado_em: perfilId ? new Date().toISOString() : null,
  });
  if (error?.code === "23505") return { situacao: "repetida" };
  if (error) throw new Error(`indicação: ${error.message}`);
  return perfilId ? { situacao: "no_site", perfilId } : { situacao: "nova" };
}

/** Anúncio aprovado: as indicações do WhatsApp do dono passam a contar no perfil. */
export async function vincularIndicacoes(perfilId: string) {
  const s = db();
  if (!s) return 0;
  const { data: perfil } = await s.from("perfis").select("usuarios(telefone)").eq("id", perfilId).maybeSingle();
  const telefone = (perfil?.usuarios as unknown as { telefone: string | null } | null)?.telefone;
  if (!telefone) return 0;
  const { data, error } = await s
    .from("indicacoes_profissionais")
    .update({ perfil_id: perfilId, convidado_em: new Date().toISOString() })
    .eq("telefone", telefone)
    .is("perfil_id", null)
    .select("id");
  if (error) throw new Error(`vincularIndicacoes: ${error.message}`);
  return data?.length ?? 0;
}

export type IndicacoesDoPerfil = { total: number; recados: { quem: string; motivo: string }[] };

/** "Indicado por N clientes" no perfil, com até 3 recados de quem deixou mostrar. */
export async function indicacoesDoPerfil(perfilId: string): Promise<IndicacoesDoPerfil> {
  const s = db();
  if (!s) return { total: 0, recados: [] };
  const { data, error } = await s
    .from("indicacoes_profissionais")
    .select("quem_indicou, motivo, publicar, criado_em")
    .eq("perfil_id", perfilId)
    .order("criado_em", { ascending: false })
    .limit(50);
  if (error) throw new Error(`indicacoesDoPerfil: ${error.message}`);
  const lista = data ?? [];
  return {
    total: lista.length,
    recados: lista
      // Recado público: sem links nem números de telefone.
      .filter((l) => l.publicar && l.motivo && !/https?:|www\.|\d[\d\s().-]{7,}\d/i.test(l.motivo as string))
      .slice(0, 3)
      .map((l) => ({ quem: (l.quem_indicou as string).trim().split(/\s+/)[0], motivo: l.motivo as string })),
  };
}

export type IndicacaoAberta = { id: string; nome: string; telefone: string; categoria: string; regiao: string | null; motivo: string | null; quemIndicou: string; em: string };

/** Indicações que a equipe ainda não convidou. */
export async function indicacoesAbertas(): Promise<IndicacaoAberta[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s
    .from("indicacoes_profissionais")
    .select("id, nome, telefone, motivo, quem_indicou, criado_em, categorias(slug), regioes(slug)")
    .is("convidado_em", null)
    .is("perfil_id", null)
    .order("criado_em", { ascending: false })
    .limit(100);
  if (error) throw new Error(`indicacoesAbertas: ${error.message}`);
  type Linha = { id: string; nome: string; telefone: string; motivo: string | null; quem_indicou: string; criado_em: string; categorias: { slug: string } | null; regioes: { slug: string } | null };
  return ((data ?? []) as unknown as Linha[]).map((l) => ({
    id: l.id,
    nome: l.nome,
    telefone: l.telefone,
    categoria: l.categorias?.slug ?? "outros",
    regiao: l.regioes?.slug ?? null,
    motivo: l.motivo,
    quemIndicou: l.quem_indicou,
    em: l.criado_em,
  }));
}

export async function marcarConvidado(id: string) {
  const s = db();
  if (!s) return true;
  const { error } = await s.from("indicacoes_profissionais").update({ convidado_em: new Date().toISOString() }).eq("id", id).is("convidado_em", null);
  if (error) throw new Error(`marcarConvidado: ${error.message}`);
  return true;
}

/** O WhatsApp de quem foi indicado e não anunciou não fica guardado para sempre: some 60 dias depois. */
export async function limparIndicacoesAntigas() {
  const s = db();
  if (!s) return 0;
  const { data, error } = await s
    .from("indicacoes_profissionais")
    .delete()
    .is("perfil_id", null)
    .lt("criado_em", new Date(Date.now() - 60 * 86400000).toISOString())
    .select("id");
  if (error) throw new Error(`limparIndicacoesAntigas: ${error.message}`);
  return data?.length ?? 0;
}
