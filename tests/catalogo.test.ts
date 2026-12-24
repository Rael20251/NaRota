import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { categorias, naRegiao, regioes, regioesNoTexto } from "@/lib/catalogo";

describe("catálogo", () => {
  it("tem as 35 regiões administrativas do DF e o Entorno", () => {
    expect(regioes.filter((r) => r.grupo !== "Entorno (Goiás)").length).toBeGreaterThanOrEqual(35);
    expect(regioes.filter((r) => r.grupo === "Entorno (Goiás)").length).toBeGreaterThanOrEqual(10);
  });

  it("não repete slugs", () => {
    expect(new Set(categorias.map((c) => c.slug)).size).toBe(categorias.length);
    expect(new Set(regioes.map((r) => r.slug)).size).toBe(regioes.length);
  });

  it("todo slug do site existe nas migrações do banco", () => {
    const sql = readdirSync("supabase/migrations").map((f) => readFileSync(`supabase/migrations/${f}`, "utf8")).join("\n");
    for (const s of [...categorias, ...regioes].map((x) => x.slug)) expect(sql, s).toContain(`('${s}'`);
  });
});

describe("regioesNoTexto", () => {
  it("não confunde cidades com nomes parecidos", () => {
    expect(regioesNoTexto("Moro no Novo Gama")).toEqual(["novo-gama"]);
    expect(regioesNoTexto("Atendo Gama e Santa Maria")).toEqual(["gama", "santa-maria"]);
    expect(regioesNoTexto("Planaltina de Goiás")).toEqual(["planaltina-go"]);
    expect(regioesNoTexto("Sobradinho II e Riacho Fundo 2")).toEqual(["riacho-fundo-ii", "sobradinho-ii"]);
  });
  it("entende sem acento e apelidos", () => {
    expect(regioesNoTexto("ceilandia, aguas lindas e sudoeste")).toEqual(["sudoeste-octogonal", "ceilandia", "aguas-lindas"]);
  });

  it("usa a preposição que se fala no DF", () => {
    expect([naRegiao("gama"), naRegiao("asa-sul"), naRegiao("taguatinga")]).toEqual(["no Gama", "na Asa Sul", "em Taguatinga"]);
  });
});
