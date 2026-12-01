import { describe, expect, it } from "vitest";

describe("indicar profissional sem banco (demonstração)", () => {
  it("aceita a indicação e não guarda nada", async () => {
    const { criarIndicacao, indicacoesAbertas, limparIndicacoesAntigas } = await import("../src/lib/indicarProfissional");
    expect(await criarIndicacao({ nome: "Maria", telefone: "5561999990000", categoria: "diarista", quemIndicou: "Ana" })).toBe("ok");
    expect(await indicacoesAbertas()).toBeNull();
    expect(await limparIndicacoesAntigas()).toBe(0);
  });
});
