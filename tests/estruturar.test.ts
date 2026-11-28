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

  it("reconhece eletricista", () => {
    const p = estruturarLocal("Troco chuveiro, tomada e disjuntor em Taguatinga");
    expect(p.categoria).toBe("eletricista");
    expect(p.regioes).toContain("taguatinga");
  });

  it("reconhece outras profissões", () => {
    expect(estruturarLocal("Faço unha, manicure e pedicure").categoria).toBe("beleza");
    expect(estruturarLocal("Faço frete e mudança com caminhão").categoria).toBe("fretes");
    expect(estruturarLocal("Dou aula de reforço de matemática").categoria).toBe("aulas");
  });

  it("sem profissão reconhecida, usa Outros e avisa", () => {
    const p = estruturarLocal("trabalho bem e sou pontual");
    expect(p.categoria).toBe("outros");
    expect(p.avisos.join(" ")).toMatch(/profissão/);
  });

  it("avisa quando falta informação", () => {
    const p = estruturarLocal("trabalho bem");
    expect(p.avisos.length).toBeGreaterThan(0);
  });
});
