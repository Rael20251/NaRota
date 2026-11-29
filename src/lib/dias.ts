/** Datas no horário de Brasília (UTC-3, sem horário de verão). */

/** Hoje em Brasília (AAAA-MM-DD). */
export function hojeBrasilia(agora = new Date()) {
  return new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
}

export function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Semana do ano no padrão ISO (AAAA-Www). */
export function semanaDoAno(dia: string) {
  const d = new Date(`${dia}T12:00:00Z`);
  const diaSemana = (d.getUTCDay() + 6) % 7; // segunda = 0
  const quinta = new Date(d);
  quinta.setUTCDate(d.getUTCDate() - diaSemana + 3);
  const ano = quinta.getUTCFullYear();
  const primeiraQuinta = new Date(Date.UTC(ano, 0, 4));
  primeiraQuinta.setUTCDate(primeiraQuinta.getUTCDate() - ((primeiraQuinta.getUTCDay() + 6) % 7) + 3);
  const semana = 1 + Math.round((quinta.getTime() - primeiraQuinta.getTime()) / (7 * 86400000));
  return `${ano}-W${String(semana).padStart(2, "0")}`;
}

/** Segunda-feira? */
export const ehSegunda = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay() === 1;
