import { describe, expect, it } from "vitest";
import { assuntoDoPedido, gerarCodigo, resumoCodigo } from "@/lib/whatsapp";

describe("WhatsApp", () => {
  it("gera código de 6 dígitos e guarda só o resumo", () => {
    for (let i = 0; i < 50; i++) expect(gerarCodigo()).toMatch(/^\d{6}$/);
    const a = resumoCodigo("5561999990000", "123456", "x");
    expect(a).toHaveLength(64);
    expect(a).not.toContain("123456");
    expect(resumoCodigo("5561999990000", "123457", "x")).not.toBe(a);
    expect(resumoCodigo("5561999990001", "123456", "x")).not.toBe(a);
  });

  it("descreve o contato sem dados de quem clicou", () => {
    const perfil = { perfis: { titulo: "Diarista", categorias: { slug: "diarista" }, usuarios: { nome_publico: "Maria Souza", telefone: "556199", ativo: true } }, oportunidades: null };
    expect(assuntoDoPedido(perfil, "dono")).toBe("um cliente te chamou pelo seu anúncio de diarista e limpeza");
    expect(assuntoDoPedido(perfil, "clicou")).toBe("você chamou Maria (diarista e limpeza)");
    const vaga = { perfis: null, oportunidades: { titulo: "Garçom para festa", usuarios: { telefone: "556199", ativo: true } } };
    expect(assuntoDoPedido(vaga, "dono")).toBe('alguém te chamou pela vaga "Garçom para festa"');
    expect(assuntoDoPedido(vaga, "clicou").length).toBeLessThanOrEqual(60);
  });
});
