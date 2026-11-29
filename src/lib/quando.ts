/**
 * Data e horário das oportunidades: campos estruturados e o texto que aparece no site.
 * Vagas antigas só têm o texto livre (`quando`) e continuam aparecendo como antes.
 */

export type TipoOportunidade = "diaria" | "freelancer" | "temporaria" | "fixa";

export const tiposOportunidade: { slug: TipoOportunidade; nome: string; ajuda: string }[] = [
  { slug: "diaria", nome: "Diária", ajuda: "Um dia de trabalho" },
  { slug: "freelancer", nome: "Freelancer", ajuda: "Um serviço ou evento" },
  { slug: "temporaria", nome: "Temporária", ajuda: "Algumas semanas ou meses" },
  { slug: "fixa", nome: "Vaga fixa", ajuda: "Trabalho contínuo" },
];

export const nomeTipo = (t?: string) => tiposOportunidade.find((x) => x.slug === t)?.nome ?? "Diária";

export type Agenda = {
  dataInicio: string | null; // AAAA-MM-DD
  dataFim: string | null;
  horaInicio: string | null; // HH:MM
  horaFim: string | null;
  dataFlexivel: boolean;
  horarioACombinar: boolean;
  detalhe?: string;
};

const semana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function dia(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return `${semana[dt.getUTCDay()]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

function hora(h: string) {
  const [hh, mm] = h.split(":");
  return mm && mm !== "00" ? `${Number(hh)}h${mm}` : `${Number(hh)}h`;
}

/** "Sáb, 05/12 · 18h às 23h", "Data flexível · Horário a combinar"… */
export function descreverQuando(a: Agenda) {
  const partes: string[] = [];
  if (a.dataFlexivel || !a.dataInicio) partes.push("Data flexível");
  else if (a.dataFim && a.dataFim !== a.dataInicio) partes.push(`${dia(a.dataInicio)} a ${dia(a.dataFim)}`);
  else partes.push(dia(a.dataInicio));
  if (a.horarioACombinar || !a.horaInicio) partes.push("Horário a combinar");
  else partes.push(a.horaFim ? `${hora(a.horaInicio)} às ${hora(a.horaFim)}` : `a partir das ${hora(a.horaInicio)}`);
  if (a.detalhe?.trim()) partes.push(a.detalhe.trim());
  return partes.join(" · ").slice(0, 80);
}

/** Data de hoje em Brasília (AAAA-MM-DD). */
export function hojeEmBrasilia(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

export function somarDias(iso: string, n: number) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Próxima data (a partir de hoje) que cai no dia da semana pedido ("seg"…"dom"). */
export function proximaData(diaSemana: string, hoje = hojeEmBrasilia()) {
  const alvo = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"].indexOf(diaSemana);
  if (alvo < 0) return null;
  const [a, m, d] = hoje.split("-").map(Number);
  const atual = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return somarDias(hoje, (alvo - atual + 7) % 7);
}

export type Periodo = "hoje" | "semana" | "mes" | "flexivel";

export const periodos: { slug: Periodo; nome: string }[] = [
  { slug: "hoje", nome: "Hoje" },
  { slug: "semana", nome: "Próximos 7 dias" },
  { slug: "mes", nome: "Próximos 30 dias" },
  { slug: "flexivel", nome: "Data flexível" },
];

type ComAgenda = { dataInicio?: string; dataFim?: string; dataFlexivel?: boolean };

/** Já passou? (sem data estruturada, nunca passa: vagas antigas seguem aparecendo). */
export function jaPassou(o: ComAgenda, hoje = hojeEmBrasilia()) {
  if (o.dataFlexivel || !o.dataInicio) return false;
  return (o.dataFim ?? o.dataInicio) < hoje;
}

/** A oportunidade cai no período escolhido? */
export function noPeriodo(o: ComAgenda, p: Periodo, hoje = hojeEmBrasilia()) {
  if (p === "flexivel") return !!o.dataFlexivel;
  if (o.dataFlexivel || !o.dataInicio) return false;
  const fim = somarDias(hoje, p === "hoje" ? 0 : p === "semana" ? 6 : 29);
  return o.dataInicio <= fim && (o.dataFim ?? o.dataInicio) >= hoje;
}
