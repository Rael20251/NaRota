import { describe, expect, it } from "vitest";
import { iguais, senhaDoCabecalho, situacaoAdmin } from "@/lib/adminAuth";
import { caminhoSeguro } from "@/lib/auth";

const basic = (senha: string) => `Basic ${btoa(`admin:${senha}`)}`;
const comBanco = { NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" };

describe("senha do /admin", () => {
  it("só libera com a senha certa", () => {
    const env = { ...comBanco, ADMIN_SENHA: "segredo-longo" };
    expect(situacaoAdmin(basic("segredo-longo"), env)).toBe("liberado");
    expect(situacaoAdmin(basic("segredo-curto"), env)).toBe("senha_errada");
    expect(situacaoAdmin(null, env)).toBe("senha_errada");
    expect(situacaoAdmin("Bearer segredo-longo", env)).toBe("senha_errada");
    expect(situacaoAdmin("Basic %%%", env)).toBe("senha_errada");
  });

  it("com banco de verdade e sem senha configurada, ninguém entra", () => {
    expect(situacaoAdmin(basic("qualquer"), comBanco)).toBe("sem_senha_configurada");
    expect(situacaoAdmin(null, {})).toBe("liberado"); // só na demonstração, sem banco
  });

  it("lê a senha mesmo com dois-pontos e compara sem atalhos", () => {
    expect(senhaDoCabecalho(basic("a:b:c"))).toBe("a:b:c");
    expect(iguais("abc", "abc")).toBe(true);
    expect(iguais("abc", "abd")).toBe(false);
    expect(iguais("abc", "abcd")).toBe(false);
  });
});

describe("volta depois do login", () => {
  it("aceita só caminhos do próprio site", () => {
    expect(caminhoSeguro("/motorista?codigo=ANA01")).toBe("/motorista?codigo=ANA01");
    for (const golpe of ["https://golpe.com", "//golpe.com", "/\\golpe.com", "/\t/golpe.com", "/\n/golpe.com", "/ /golpe.com", "javascript:alert(1)"]) {
      expect(caminhoSeguro(golpe)).toBe("/conta");
    }
  });
});
