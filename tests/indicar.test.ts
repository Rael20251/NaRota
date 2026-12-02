import { describe, expect, it } from "vitest";

describe("indicar profissional sem banco (demonstração)", () => {
  it("aceita a indicação e não guarda nada", async () => {
    const { criarIndicacao, indicacoesAbertas, indicacoesDoPerfil, limparIndicacoesAntigas, vincularIndicacoes } = await import("../src/lib/indicarProfissional");
    expect(await criarIndicacao({ nome: "Maria", telefone: "5561999990000", categoria: "diarista", quemIndicou: "Ana" })).toEqual({ situacao: "nova" });
    expect(await indicacoesDoPerfil("x")).toEqual({ total: 0, recados: [] });
    expect(await vincularIndicacoes("x")).toBe(0);
    expect(await indicacoesAbertas()).toBeNull();
    expect(await limparIndicacoesAntigas()).toBe(0);
  });
});
