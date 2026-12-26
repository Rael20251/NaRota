import { describe, expect, it } from "vitest";
import { regioes } from "@/lib/catalogo";
import { regiaoDoPonto } from "@/lib/onde";
import limites from "@/lib/limites.json";

describe("cidade pelo GPS", () => {
  it.each([
    ["aguas-claras", -15.8351, -48.0386], // estação Concessionárias
    ["taguatinga", -15.8334, -48.0564], // Praça do Relógio
    ["asa-sul", -15.8131, -47.9026],
    ["asa-norte", -15.7637, -47.8834],
    ["noroeste", -15.7425, -47.9115],
    ["arapoanga", -15.6468, -47.6411],
    ["agua-quente", -15.9443, -48.2331],
    // Sedes dos municípios do Entorno (IBGE)
    ["aguas-lindas", -15.7617, -48.2816],
    ["valparaiso", -16.0651, -47.9757],
    ["novo-gama", -16.0592, -48.0417],
    ["cidade-ocidental", -16.0765, -47.9252],
    ["luziania", -16.253, -47.95],
    ["santo-antonio-do-descoberto", -15.9412, -48.2578],
    ["planaltina-go", -15.452, -47.6089],
    ["formosa", -15.54, -47.337],
    ["cristalina", -16.7676, -47.6131],
    ["padre-bernardo", -15.1605, -48.2833],
    ["alexania", -16.0834, -48.5076],
    ["cocalzinho", -15.7914, -48.7747],
  ])("%s", (slug, lat, lon) => {
    expect(regiaoDoPonto(lat, lon)).toBe(slug);
  });

  it("fora do DF e do Entorno devolve null", () => {
    expect(regiaoDoPonto(-23.5505, -46.6333)).toBeNull(); // São Paulo
    expect(regiaoDoPonto(-16.6864, -49.2643)).toBeNull(); // Goiânia
    expect(regiaoDoPonto(0, 0)).toBeNull();
  });

  it("todo contorno é de uma cidade do catálogo", () => {
    const slugs = regioes.map((r) => r.slug);
    for (const s of Object.keys(limites)) if (s !== "plano-piloto") expect(slugs).toContain(s);
  });
});
