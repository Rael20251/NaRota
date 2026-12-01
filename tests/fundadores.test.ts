import { describe, expect, it } from "vitest";

describe("fundadores sem banco (demonstração)", () => {
  it("não marca ninguém e mostra vagas entre 0 e 10", async () => {
    const { marcarFundador, vagasFundador, FUNDADORES_POR_CIDADE } = await import("../src/lib/fundadores");
    expect(await marcarFundador("x")).toBe(false);
    const vagas = await vagasFundador(["diarista", "eletricista"], ["aguas-claras", "asa-sul"]);
    expect(vagas).toHaveLength(4);
    for (const v of vagas) {
      expect(v.restantes).toBeGreaterThanOrEqual(0);
      expect(v.restantes).toBeLessThanOrEqual(FUNDADORES_POR_CIDADE);
    }
  });
});
