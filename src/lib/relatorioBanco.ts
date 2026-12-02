import "server-only";
import { db } from "./repo";
import { limitesIso, type DadosRelatorio, type Periodo } from "./relatorio";

const MAX = 20000;

/** Lê do banco tudo o que o relatório do período precisa. Sem banco (demonstração), devolve null. */
export async function dadosRelatorio(p: Periodo): Promise<DadosRelatorio | null> {
  const s = db();
  if (!s) return null;
  const { desde, antes } = limitesIso(p);
  const noPeriodo = { gte: desde, lt: antes };
  const [mot, ace, con, ped, srv, bus, vis, pfn, pfp, ava, pag, orc, den, ide] = await Promise.all([
    s.from("motoristas").select("id, codigo, nome, status").limit(2000),
    s.from("acessos_qr").select("motorista_id").gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt).limit(MAX),
    s.from("usuarios").select("origem_motorista").gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt).limit(MAX),
    s.from("pedidos_contato").select("motorista_id, estado_contratante, estado_profissional").gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt).limit(MAX),
    s.from("pedidos_contato").select("presenca, compareceu").gte("data_servico", p.de).lte("data_servico", p.ate).limit(MAX),
    s.from("buscas_dia").select("categoria, total").gte("dia", p.de).lte("dia", p.ate).limit(MAX),
    s.from("perfil_visitas").select("visitas").gte("dia", p.de).lte("dia", p.ate).limit(MAX),
    s.from("perfis").select("id", { count: "exact", head: true }).gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt),
    s.from("perfis").select("id", { count: "exact", head: true }).eq("status", "publicado"),
    s.from("avaliacoes").select("nota").gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt).limit(MAX),
    s.from("destaques").select("valor_centavos, motorista_id, perfis(usuarios(origem_motorista))").eq("pagamento", "pago").neq("produto", "fundador").gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt).limit(MAX),
    s.from("pedidos_orcamento").select("id", { count: "exact", head: true }).gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt),
    s.from("denuncias").select("id", { count: "exact", head: true }).gte("criado_em", noPeriodo.gte).lt("criado_em", noPeriodo.lt),
    s.from("verificacoes_identidade").select("id", { count: "exact", head: true }).eq("status", "aprovada").gte("decidido_em", noPeriodo.gte).lt("decidido_em", noPeriodo.lt),
  ]);
  // A contagem de identidades depende da migração nova: se faltar, o resto do relatório sai mesmo assim.
  const erro = [mot, ace, con, ped, srv, bus, vis, pfn, pfp, ava, pag, orc, den].find((r) => r.error)?.error;
  if (erro) throw new Error(`relatorio: ${erro.message}`);
  type Pago = { valor_centavos: number; motorista_id: string | null; perfis: { usuarios: { origem_motorista: string | null } | null } | null };
  return {
    motoristas: (mot.data ?? []) as DadosRelatorio["motoristas"],
    acessos: (ace.data ?? []) as DadosRelatorio["acessos"],
    contas: (con.data ?? []) as DadosRelatorio["contas"],
    contatos: (ped.data ?? []) as DadosRelatorio["contatos"],
    servicos: (srv.data ?? []) as DadosRelatorio["servicos"],
    buscas: ((bus.data ?? []) as { categoria: string; total: number }[]).map((b) => ({ categoria: b.categoria, total: Number(b.total) })),
    visitas: ((vis.data ?? []) as { visitas: number }[]).reduce((t, v) => t + Number(v.visitas), 0),
    perfisNovos: pfn.count ?? 0,
    perfisPublicados: pfp.count ?? 0,
    avaliacoes: (ava.data ?? []) as { nota: number }[],
    pagos: ((pag.data ?? []) as unknown as Pago[]).map((x) => ({
      valor_centavos: Number(x.valor_centavos),
      motorista_id: x.motorista_id,
      origem_motorista: x.perfis?.usuarios?.origem_motorista ?? null,
    })),
    orcamentos: orc.count ?? 0,
    denuncias: den.count ?? 0,
    identidadesAprovadas: ide.error ? 0 : (ide.count ?? 0),
  };
}

/** Números fictícios para a demonstração (sem banco). */
export function relatorioDemonstracao(): DadosRelatorio {
  const motoristas = [
    { id: "m1", codigo: "RAEL", nome: "Rael", status: "ativo" },
    { id: "m2", codigo: "JOAO", nome: "João P.", status: "ativo" },
    { id: "m3", codigo: "CARLA", nome: "Carla M.", status: "pendente" },
  ];
  const rep = <T,>(n: number, x: T) => Array.from({ length: n }, () => x);
  return {
    motoristas,
    acessos: [...rep(42, { motorista_id: "m1" }), ...rep(17, { motorista_id: "m2" })],
    contas: [...rep(6, { origem_motorista: "m1" }), ...rep(2, { origem_motorista: "m2" }), ...rep(5, { origem_motorista: null })],
    contatos: [
      ...rep(4, { motorista_id: "m1", estado_contratante: "fechou", estado_profissional: "fechou" }),
      ...rep(3, { motorista_id: "m1", estado_contratante: "aberto", estado_profissional: "aberto" }),
      ...rep(2, { motorista_id: "m2", estado_contratante: "fechou", estado_profissional: "aberto" }),
      ...rep(5, { motorista_id: null, estado_contratante: "aberto", estado_profissional: "aberto" }),
    ],
    servicos: [
      ...rep(4, { presenca: "vou", compareceu: true }),
      { presenca: "nao_vou", compareceu: false },
      { presenca: null, compareceu: null },
    ],
    buscas: [{ categoria: "diarista", total: 61 }, { categoria: "reparos", total: 34 }, { categoria: "eletricista", total: 12 }],
    visitas: 230,
    perfisNovos: 9,
    perfisPublicados: 24,
    avaliacoes: [{ nota: 5 }, { nota: 5 }, { nota: 4 }],
    pagos: [{ valor_centavos: 490, motorista_id: null, origem_motorista: "m1" }],
    orcamentos: 3,
    denuncias: 0,
    identidadesAprovadas: 2,
  };
}
