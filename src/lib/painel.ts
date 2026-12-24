import "server-only";
import { hojeBrasilia, somarDias } from "./dias";
import { db } from "./repo";

/** Números do painel do admin: motoristas, QR, pagantes e procura por serviços. */
export type LinhaMotorista = {
  codigo: string;
  nome: string;
  status: string;
  acessos: number;
  acessos30d: number;
  cadastros: number;
  contatos: number;
  pagamentos: number;
  receitaCentavos: number;
};

export type Painel = {
  motoristas: { total: number; ativos: number; pendentes: number; novos30d: number; porSemana: { rotulo: string; n: number }[]; lista: LinhaMotorista[] };
  qr: { total: number; ultimos30d: number; cadastrosVindos: number };
  pagantes: { pagamentos: number; destaquesAtivos: number; receitaTotalCentavos: number; receita30dCentavos: number; planosPro: number };
  procura: {
    buscasHoje: number;
    buscas7d: number;
    buscas30d: number;
    porDia: { dia: string; n: number }[];
    topProfissoes: { slug: string; n: number }[];
    topCidades: { slug: string; n: number }[];
    visitasPerfil30d: number;
    contatos30d: number;
    pedidosOrcamento30d: number;
  };
};

const rotuloSemana = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

/** Segunda-feira da semana de um dia (AAAA-MM-DD). */
function inicioSemana(dia: string) {
  const d = new Date(`${dia}T12:00:00Z`);
  const volta = (d.getUTCDay() + 6) % 7;
  return somarDias(dia, -volta);
}

function top(mapa: Map<string, number>, n: number) {
  return [...mapa.entries()].filter(([k]) => k).sort((a, b) => b[1] - a[1]).slice(0, n).map(([slug, v]) => ({ slug, n: v }));
}

/** Agrupa e soma o que o banco devolveu (separado para poder testar sem banco). */
export function montarPainel(
  hoje: string,
  d: {
    motoristas: { status: string; criado_em: string }[];
    lista: LinhaMotorista[];
    acessosTotal: number;
    acessos30d: number;
    cadastrosVindos: number;
    pagos: { valor_centavos: number; fim: string | null; criado_em: string }[];
    planosPro: number;
    buscas: { dia: string; categoria: string; regiao: string; total: number }[];
    visitas30d: number;
    contatos30d: number;
    orcamentos30d: number;
  },
  agora = new Date(),
): Painel {
  const desde30 = somarDias(hoje, -29);
  const semanas = Array.from({ length: 8 }, (_, i) => somarDias(inicioSemana(hoje), -7 * (7 - i)));
  const porSemana = semanas.map((s) => ({
    rotulo: rotuloSemana(s),
    n: d.motoristas.filter((m) => inicioSemana(m.criado_em.slice(0, 10)) === s).length,
  }));
  const dias14 = Array.from({ length: 14 }, (_, i) => somarDias(hoje, i - 13));
  const somaDia = new Map<string, number>();
  const somaCat = new Map<string, number>();
  const somaReg = new Map<string, number>();
  for (const b of d.buscas) {
    somaDia.set(b.dia, (somaDia.get(b.dia) ?? 0) + b.total);
    if (b.dia >= desde30) {
      somaCat.set(b.categoria, (somaCat.get(b.categoria) ?? 0) + b.total);
      somaReg.set(b.regiao, (somaReg.get(b.regiao) ?? 0) + b.total);
    }
  }
  const somaDesde = (inicio: string) => d.buscas.filter((b) => b.dia >= inicio).reduce((s, b) => s + b.total, 0);
  return {
    motoristas: {
      total: d.motoristas.length,
      ativos: d.motoristas.filter((m) => m.status === "ativo").length,
      pendentes: d.motoristas.filter((m) => m.status === "pendente").length,
      novos30d: d.motoristas.filter((m) => m.criado_em.slice(0, 10) >= desde30).length,
      porSemana,
      lista: d.lista,
    },
    qr: { total: d.acessosTotal, ultimos30d: d.acessos30d, cadastrosVindos: d.cadastrosVindos },
    pagantes: {
      pagamentos: d.pagos.length,
      destaquesAtivos: d.pagos.filter((p) => p.fim && new Date(p.fim) > agora).length,
      receitaTotalCentavos: d.pagos.reduce((s, p) => s + p.valor_centavos, 0),
      receita30dCentavos: (d.pagos.filter((p) => p.criado_em.slice(0, 10) >= desde30).reduce((s, p) => s + p.valor_centavos, 0)),
      planosPro: d.planosPro,
    },
    procura: {
      buscasHoje: somaDesde(hoje),
      buscas7d: somaDesde(somarDias(hoje, -6)),
      buscas30d: somaDesde(desde30),
      porDia: dias14.map((dia) => ({ dia, n: somaDia.get(dia) ?? 0 })),
      topProfissoes: top(somaCat, 6),
      topCidades: top(somaReg, 6),
      visitasPerfil30d: d.visitas30d,
      contatos30d: d.contatos30d,
      pedidosOrcamento30d: d.orcamentos30d,
    },
  };
}

