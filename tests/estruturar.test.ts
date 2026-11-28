import { describe, expect, it } from "vitest";
import { estruturarLocal } from "@/lib/estruturar";

describe("estruturarLocal (perfil sem IA)", () => {
  it("reconhece diarista, dias, bairros e preço", () => {
    const p = estruturarLocal("Sou diarista, faço faxina e passo roupa na Asa Sul e em Águas Claras, segunda e sexta. Cobro 180 a diária.");
    expect(p.categoria).toBe("diarista");
    expect(p.regioes).toEqual(expect.arrayContaining(["asa-sul", "aguas-claras"]));
    expect(p.dias).toEqual(expect.arrayContaining(["seg", "sex"]));
    expect(p.servicos).toEqual(expect.arrayContaining(["Faxina completa", "Passar roupa"]));
    expect(p.precoMin).toBe(180);
  });

  it("reconhece reparos", () => {
    const p = estruturarLocal("Troco chuveiro, tomada e torneira em Taguatinga");
    expect(p.categoria).toBe("reparos");
    expect(p.regioes).toContain("taguatinga");
  });

  it("avisa quando falta informação", () => {
    const p = estruturarLocal("trabalho bem");
    expect(p.avisos.length).toBeGreaterThan(0);
  });
});
