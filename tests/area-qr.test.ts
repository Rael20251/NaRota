import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
const jar = new Map<string, string>();
let cabecalhos: Record<string, string> = {};
vi.mock("next/headers", () => ({
  headers: async () => new Headers(cabecalhos),
  cookies: async () => ({ get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined) }),
}));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), after: () => {} }));
vi.mock("@/lib/auth", () => ({ sessaoAtual: async () => null }));

const motoristas = [
  { id: "m1", codigo: "RAEL", status: "ativo", ativo: true },
  { id: "m2", codigo: "PENDENTE", status: "pendente", ativo: true },
];
function consulta(tabela: string) {
  const filtros: [string, unknown][] = [];
  const q = {
    select: () => q,
    insert: async () => ({ error: null }),
    eq: (c: string, v: unknown) => (filtros.push([c, v]), q),
    maybeSingle: async () => ({
      data: tabela === "motoristas" ? motoristas.find((m) => filtros.every(([c, v]) => (m as Record<string, unknown>)[c] === v)) ?? null : null,
      error: null,
    }),
  };
  return q;
}
vi.mock("@/lib/repo", () => ({ db: () => ({ from: consulta }) }));

const { barrarForaDaArea, localPrecisaConferir, paginaForaDaArea } = await import("@/lib/area");

const SP = { "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "SP" };
const pedido = (local: Record<string, string>, codigo?: string) =>
  new NextRequest("https://exemplo.com/api", { method: "POST", headers: { ...local, ...(codigo ? { cookie: `narota_origem=${codigo}` } : {}) } });

describe("passageiro que leu o QR e o 4G mostra outro estado", () => {
  beforeEach(() => {
    jar.clear();
    cabecalhos = {};
  });

  it.each(["contato", "orcamento", "lembrete"] as const)("libera %s", async (acao) => {
    expect(await barrarForaDaArea(pedido(SP, "RAEL"), acao)).toBeNull();
  });

  it("publicar vaga continua barrado", async () => {
    expect((await barrarForaDaArea(pedido(SP, "RAEL"), "vaga"))?.status).toBe(403);
  });

  it("sem QR, com código inventado ou de motorista não aprovado continua barrado", async () => {
    expect((await barrarForaDaArea(pedido(SP), "contato"))?.status).toBe(403);
    expect((await barrarForaDaArea(pedido(SP, "INVENTADO"), "contato"))?.status).toBe(403);
    expect((await barrarForaDaArea(pedido(SP, "PENDENTE"), "contato"))?.status).toBe(403);
  });

  it("fora do Brasil o QR não libera", async () => {
    expect((await barrarForaDaArea(pedido({ "x-vercel-ip-country": "PT" }, "RAEL"), "contato"))?.status).toBe(403);
  });

  it("a página de orçamento abre; a de vaga mostra o aviso", async () => {
    cabecalhos = SP;
    jar.set("narota_origem", "RAEL");
    expect(await paginaForaDaArea("orcamento")).toBe(false);
    expect(await paginaForaDaArea("vaga")).toBe(true);
  });
});

describe("quem anuncia e o 4G mostra outro estado", () => {
  it("não é barrado, nem na página nem ao publicar", async () => {
    cabecalhos = SP;
    expect(await paginaForaDaArea("anuncio")).toBe(false);
    expect(await barrarForaDaArea(pedido(SP), "anuncio")).toBeNull();
  });

  it("sem o GPS a equipe confere; com o GPS ou com a internet daqui, não precisa", async () => {
    expect(await localPrecisaConferir(pedido(SP), false)).toBe(true);
    expect(await localPrecisaConferir(pedido(SP), true)).toBe(false);
    expect(await localPrecisaConferir(pedido({ "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "DF" }), false)).toBe(false);
  });

  it("de fora do Brasil continua barrado, mesmo dizendo que tem GPS", async () => {
    const PT = { "x-vercel-ip-country": "PT" };
    expect((await barrarForaDaArea(pedido(PT), "anuncio"))?.status).toBe(403);
    cabecalhos = PT;
    expect(await paginaForaDaArea("anuncio")).toBe(true);
  });
});
