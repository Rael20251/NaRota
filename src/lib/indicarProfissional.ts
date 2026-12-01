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
};

/** Devolve "repetida" quando o profissional já foi indicado (ou já está no site). */
export async function criarIndicacao(i: NovaIndicacao): Promise<"ok" | "repetida"> {
  const s = db();
  if (!s) return "ok";
  const [{ data: cat }, { data: reg }, { data: jaTem }] = await Promise.all([
    s.from("categorias").select("id").eq("slug", i.categoria).maybeSingle(),
    i.regiao ? s.from("regioes").select("id").eq("slug", i.regiao).maybeSingle() : Promise.resolve({ data: null }),
    s.from("usuarios").select("id").eq("telefone", i.telefone).maybeSingle(),
  ]);
  if (!cat) throw new Error("categoria inválida");
  if (jaTem) return "repetida";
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
  });
  if (error?.code === "23505") return "repetida";
  if (error) throw new Error(`indicação: ${error.message}`);
  return "ok";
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

/** O WhatsApp de quem foi indicado não fica guardado para sempre: some 60 dias depois. */
export async function limparIndicacoesAntigas() {
  const s = db();
  if (!s) return 0;
  const { data, error } = await s
    .from("indicacoes_profissionais")
    .delete()
    .lt("criado_em", new Date(Date.now() - 60 * 86400000).toISOString())
    .select("id");
  if (error) throw new Error(`limparIndicacoesAntigas: ${error.message}`);
  return data?.length ?? 0;
}
