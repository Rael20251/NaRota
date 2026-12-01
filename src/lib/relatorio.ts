import { nomeCategoria } from "./catalogo";
import { somarDias } from "./dias";

/**
 * Relatórios do admin: semanal por motorista (ROADMAP 4.5) e do piloto (6.2).
 * Este arquivo só calcula (dá para testar sem banco). A leitura do banco fica em relatorioBanco.ts.
 */

/** Primeiro dia do piloto (ROADMAP: 11 semanas, de 30/11/2026 a 14/02/2027). */
export const INICIO_PILOTO = "2026-11-30";

export type Periodo = { de: string; ate: string; rotulo: string; chave: "semana" | "7d" | "30d" | "piloto" | "livre" };

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const br = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/** Segunda-feira da semana de um dia. */
export function segundaDaSemana(dia: string) {
  const volta = (new Date(`${dia}T12:00:00Z`).getUTCDay() + 6) % 7;
  return somarDias(dia, -volta);
}

/** Lê o período pedido na URL. Padrão: a última semana fechada (segunda a domingo). */
export function lerPeriodo(hoje: string, p: { periodo?: string; de?: string; ate?: string }): Periodo {
  if (p.de && p.ate && DIA.test(p.de) && DIA.test(p.ate) && p.de <= p.ate) {
    const ate = p.ate > hoje ? hoje : p.ate;
    return { de: p.de, ate, rotulo: `${br(p.de)} a ${br(ate)}`, chave: "livre" };
  }
  if (p.periodo === "7d") return { de: somarDias(hoje, -6), ate: hoje, rotulo: "Últimos 7 dias", chave: "7d" };
  if (p.periodo === "30d") return { de: somarDias(hoje, -29), ate: hoje, rotulo: "Últimos 30 dias", chave: "30d" };
  if (p.periodo === "piloto") {
    const de = INICIO_PILOTO <= hoje ? INICIO_PILOTO : hoje;
    return { de, ate: hoje, rotulo: `Piloto inteiro (desde ${br(de)})`, chave: "piloto" };
  }
  const ate = somarDias(segundaDaSemana(hoje), -1);
  const de = somarDias(ate, -6);
  return { de, ate, rotulo: `Semana de ${br(de)} a ${br(ate)}`, chave: "semana" };
}

/** Começo e fim do período em horário de Brasília (UTC-3), para filtrar colunas timestamptz. */
export const limitesIso = (p: Pick<Periodo, "de" | "ate">) => ({ desde: `${p.de}T03:00:00Z`, antes: `${somarDias(p.ate, 1)}T03:00:00Z` });

export type DadosRelatorio = {
  motoristas: { id: string; codigo: string; nome: string; status: string }[];
  acessos: { motorista_id: string }[];
  contas: { origem_motorista: string | null }[];
  contatos: { motorista_id: string | null; estado_contratante: string; estado_profissional: string }[];
  /** Contatos com dia de serviço dentro do período. */
  servicos: { presenca: string | null; compareceu: boolean | null }[];
  buscas: { categoria: string; total: number }[];
  visitas: number;
  perfisNovos: number;
  perfisPublicados: number;
  avaliacoes: { nota: number }[];
  pagos: { valor_centavos: number; motorista_id: string | null; origem_motorista: string | null }[];
  orcamentos: number;
  denuncias: number;
  identidadesAprovadas: number;
};

export type LinhaMotoristaRelatorio = {
  codigo: string;
  nome: string;
  status: string;
  acessos: number;
  contas: number;
  contatos: number;
  pagamentos: number;
  receitaCentavos: number;
};

export type Relatorio = {
  totais: {
    acessosQr: number;
    contasNovas: number;
    contasPeloQr: number;
    buscas: number;
    visitasPerfil: number;
    contatos: number;
    contatosPeloQr: number;
    fecharamOsDois: number;
    perfisNovos: number;
    perfisPublicados: number;
    avaliacoes: number;
    notaMedia: number | null;
    pagamentos: number;
    receitaCentavos: number;
    orcamentos: number;
    denuncias: number;
    identidadesAprovadas: number;
  };
  comparecimento: { servicos: number; confirmaramVespera: number; avisaramQueNao: number; respondidos: number; compareceram: number; taxa: number | null };
  /** Contatos por acesso ao QR (em %). */
  conversaoQr: number | null;
  topProfissoes: { nome: string; n: number }[];
  motoristas: LinhaMotoristaRelatorio[];
};

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : null);

