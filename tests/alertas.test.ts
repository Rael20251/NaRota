import { describe, expect, it } from "vitest";
import { combina, descreverAlerta } from "@/lib/alertas";

const alerta = { tipo: "perfil" as const, categoria: null, regiao: null, dia: null, tipo_vaga: null, termo: null };
const perfil = { categoria: "eletricista", regioes: ["asa-norte", "lago-norte"], dias: ["sab"], texto: "Troco chuveiro e tomada" };

describe("alertas de busca", () => {
  it("combina pelos filtros salvos", () => {
    expect(combina({ ...alerta, categoria: "eletricista", regiao: "asa-norte" }, perfil)).toBe(true);
    expect(combina({ ...alerta, categoria: "encanador" }, perfil)).toBe(false);
    expect(combina({ ...alerta, regiao: "gama" }, perfil)).toBe(false);
    expect(combina({ ...alerta, dia: "seg" }, perfil)).toBe(false);
    expect(combina({ ...alerta, termo: "chuveiro" }, perfil)).toBe(true);
    expect(combina({ ...alerta, termo: "pintura" }, perfil)).toBe(false);
  });
  it("vaga respeita o tipo", () => {
    const vaga = { categoria: "eventos", regioes: ["asa-sul"], dias: [], tipoVaga: "freelancer", texto: "Garçom" };
    expect(combina({ ...alerta, tipo: "vaga", tipo_vaga: "freelancer" } as never, vaga)).toBe(true);
    expect(combina({ ...alerta, tipo: "vaga", tipo_vaga: "fixa" } as never, vaga)).toBe(false);
  });
  it("descreve o alerta em português", () => {
    expect(descreverAlerta({ tipo: "perfil", categoria: "eletricista", regiao: "asa-norte" })).toBe("Eletricista em Asa Norte");
    expect(descreverAlerta({ tipo: "vaga" })).toBe("Vagas");
  });
});
