import { describe, expect, it } from "vitest";
import { caminhoSeguro } from "@/lib/auth";
import { sugerirCodigo } from "@/lib/contas";
import { ErroConta, erroDoBanco } from "@/lib/erros";
import { formatarTelefone } from "@/lib/telefone";

describe("login", () => {
  it("só volta para caminhos do próprio site", () => {
    expect(caminhoSeguro("/ofereco?tipo=servicos")).toBe("/ofereco?tipo=servicos");
    expect(caminhoSeguro("https://golpe.com")).toBe("/conta");
    expect(caminhoSeguro("//golpe.com")).toBe("/conta");
    expect(caminhoSeguro("/\\golpe.com")).toBe("/conta");
    expect(caminhoSeguro(null)).toBe("/conta");
  });
});

describe("contas", () => {
  it("código de motorista é legível e válido", () => {
    expect(sugerirCodigo("João da Silva")).toMatch(/^JOAODASI\d{3}$/);
    expect(sugerirCodigo("1")).toMatch(/^NR\d{3}$/);
  });
  it("mostra o telefone salvo no formato brasileiro", () => {
    expect(formatarTelefone("5561999990000")).toBe("(61) 99999-0000");
    expect(formatarTelefone("556133330000")).toBe("(61) 3333-0000");
    expect(formatarTelefone(null)).toBe("");
  });
  it("limite do plano vira mensagem para a pessoa", () => {
    expect(() => erroDoBanco("x", { message: "limite_plano: o plano grátis permite 1 anúncio ativo" })).toThrow(ErroConta);
    try {
      erroDoBanco("x", { message: "limite_plano: o plano grátis permite 1 anúncio ativo" });
    } catch (e) {
      expect((e as ErroConta).status).toBe(409);
      expect((e as ErroConta).message).toMatch(/^O plano grátis permite 1 anúncio ativo\./);
    }
    expect(() => erroDoBanco("x", { message: "duplicate key", code: "23505" })).toThrow(Error);
    expect(() => erroDoBanco("x", null)).not.toThrow();
  });
});
