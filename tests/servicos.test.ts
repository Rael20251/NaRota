import { describe, expect, it } from "vitest";
import { categorias } from "@/lib/catalogo";
import { descricaoPadrao, filtrarProfissoes, servicosSugeridos, tituloPadrao } from "@/lib/servicos";

describe("formulário fácil", () => {
  it("toda profissão tem lista de sugestões (pode ser vazia em Outros)", () => {
    for (const c of categorias) expect(servicosSugeridos[c.slug], c.slug).toBeDefined();
    for (const lista of Object.values(servicosSugeridos)) for (const s of lista) expect(s.length).toBeLessThanOrEqual(40);
  });

  it("monta o título com a profissão e até 2 serviços", () => {
    expect(tituloPadrao("diarista", [])).toBe("Diarista");
    expect(tituloPadrao("diarista", ["Faxina completa", "Passar roupa", "Organização"])).toBe("Diarista · faxina completa e passar roupa");
    expect(tituloPadrao("reparos", [])).toBe("Reparos gerais");
    expect(tituloPadrao("outros", ["x".repeat(100)]).length).toBeLessThanOrEqual(80);
  });

  it("monta um texto 'Sobre' válido só com o que a pessoa marcou", () => {
    const d = descricaoPadrao({ tipo: "servicos", categoria: "diarista", servicos: ["Faxina completa", "Passar roupa"], regioes: ["ceilandia", "taguatinga"] });
    expect(d).toBe("Trabalho com faxina completa e passar roupa. Atendo em Ceilândia e Taguatinga. Me chame no WhatsApp para combinar.");
    const t = descricaoPadrao({ tipo: "trabalho", categoria: "eventos", servicos: [], regioes: [] });
    expect(t).toBe("Estou disponível para trabalhar com eventos. Me chame no WhatsApp para combinar.");
    expect(t.length).toBeGreaterThanOrEqual(10);
  });

  it("acha a profissão pelo que a pessoa escreve, sem acento", () => {
    const slugs = (t: string) => filtrarProfissoes(t).map((c) => c.slug);
    expect(slugs("")).toHaveLength(categorias.length);
    expect(slugs("eletricista")[0]).toBe("eletricista");
    expect(slugs("ELETRICISTA")[0]).toBe("eletricista");
    expect(slugs("faxineira")).toContain("diarista");
    expect(slugs("manicure")).toContain("beleza");
    expect(slugs("mecanico")).toContain("mecanico");
    expect(slugs("eletrecista")[0]).toBe("eletricista");
    expect(slugs("encanadô")).toContain("encanador");
    expect(slugs("xyzqw")).toEqual(["outros"]);
  });
});
