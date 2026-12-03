import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({ sessaoAtual: async () => null }));
vi.mock("@/lib/repo", () => ({ db: () => null }));

const { foraDaArea, localDoAcesso } = await import("@/lib/area");

const h = (o: Record<string, string>) => new Headers(o);

describe("área atendida (DF e Entorno)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("libera DF e Goiás", () => {
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "DF" })))).toBe(false);
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "go" })))).toBe(false);
  });

  it("barra outros estados e outros países", () => {
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "SP" })))).toBe(true);
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "PT", "x-vercel-ip-country-region": "11" })))).toBe(true);
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "US" })))).toBe(true);
  });

  it("sem dados da Vercel (computador local) ou Brasil sem estado, deixa passar", () => {
    expect(foraDaArea(localDoAcesso(h({})))).toBe(false);
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "BR" })))).toBe(false);
  });

  it("TRAVA_AREA=desligada desliga a trava", () => {
    vi.stubEnv("TRAVA_AREA", "desligada");
    expect(foraDaArea(localDoAcesso(h({ "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "SP" })))).toBe(false);
  });

  it("lê a cidade com acento", () => {
    expect(localDoAcesso(h({ "x-vercel-ip-city": "S%C3%A3o%20Paulo" })).cidade).toBe("São Paulo");
  });
});
