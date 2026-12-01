import { describe, expect, it } from "vitest";
import { controlador, VERSAO_TERMOS } from "../src/lib/termos";
import { limparAceitesAntigos, registrarAceite } from "../src/lib/aceites";

describe("aceite dos Termos", () => {
  it("tem versão e não quebra sem banco", async () => {
    expect(VERSAO_TERMOS).toMatch(/^\d+\.\d+$/);
    expect(controlador().cidade).toBe("Brasília, DF");
    await expect(registrarAceite(null, { contexto: "conta" })).resolves.toBeUndefined();
    expect(await limparAceitesAntigos()).toEqual({ ips: 0, apagados: 0 });
  });
});
