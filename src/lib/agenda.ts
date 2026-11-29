import "server-only";
import type { Turno } from "./dados";
import { hojeBrasilia, somarDias } from "./dias";
import { db } from "./repo";

/** Compromisso da agenda do profissional. Só o dono vê. */
export type ItemAgenda = {
  id: string;
  dia: string; // AAAA-MM-DD
  turno: Turno;
  hora: string | null;
  cliente: string | null;
  local: string | null;
  observacao: string | null;
};

export type NovoItemAgenda = Omit<ItemAgenda, "id">;

const COLUNAS = "id, dia, turno, hora, cliente, local, observacao";
const ordemTurno: Record<Turno, number> = { manha: 0, tarde: 1, noite: 2 };

export function ordenarAgenda(itens: ItemAgenda[]) {
  return [...itens].sort(
    (a, b) => a.dia.localeCompare(b.dia) || ordemTurno[a.turno] - ordemTurno[b.turno] || (a.hora ?? "99").localeCompare(b.hora ?? "99"),
  );
}

/** De hoje até daqui a 60 dias. Sem banco (demonstração), devolve null. */
export async function listarAgenda(usuarioId: string, agora = new Date()): Promise<ItemAgenda[] | null> {
  const s = db();
  if (!s) return null;
  const hoje = hojeBrasilia(agora);
  const { data, error } = await s
    .from("agenda_itens")
    .select(COLUNAS)
    .eq("usuario_id", usuarioId)
    .gte("dia", hoje)
    .lte("dia", somarDias(hoje, 60))
    .order("dia")
    .limit(200);
  if (error) throw new Error(`agenda: ${error.message}`);
  return ordenarAgenda((data ?? []) as ItemAgenda[]);
}

export async function criarItemAgenda(usuarioId: string, i: NovoItemAgenda): Promise<ItemAgenda | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s.from("agenda_itens").insert({ usuario_id: usuarioId, ...i }).select(COLUNAS).single();
  if (error) throw new Error(`agenda criar: ${error.message}`);
  return data as ItemAgenda;
}

export async function apagarItemAgenda(usuarioId: string, id: string) {
  const s = db();
  if (!s) return true;
  const { data, error } = await s.from("agenda_itens").delete().eq("id", id).eq("usuario_id", usuarioId).select("id");
  if (error) throw new Error(`agenda apagar: ${error.message}`);
  return !!data?.length;
}

/** Compromissos de um dia, de todos os profissionais (para o lembrete da véspera). */
export async function agendaDoDia(dia: string) {
  const s = db();
  if (!s) return [];
  const { data, error } = await s.from("agenda_itens").select(`usuario_id, ${COLUNAS}`).eq("dia", dia).limit(1000);
  if (error) throw new Error(`agenda do dia: ${error.message}`);
  return (data ?? []) as (ItemAgenda & { usuario_id: string })[];
}
