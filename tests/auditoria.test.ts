import { beforeEach, describe, expect, it, vi } from "vitest";

// Banco de mentira, só com o que estes testes usam (filtros do PostgREST em memória).
type Linha = Record<string, unknown>;
const tabelas: Record<string, Linha[]> = {};
function consulta(tabela: string) {
  const filtros: ((l: Linha) => boolean)[] = [];
  let ordem: string | null = null;
  let limite = Infinity;
  let patch: Linha | null = null;
  const q = {
    select: () => q,
    insert: async () => ({ data: null, error: null }),
    update: (p: Linha) => ((patch = p), q),
    eq: (c: string, v: unknown) => (filtros.push((l) => l[c] === v), q),
    lte: (c: string, v: string) => (filtros.push((l) => String(l[c]) <= v), q),
    gte: (c: string, v: string) => (filtros.push((l) => String(l[c]) >= v), q),
    or: (expr: string) => {
      const partes = expr.split(",").map((p) => p.split("."));
      filtros.push((l) => partes.some(([c, op, v]) => (op === "is" ? l[c] == null : l[c] === v)));
      return q;
    },
    order: (c: string) => ((ordem = c), q),
    limit: (n: number) => ((limite = n), q),
    maybeSingle: async () => ({ data: null, error: null }),
    then: (ok: (r: { data: Linha[] | null; error: null }) => void) => {
      const linhas = (tabelas[tabela] ?? []).filter((l) => filtros.every((f) => f(l)));
      if (patch) {
        linhas.forEach((l) => Object.assign(l, patch));
        return ok({ data: null, error: null });
      }
      if (ordem) linhas.sort((a, b) => String(a[ordem!]).localeCompare(String(b[ordem!])));
      return ok({ data: linhas.slice(0, limite), error: null });
    },
  };
  return q;
}
vi.mock("@/lib/repo", () => ({ db: () => ({ from: consulta }) }));

const avisados: string[] = [];
vi.mock("@/lib/avisos", () => ({
  avisosAtivos: () => true,
  avisarUsuario: async (id: string) => (avisados.push(id), true),
  avisar: async () => true,
}));

const dia = (d: number) => new Date(Date.now() + d * 86400000).toISOString();

beforeEach(() => {
  for (const k of Object.keys(tabelas)) delete tabelas[k];
  avisados.length = 0;
  process.env.WHATSAPP_TOKEN = "teste";
  process.env.WHATSAPP_PHONE_NUMBER_ID = "1";
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ messages: [{ id: "w" }] }), { status: 200 })));
});

const perfilDe = (dono: string, telefone: string) => ({ titulo: "Diarista", categorias: { slug: "diarista" }, usuarios: { nome_publico: dono, telefone, ativo: true } });

describe("Fechou? diário (fila travada)", () => {
  it("200 contatos sem telefone não impedem o aviso de um contato novo de outro profissional", async () => {
    const { enviarPerguntasFechou } = await import("@/lib/whatsapp");
    const linhas: Linha[] = [];
    for (let i = 0; i < 200; i++) {
      linhas.push({ id: `a${i}`, token_dono: `td${i}`, token_clicou: `tc${i}`, telefone_clicou: null, estado_contratante: "aberto", estado_profissional: "aberto", avisado_dono_em: null, avisado_clicou_em: null, perguntar_em: dia(-3), criado_em: dia(-5), perfis: perfilDe("Ana", "5561900000001"), oportunidades: null });
    }
    linhas.push({ id: "b", token_dono: "tdb", token_clicou: "tcb", telefone_clicou: null, estado_contratante: "aberto", estado_profissional: "aberto", avisado_dono_em: null, avisado_clicou_em: null, perguntar_em: dia(-1), criado_em: dia(-3), perfis: perfilDe("Bia", "5561900000002"), oportunidades: null });
    tabelas.pedidos_contato = linhas;

    const enviadosPara = () => (vi.mocked(fetch).mock.calls as unknown as [string, RequestInit][]).map(([, i]) => JSON.parse(String(i.body)).to);
    let rodadas = 0;
    while (!enviadosPara().includes("5561900000002") && rodadas < 3) {
      await enviarPerguntasFechou();
      rodadas++;
    }
    expect(enviadosPara()).toContain("5561900000002");
    // Ana recebe no máximo 3 por rodada; os contatos dela não ficam presos no começo da fila.
    expect(enviadosPara().filter((t) => t === "5561900000001").length).toBeLessThanOrEqual(3 * rodadas);
    expect(linhas.filter((l) => l.avisado_clicou_em).length).toBeGreaterThan(0);
  });
});

describe("Lembrete da véspera", () => {
  it("manda no máximo 2 lembretes para a mesma pessoa, mesmo com muitos contatos marcados para amanhã", async () => {
    const { rodarLembretes, MAX_VESPERA_POR_PESSOA } = await import("@/lib/lembretes");
    const { hojeBrasilia, somarDias } = await import("@/lib/dias");
    const amanha = somarDias(hojeBrasilia(new Date()), 1);
    tabelas.pedidos_contato = Array.from({ length: 20 }, (_, i) => ({
      id: `p${i}`, token_dono: `d${i}`, token_clicou: `c${i}`, usuario_id: null, telefone_clicou: null, perfil_id: "perfil-vitima",
      data_servico: amanha, estado_contratante: "fechou", estado_profissional: "aberto",
      perfis: { usuario_id: "dono-vitima", titulo: "Diarista", usuarios: { nome_publico: "Maria" } }, oportunidades: null,
    }));
    const silencio = vi.spyOn(console, "error").mockImplementation(() => {});
    await rodarLembretes(new Date());
    silencio.mockRestore();
    expect(avisados.filter((id) => id === "dono-vitima").length).toBe(MAX_VESPERA_POR_PESSOA);
  });
});

describe("Admin só aceita pedidos do próprio site", () => {
  it("recusa formulário de outro site e aceita o painel", async () => {
    const { pedidoAdminDeFora } = await import("@/lib/adminAuth");
    const base = { metodo: "POST", host: "narota.com.br", origem: "https://narota.com.br", secFetchSite: "same-origin", tipo: "application/json" };
    expect(pedidoAdminDeFora(base)).toBe(false);
    expect(pedidoAdminDeFora({ ...base, tipo: "text/plain" })).toBe(true);
    expect(pedidoAdminDeFora({ ...base, secFetchSite: "cross-site" })).toBe(true);
    expect(pedidoAdminDeFora({ ...base, secFetchSite: null, origem: "https://golpe.com" })).toBe(true);
    expect(pedidoAdminDeFora({ ...base, secFetchSite: null, origem: null })).toBe(false);
    expect(pedidoAdminDeFora({ ...base, metodo: "GET", tipo: null, origem: "https://golpe.com" })).toBe(false);
  });
});
