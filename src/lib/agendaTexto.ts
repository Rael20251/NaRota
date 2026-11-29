import type { Turno } from "./dados";

/** Textos da agenda, usados no site e no lembrete (sem nada do servidor, para poder testar). */
export const nomeTurno: Record<Turno, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };

type Item = { turno: Turno; hora: string | null; cliente: string | null; local: string | null };

/** "Manhã, 08:30 · Dona Maria · Asa Sul" */
export function linhaDoCompromisso(i: Item) {
  const quando = i.hora ? `${nomeTurno[i.turno]}, ${i.hora}` : nomeTurno[i.turno];
  return [quando, i.cliente, i.local].filter(Boolean).join(" · ");
}

/** Texto do lembrete da véspera, juntando os compromissos do dia. */
export function textoLembreteAgenda(itens: Item[]) {
  if (itens.length === 1) return `Amanhã você tem: ${linhaDoCompromisso(itens[0])}.`;
  return `Amanhã você tem ${itens.length} compromissos: ${itens.map(linhaDoCompromisso).join("; ")}.`;
}
