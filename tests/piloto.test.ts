import { describe, expect, it } from "vitest";
import { MAIS_PROCURADAS, REGIOES_PILOTO, regioesComPiloto, regioesPorGrupo } from "../src/lib/catalogo";

describe("cidades do piloto", () => {
  it("aparecem primeiro, em 'Mais procuradas', sem tirar nenhuma cidade dos grupos", () => {
    expect(regioesComPiloto[0].grupo).toBe(MAIS_PROCURADAS);
    expect(regioesComPiloto[0].regioes.map((r) => r.slug)).toEqual(REGIOES_PILOTO);
    expect(regioesComPiloto.slice(1)).toEqual(regioesPorGrupo);
  });
});