/** Lê o banco. Sem banco (demonstração), devolve null. */
export async function dadosPainel(agora = new Date()): Promise<Painel | null> {
  const s = db();
  if (!s) return null;
  const hoje = hojeBrasilia(agora);
  const desde30 = somarDias(hoje, -29);
  const desde30Iso = `${desde30}T03:00:00Z`;
  const [mot, lista, qrT, qr30, vindos, pagos, pro, buscas, visitas, contatos, orc] = await Promise.all([
    s.from("motoristas").select("status, criado_em").limit(5000),
    s.rpc("painel_motoristas"),
    s.from("acessos_qr").select("id", { count: "exact", head: true }),
    s.from("acessos_qr").select("id", { count: "exact", head: true }).gte("criado_em", desde30Iso),
    s.from("usuarios").select("id", { count: "exact", head: true }).not("origem_motorista", "is", null),
    s.from("destaques").select("valor_centavos, fim, criado_em").eq("pagamento", "pago").neq("produto", "fundador").limit(5000),
    s.from("usuarios").select("id", { count: "exact", head: true }).eq("plano", "pro").is("pro_ate", null),
    s.from("buscas_dia").select("dia, categoria, regiao, total").gte("dia", somarDias(hoje, -59)).limit(10000),
    s.from("perfil_visitas").select("visitas").gte("dia", desde30).limit(20000),
    s.from("pedidos_contato").select("id", { count: "exact", head: true }).gte("criado_em", desde30Iso),
    s.from("pedidos_orcamento").select("id", { count: "exact", head: true }).gte("criado_em", desde30Iso),
  ]);
  const erro = [mot, lista, qrT, qr30, vindos, pagos, pro, buscas, visitas, contatos, orc].find((r) => r.error)?.error;
  if (erro) throw new Error(`painel: ${erro.message}`);
  type Rpc = { codigo: string; nome: string; status: string; acessos: number; acessos_30d: number; cadastros: number; contatos: number; pagamentos: number; receita_centavos: number };
  return montarPainel(
    hoje,
    {
      motoristas: (mot.data ?? []) as { status: string; criado_em: string }[],
      lista: ((lista.data ?? []) as Rpc[]).map((m) => ({
        codigo: m.codigo,
        nome: m.nome,
        status: m.status,
        acessos: Number(m.acessos),
        acessos30d: Number(m.acessos_30d),
        cadastros: Number(m.cadastros),
        contatos: Number(m.contatos),
        pagamentos: Number(m.pagamentos),
        receitaCentavos: Number(m.receita_centavos),
      })),
      acessosTotal: qrT.count ?? 0,
      acessos30d: qr30.count ?? 0,
      cadastrosVindos: vindos.count ?? 0,
      pagos: (pagos.data ?? []) as { valor_centavos: number; fim: string | null; criado_em: string }[],
      planosPro: pro.count ?? 0,
      buscas: (buscas.data ?? []) as { dia: string; categoria: string; regiao: string; total: number }[],
      visitas30d: ((visitas.data ?? []) as { visitas: number }[]).reduce((t, v) => t + v.visitas, 0),
      contatos30d: contatos.count ?? 0,
      orcamentos30d: orc.count ?? 0,
    },
    agora,
  );
}

/** Números de exemplo para a demonstração (sem banco). Fictícios. */
export function painelDemonstracao(agora = new Date()): Painel {
  const hoje = hojeBrasilia(agora);
  const dia = (n: number) => somarDias(hoje, -n);
  const buscas = Array.from({ length: 30 }, (_, i) => [
    { dia: dia(i), categoria: "diarista", regiao: "aguas-claras", total: 6 + ((i * 7) % 5) },
    { dia: dia(i), categoria: "eletricista", regiao: "asa-sul", total: 3 + ((i * 3) % 4) },
    { dia: dia(i), categoria: "contador", regiao: "taguatinga", total: 1 + (i % 3) },
    { dia: dia(i), categoria: "", regiao: "", total: 4 + (i % 4) },
  ]).flat();
  return montarPainel(
    hoje,
    {
      motoristas: Array.from({ length: 14 }, (_, i) => ({ status: i < 11 ? "ativo" : "pendente", criado_em: `${dia(i * 4)}T12:00:00Z` })),
      lista: [
        { codigo: "JOAO01", nome: "João (demo)", status: "ativo", acessos: 84, acessos30d: 31, cadastros: 6, contatos: 9, pagamentos: 2, receitaCentavos: 1980 },
        { codigo: "ANA22", nome: "Ana (demo)", status: "ativo", acessos: 51, acessos30d: 22, cadastros: 3, contatos: 5, pagamentos: 1, receitaCentavos: 1490 },
        { codigo: "PEDRO7", nome: "Pedro (demo)", status: "pendente", acessos: 0, acessos30d: 0, cadastros: 0, contatos: 0, pagamentos: 0, receitaCentavos: 0 },
      ],
      acessosTotal: 135,
      acessos30d: 53,
      cadastrosVindos: 9,
      pagos: [
        { valor_centavos: 490, fim: `${somarDias(hoje, 3)}T00:00:00Z`, criado_em: `${dia(4)}T12:00:00Z` },
        { valor_centavos: 1490, fim: `${somarDias(hoje, 20)}T00:00:00Z`, criado_em: `${dia(10)}T12:00:00Z` },
        { valor_centavos: 490, fim: `${dia(20)}T00:00:00Z`, criado_em: `${dia(27)}T12:00:00Z` },
      ],
      planosPro: 0,
      buscas,
      visitas30d: 412,
      contatos30d: 37,
      orcamentos30d: 8,
    },
    agora,
  );
}