export function montarRelatorio(d: DadosRelatorio): Relatorio {
  const porMotorista = new Map(d.motoristas.map((m) => [m.id, { codigo: m.codigo, nome: m.nome, status: m.status, acessos: 0, contas: 0, contatos: 0, pagamentos: 0, receitaCentavos: 0 }]));
  for (const a of d.acessos) { const m = porMotorista.get(a.motorista_id); if (m) m.acessos++; }
  for (const c of d.contas) { const m = c.origem_motorista ? porMotorista.get(c.origem_motorista) : undefined; if (m) m.contas++; }
  for (const c of d.contatos) { const m = c.motorista_id ? porMotorista.get(c.motorista_id) : undefined; if (m) m.contatos++; }
  for (const p of d.pagos) {
    // Igual ao painel: conta para o motorista que trouxe o pagamento ou quem trouxe o dono do anúncio.
    const id = p.motorista_id ?? p.origem_motorista;
    const m = id ? porMotorista.get(id) : undefined;
    if (m) { m.pagamentos++; m.receitaCentavos += p.valor_centavos; }
  }
  const motoristas = [...porMotorista.values()]
    .filter((m) => m.status === "ativo" || m.acessos || m.contas || m.contatos || m.pagamentos)
    .sort((a, b) => b.acessos - a.acessos || b.contatos - a.contatos || a.codigo.localeCompare(b.codigo));

  const porProfissao = new Map<string, number>();
  for (const b of d.buscas) if (b.categoria) porProfissao.set(b.categoria, (porProfissao.get(b.categoria) ?? 0) + b.total);

  const servicos = d.servicos.length;
  const respondidos = d.servicos.filter((s) => s.compareceu !== null).length;
  const compareceram = d.servicos.filter((s) => s.compareceu === true).length;
  const notas = d.avaliacoes.map((a) => a.nota);
  const acessosQr = d.acessos.length;
  const contatosPeloQr = d.contatos.filter((c) => c.motorista_id).length;

  return {
    totais: {
      acessosQr,
      contasNovas: d.contas.length,
      contasPeloQr: d.contas.filter((c) => c.origem_motorista).length,
      buscas: d.buscas.reduce((t, b) => t + b.total, 0),
      visitasPerfil: d.visitas,
      contatos: d.contatos.length,
      contatosPeloQr,
      fecharamOsDois: d.contatos.filter((c) => c.estado_contratante === "fechou" && c.estado_profissional === "fechou").length,
      perfisNovos: d.perfisNovos,
      perfisPublicados: d.perfisPublicados,
      avaliacoes: notas.length,
      notaMedia: notas.length ? Math.round((notas.reduce((t, n) => t + n, 0) / notas.length) * 10) / 10 : null,
      pagamentos: d.pagos.length,
      receitaCentavos: d.pagos.reduce((t, p) => t + p.valor_centavos, 0),
      orcamentos: d.orcamentos,
      denuncias: d.denuncias,
      identidadesAprovadas: d.identidadesAprovadas,
    },
    comparecimento: {
      servicos,
      confirmaramVespera: d.servicos.filter((s) => s.presenca === "vou").length,
      avisaramQueNao: d.servicos.filter((s) => s.presenca === "nao_vou").length,
      respondidos,
      compareceram,
      taxa: pct(compareceram, respondidos),
    },
    conversaoQr: pct(contatosPeloQr, acessosQr),
    topProfissoes: [...porProfissao.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([slug, n]) => ({ nome: nomeCategoria(slug), n })),
    motoristas,
  };
}

const reais = (c: number) => (c / 100).toFixed(2).replace(".", ",");
/** Evita fórmula no Excel/Sheets (=, +, -, @) e escapa aspas. */
const celula = (v: string | number) => {
  const t = String(v);
  const seguro = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
  return /[";\n]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

/** Planilha (CSV com ;, abre direto no Excel em português). */
export function relatorioCsv(r: Relatorio, p: Periodo) {
  const t = r.totais;
  const linhas: (string | number)[][] = [
    ["Relatório NaRota", p.rotulo],
    [],
    ["Indicador", "Valor"],
    ["Acessos pelo QR", t.acessosQr],
    ["Contas novas", t.contasNovas],
    ["Contas vindas do QR", t.contasPeloQr],
    ["Buscas", t.buscas],
    ["Visitas a perfis", t.visitasPerfil],
    ["Contatos pelo WhatsApp", t.contatos],
    ["Contatos vindos do QR", t.contatosPeloQr],
    ["Contratações confirmadas pelos dois", t.fecharamOsDois],
    ["Serviços com dia marcado", r.comparecimento.servicos],
    ["Confirmaram na véspera", r.comparecimento.confirmaramVespera],
    ["Avisaram que não iam", r.comparecimento.avisaramQueNao],
    ["Compareceram (de respondidos)", `${r.comparecimento.compareceram} de ${r.comparecimento.respondidos}`],
    ["Perfis novos", t.perfisNovos],
    ["Perfis publicados (hoje)", t.perfisPublicados],
    ["Avaliações", t.avaliacoes],
    ["Nota média", t.notaMedia === null ? "-" : String(t.notaMedia).replace(".", ",")],
    ["Destaques pagos", t.pagamentos],
    ["Receita (R$)", reais(t.receitaCentavos)],
    ["Pedidos de orçamento", t.orcamentos],
    ["Denúncias", t.denuncias],
    ["Identidades conferidas", t.identidadesAprovadas],
    [],
    ["Motorista", "Código", "Situação", "Acessos ao QR", "Contas criadas", "Contatos", "Pagamentos", "Receita (R$)"],
    ...r.motoristas.map((m) => [m.nome, m.codigo, m.status, m.acessos, m.contas, m.contatos, m.pagamentos, reais(m.receitaCentavos)]),
  ];
  return "﻿" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");
}
