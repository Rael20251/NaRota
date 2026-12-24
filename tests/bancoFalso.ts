/** Banco de mentira para os testes: tabelas em memória com os filtros do PostgREST que o site usa. */
type Linha = Record<string, unknown>;
export const tabelas: Record<string, Linha[]> = {};
export const chamadasRpc: [string, unknown][] = [];

export function limparBanco() {
  for (const k of Object.keys(tabelas)) delete tabelas[k];
  chamadasRpc.length = 0;
}

const valor = (l: Linha, coluna: string): unknown => coluna.split(".").reduce<unknown>((o, k) => (o as Linha | null | undefined)?.[k], l);

function condicao(expr: string) {
  const [c, op, ...resto] = expr.split(".");
  const v = resto.join(".");
  return (l: Linha) => (op === "is" ? valor(l, c) == null : String(valor(l, c)) === v);
}

function consulta(tabela: string) {
  const filtros: ((l: Linha) => boolean)[] = [];
  let ordem: { c: string; asc: boolean } | null = null;
  let limite = Infinity;
  let acao: { tipo: "ler" } | { tipo: "mudar"; dados: Linha } | { tipo: "apagar" } | { tipo: "criar"; linhas: Linha[] } = { tipo: "ler" };
  const filtro = (f: (l: Linha) => boolean) => (filtros.push(f), q);
  const rodar = () => {
    const todas = (tabelas[tabela] ??= []);
    if (acao.tipo === "criar") {
      const novas = acao.linhas.map((l, i) => ({ id: `${tabela}-${todas.length + i + 1}`, ...l }));
      todas.push(...novas);
      return { data: novas, error: null, count: novas.length };
    }
    let achadas = todas.filter((l) => filtros.every((f) => f(l)));
    if (acao.tipo === "mudar") achadas.forEach((l) => Object.assign(l, (acao as { dados: Linha }).dados));
    if (acao.tipo === "apagar") tabelas[tabela] = todas.filter((l) => !achadas.includes(l));
    if (ordem) achadas = [...achadas].sort((a, b) => String(valor(a, ordem!.c)).localeCompare(String(valor(b, ordem!.c))) * (ordem!.asc ? 1 : -1));
    achadas = achadas.slice(0, limite);
    return { data: achadas, error: null, count: achadas.length };
  };
  const um = async () => {
    const r = rodar();
    return { ...r, data: r.data[0] ?? null };
  };
  const q = {
    select: () => q,
    insert: (l: Linha | Linha[]) => ((acao = { tipo: "criar", linhas: Array.isArray(l) ? l : [l] }), q),
    upsert: (l: Linha) => ((acao = { tipo: "criar", linhas: [l] }), q),
    update: (dados: Linha) => ((acao = { tipo: "mudar", dados }), q),
    delete: () => ((acao = { tipo: "apagar" }), q),
    eq: (c: string, v: unknown) => filtro((l) => valor(l, c) === v),
    neq: (c: string, v: unknown) => filtro((l) => valor(l, c) !== v),
    is: (c: string, v: unknown) => filtro((l) => (valor(l, c) ?? null) === v),
    in: (c: string, v: unknown[]) => filtro((l) => v.includes(valor(l, c))),
    lt: (c: string, v: string) => filtro((l) => valor(l, c) != null && String(valor(l, c)) < v),
    lte: (c: string, v: string) => filtro((l) => valor(l, c) != null && String(valor(l, c)) <= v),
    gte: (c: string, v: string) => filtro((l) => valor(l, c) != null && String(valor(l, c)) >= v),
    or: (expr: string) => {
      const partes = expr.split(",").map(condicao);
      return filtro((l) => partes.some((p) => p(l)));
    },
    order: (c: string, o?: { ascending?: boolean }) => ((ordem = { c, asc: o?.ascending !== false }), q),
    limit: (n: number) => ((limite = n), q),
    maybeSingle: um,
    single: um,
    then: (ok: (r: ReturnType<typeof rodar>) => unknown, falha?: (e: unknown) => unknown) => Promise.resolve().then(rodar).then(ok, falha),
  };
  return q;
}

export const bancoFalso = {
  from: consulta,
  rpc: async (nome: string, args: unknown) => (chamadasRpc.push([nome, args]), { data: true, error: null }),
};
