import "server-only";
import { db } from "./repo";
import { erroDoBanco as falhou } from "./erros";

/** Números de um dia, vindos do QR de um motorista. */
export type DiaIndicacao = { dia: string; leituras: number; pessoas: number; contas: number; anuncios: number; contatos: number };
export type Totais = Omit<DiaIndicacao, "dia">;

const zero = (): Totais => ({ leituras: 0, pessoas: 0, contas: 0, anuncios: 0, contatos: 0 });

/** Hoje no fuso de Brasília, como AAAA-MM-DD. */
export function hojeBrasilia(agora = Date.now()) {
  return new Date(agora - 3 * 3600_000).toISOString().slice(0, 10);
}

export function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Soma os dias a partir de `desde` (inclusive). Sem `desde`, soma tudo. */
export function somar(dias: DiaIndicacao[], desde?: string): Totais {
  return dias.reduce((t, d) => {
    if (desde && d.dia < desde) return t;
    return {
      leituras: t.leituras + d.leituras,
      pessoas: t.pessoas + d.pessoas,
      contas: t.contas + d.contas,
      anuncios: t.anuncios + d.anuncios,
      contatos: t.contatos + d.contatos,
    };
  }, zero());
}

/** Últimos `n` dias (do mais antigo para hoje), com zero nos dias sem movimento. */
export function ultimosDias(dias: DiaIndicacao[], n: number, hoje = hojeBrasilia()): DiaIndicacao[] {
  const porDia = new Map(dias.map((d) => [d.dia, d]));
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(hoje, i - n + 1);
    return porDia.get(dia) ?? { dia, ...zero() };
  });
}

/** Números por dia do QR. null = sem banco (demonstração). */
export async function indicacoesMotorista(codigo: string): Promise<DiaIndicacao[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s.rpc("indicacoes_motorista", { p_codigo: codigo });
  if (error) {
    // Banco ainda sem a migração das indicações: mostra vazio em vez de quebrar a página.
    falhou("indicacoesMotorista", error.code === "PGRST202" ? null : error);
    return [];
  }
  return (data as Record<string, unknown>[]).map((l) => ({
    dia: String(l.dia).slice(0, 10),
    leituras: Number(l.leituras),
    pessoas: Number(l.pessoas),
    contas: Number(l.contas),
    anuncios: Number(l.anuncios),
    contatos: Number(l.contatos),
  }));
}

/** Números de demonstração (sem banco), para ver como a página fica. */
export function demoIndicacoes(hoje = hojeBrasilia()): DiaIndicacao[] {
  const base = [3, 5, 2, 0, 6, 8, 4, 7, 9, 5, 3, 11, 6, 10];
  return base.map((l, i) => ({
    dia: somarDias(hoje, i - base.length + 1),
    leituras: l + Math.floor(l / 3),
    pessoas: l,
    contas: Math.floor(l / 3),
    anuncios: i % 4 === 0 ? 1 : 0,
    contatos: Math.floor(l / 4),
  }));
}
