import { describe, expect, it } from "vitest";
import { categorias } from "@/lib/catalogo";
import { dicaDaProfissao, nomeCurtoProfissao, perguntasDoServico, profissoesComPagina } from "@/lib/paginaServico";
import { servicosSugeridos } from "@/lib/servicos";

describe("páginas de serviço", () => {
  it("toda profissão tem página, menos Outros", () => {
    expect(profissoesComPagina).toHaveLength(categorias.length - 1);
    expect(profissoesComPagina.some((c) => c.slug === "outros")).toBe(false);
  });
  it("nenhuma página sai sem serviços, dica ou perguntas", () => {
    for (const { slug } of profissoesComPagina) {
      expect(servicosSugeridos[slug]?.length, slug).toBeGreaterThan(0);
      expect(dicaDaProfissao(slug).length, slug).toBeGreaterThan(10);
      for (const { p, r } of perguntasDoServico(slug)) expect(p && r, slug).toBeTruthy();
    }
  });
  it("encurta o nome para o título", () => {
    expect(nomeCurtoProfissao("reparos")).toBe("Reparos gerais");
    expect(nomeCurtoProfissao("diarista")).toBe("Diarista");
  });
});
