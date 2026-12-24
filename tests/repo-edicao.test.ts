import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
type Resposta = { data?: unknown; error?: { code: string; message: string } | null; count?: number };
type Chamada = { tabela: string; op: string; dados?: Record<string, unknown> };
/** Resposta de cada "tabela:operação"; o que não estiver aqui responde vazio, sem erro. */
let respostas: Record<string, Resposta> = {};
const chamadas: Chamada[] = [];
function consulta(tabela: string) {
  const c: Chamada = { tabela, op: "select" };
  const fim = () => (chamadas.push(c), { data: null, error: null, count: 1, ...respostas[`${tabela}:${c.op}`] });
  const q: Record<string, unknown> = {};
  for (const m of ["select", "eq", "in", "neq", "is", "gte", "order", "limit"]) q[m] = () => q;
  for (const op of ["update", "upsert", "insert", "delete"]) q[op] = (dados: Record<string, unknown>) => ((c.op = op), (c.dados = dados), q);
  q.maybeSingle = async () => fim();
  q.single = async () => fim();
  q.then = (ok: (r: unknown) => void) => ok(fim());
  return q;
}
const rpc = vi.fn(async () => ({ data: true as unknown, error: null }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: consulta, rpc }) }));
vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://banco.exemplo");
vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "teste");

const { enviarAvaliacao, moderar, publicarPerfil } = await import("@/lib/repo");
const de = (tabela: string, op: string) => chamadas.filter((c) => c.tabela === tabela && c.op === op);

const form = {
  nome: "Ana", telefone: "5561900000001", tipo: "servicos" as const, categoria: "diarista", titulo: "Faxina completa", descricao: "Faço faxina.",
  servicos: ["Faxina"], regioes: ["asa-sul"], dias: ["seg"], turnos: [], precoMin: 180, precoMax: null, unidadePreco: "por diária",
  usuarioId: "u1", editarId: "p1", geradoPorIa: false,
};
const noAr = {
  tipo: "servicos", titulo: "Faxina completa", descricao: "Faço faxina.", servicos: ["Faxina"], unidade_preco: "por diária",
  categorias: { slug: "diarista" }, perfil_regioes: [{ regioes: { slug: "asa-sul" } }],
};

beforeEach(() => {
  chamadas.length = 0;
  rpc.mockClear();
  respostas = {
    "categorias:select": { data: { id: 1 } },
    "regioes:select": { data: [{ id: 7, slug: "asa-sul" }] },
    "perfis:select": { data: noAr },
    "perfis:update": { data: { id: "p1" } },
  };
});

describe("editar anúncio publicado", () => {
  it("só o preço: muda na hora, sem sair do ar", async () => {
    expect((await publicarPerfil(form))?.situacao).toBe("no_ar");
    const [u] = de("perfis", "update");
    expect(u.dados).toMatchObject({ preco_min_centavos: 18000 });
    expect(u.dados).not.toHaveProperty("status");
    expect(de("edicoes_perfil", "upsert")).toHaveLength(0);
  });

  it("texto novo: espera na fila e o texto do anúncio no ar não muda", async () => {
    expect((await publicarPerfil({ ...form, descricao: "Texto novo" }))?.situacao).toBe("mudanca_em_revisao");
    expect(de("edicoes_perfil", "upsert")[0].dados).toMatchObject({ perfil_id: "p1", descricao: "Texto novo", regioes: [7] });
    for (const u of de("perfis", "update")) {
      expect(u.dados).not.toHaveProperty("status");
      expect(u.dados).not.toHaveProperty("descricao");
    }
  });

  it("sem a migração, ou trocando o registro: volta inteiro para revisão, como antes", async () => {
    respostas["edicoes_perfil:upsert"] = { error: { code: "PGRST205", message: "não existe" } };
    respostas["edicoes_perfil:delete"] = { error: { code: "PGRST205", message: "não existe" } };
    expect((await publicarPerfil({ ...form, descricao: "Texto novo" }))?.situacao).toBe("em_revisao");
    expect(de("perfis", "update")[0].dados).toMatchObject({ status: "em_revisao", descricao: "Texto novo" });
    chamadas.length = 0;
    expect((await publicarPerfil({ ...form, tirarDoAr: true }))?.situacao).toBe("em_revisao");
  });

  it("a equipe só aprova a versão que leu", async () => {
    expect(await moderar("edicao", "p1", true, undefined, "v1")).toBe(true);
    expect(rpc).toHaveBeenCalledWith("aplicar_edicao_perfil", { p_perfil: "p1", p_versao: "v1" });
    rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(moderar("edicao", "p1", true, undefined, "v1")).rejects.toThrow("mudou");
    await expect(moderar("edicao", "p1", true)).rejects.toThrow("mudou");
  });
});

describe("avaliação enviada de novo", () => {
  const nova = { pedidoId: "c1", papel: "contratante" as const, autor: "Bia", nota: 5, criterios: ["Pontual"], comentario: "Ótimo" };
  it("mudada volta para a fila de moderação", async () => {
    respostas["avaliacoes:select"] = { data: { nota: 5, criterios: ["Pontual"], comentario: "Outro texto" } };
    await enviarAvaliacao(nova);
    expect(de("avaliacoes", "upsert")[0].dados).toMatchObject({ moderacao: "pendente", comentario: "Ótimo" });
  });
  it("igual não mexe na aprovação", async () => {
    respostas["avaliacoes:select"] = { data: { nota: 5, criterios: ["Pontual"], comentario: "Ótimo" } };
    expect(await enviarAvaliacao(nova)).toBe(true);
    expect(de("avaliacoes", "upsert")).toHaveLength(0);
  });
});
