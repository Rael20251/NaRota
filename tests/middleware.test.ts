import { NextRequest, type NextFetchEvent } from "next/server";
import { afterEach, describe, expect, it } from "vitest";
import { COOKIE_FONTE, COOKIE_ORIGEM, middleware } from "@/middleware";

const evento = { waitUntil: () => {} } as unknown as NextFetchEvent;
const pedir = (url: string, headers: Record<string, string> = {}) => middleware(new NextRequest(url, { headers }), evento);

afterEach(() => {
  delete process.env.ADMIN_SENHA;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});

describe("código do motorista", () => {
  it("guarda o código no cookie e tira da URL", async () => {
    const r = await pedir("https://narota.com.br/buscar?m=rael&categoria=diarista");
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://narota.com.br/buscar?categoria=diarista");
    expect(r.cookies.get(COOKIE_ORIGEM)?.value).toBe("RAEL");
  });
  it("ignora código inválido", async () => {
    const r = await pedir("https://narota.com.br/?m=<script>");
    expect(r.headers.get("location")).toBeNull();
    expect(r.cookies.get(COOKIE_ORIGEM)).toBeUndefined();
  });
});

describe("senha do /admin", () => {
  const basic = (senha: string) => ({ authorization: `Basic ${btoa(`equipe:${senha}`)}` });

  it("demonstração sem senha: aberto", async () => {
    expect((await pedir("https://narota.com.br/admin")).status).toBe(200);
  });
  it("com banco e sem senha definida: fechado", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "teste";
    expect((await pedir("https://narota.com.br/admin")).status).toBe(503);
  });
  it("pede senha e aceita só a certa, também na API", async () => {
    process.env.ADMIN_SENHA = "segredo-de-teste";
    expect((await pedir("https://narota.com.br/admin")).status).toBe(401);
    expect((await pedir("https://narota.com.br/admin", basic("errada"))).status).toBe(401);
    expect((await pedir("https://narota.com.br/api/admin/moderar", { authorization: "Basic %%%" })).status).toBe(401);
    expect((await pedir("https://narota.com.br/admin", basic("segredo-de-teste"))).status).toBe(200);
  });
  it("não confunde /administrador com /admin", async () => {
    process.env.ADMIN_SENHA = "segredo-de-teste";
    expect((await pedir("https://narota.com.br/administrador")).status).toBe(200);
  });
});

describe("sessão do login", () => {
  it("sem cookie de login, não chama o Supabase", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_teste";
    const r = await pedir("https://narota.com.br/buscar");
    expect(r.status).toBe(200);
    expect(r.cookies.getAll()).toEqual([]);
  });
});

describe("de onde a pessoa chegou", () => {
  it("link com etiqueta: guarda a origem limpa e tira da URL", async () => {
    const r = await pedir("https://narota.com.br/profissionais?o=Cartaz Loja Águas&x=1");
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://narota.com.br/profissionais?x=1");
    expect(r.cookies.get(COOKIE_FONTE)?.value).toBe("cartaz-loja-aguas");
  });
  it("etiqueta inválida: só tira da URL", async () => {
    const r = await pedir("https://narota.com.br/?o=!!");
    expect(r.headers.get("location")).toBe("https://narota.com.br/");
    expect(r.cookies.get(COOKIE_FONTE)).toBeUndefined();
  });
  it("chegada vinda do Google guarda a origem", async () => {
    const r = await pedir("https://narota.com.br/", { referer: "https://www.google.com.br/", "sec-fetch-dest": "document", host: "narota.com.br" });
    expect(r.cookies.get(COOKIE_FONTE)?.value).toBe("google");
  });
  it("navegação dentro do site e prefetch não contam", async () => {
    const r1 = await pedir("https://narota.com.br/buscar", { referer: "https://narota.com.br/", "sec-fetch-dest": "document", host: "narota.com.br" });
    expect(r1.cookies.get(COOKIE_FONTE)).toBeUndefined();
    const r2 = await pedir("https://narota.com.br/", { referer: "https://instagram.com/", "sec-fetch-dest": "empty", host: "narota.com.br" });
    expect(r2.cookies.get(COOKIE_FONTE)).toBeUndefined();
  });
  it("quem já tem origem não é sobrescrito pelo site de referência", async () => {
    const r = await pedir("https://narota.com.br/", { referer: "https://facebook.com/", "sec-fetch-dest": "document", host: "narota.com.br", cookie: "narota_fonte=instagram" });
    expect(r.cookies.get(COOKIE_FONTE)).toBeUndefined();
  });
});
