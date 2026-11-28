import { NextRequest, type NextFetchEvent } from "next/server";
import { afterEach, describe, expect, it } from "vitest";
import { COOKIE_ORIGEM, middleware } from "@/middleware";

const evento = { waitUntil: () => {} } as unknown as NextFetchEvent;
const pedir = (url: string, headers: Record<string, string> = {}) => middleware(new NextRequest(url, { headers }), evento);

afterEach(() => {
  delete process.env.ADMIN_SENHA;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

describe("código do motorista", () => {
  it("guarda o código no cookie e tira da URL", () => {
    const r = pedir("https://narota.com.br/buscar?m=rael&categoria=diarista");
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://narota.com.br/buscar?categoria=diarista");
    expect(r.cookies.get(COOKIE_ORIGEM)?.value).toBe("RAEL");
  });
  it("ignora código inválido", () => {
    const r = pedir("https://narota.com.br/?m=<script>");
    expect(r.headers.get("location")).toBeNull();
    expect(r.cookies.get(COOKIE_ORIGEM)).toBeUndefined();
  });
});

describe("senha do /admin", () => {
  const basic = (senha: string) => ({ authorization: `Basic ${btoa(`equipe:${senha}`)}` });

  it("demonstração sem senha: aberto", () => {
    expect(pedir("https://narota.com.br/admin").status).toBe(200);
  });
  it("com banco e sem senha definida: fechado", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "teste";
    expect(pedir("https://narota.com.br/admin").status).toBe(503);
  });
  it("pede senha e aceita só a certa, também na API", () => {
    process.env.ADMIN_SENHA = "segredo-de-teste";
    expect(pedir("https://narota.com.br/admin").status).toBe(401);
    expect(pedir("https://narota.com.br/admin", basic("errada")).status).toBe(401);
    expect(pedir("https://narota.com.br/api/admin/moderar", { authorization: "Basic %%%" }).status).toBe(401);
    expect(pedir("https://narota.com.br/admin", basic("segredo-de-teste")).status).toBe(200);
  });
  it("não confunde /administrador com /admin", () => {
    process.env.ADMIN_SENHA = "segredo-de-teste";
    expect(pedir("https://narota.com.br/administrador").status).toBe(200);
  });
});
