import { describe, expect, it } from "vitest";
import { categorias } from "../src/lib/catalogo";
import { servicosSugeridos } from "../src/lib/servicos";
import { conferirTexto, conselhosExigidos, dicaDaProfissao, exigeAntecedentes, regras, servicosForaDoAssistente } from "../src/lib/regras";

describe("regras por profissão", () => {
  it("advogado saiu e portaria não fala mais em segurança", () => {
    expect(categorias.some((c) => c.slug === "advogado")).toBe(false);
    expect(servicosSugeridos.advogado).toBeUndefined();
    expect(categorias.find((c) => c.slug === "seguranca")?.nome).toBe("Portaria e zeladoria");
    expect(servicosSugeridos.seguranca.join(" ").toLowerCase()).not.toMatch(/vigia|segurança/);
  });

  it("toda profissão tem dica de segurança", () => {
    for (const c of categorias) expect(regras[c.slug]?.dica, c.slug).toBeTruthy();
    expect(dicaDaProfissao("nao-existe")).toMatch(/adiantado/);
  });

  it("registro no conselho", () => {
    expect(conselhosExigidos({ categoria: "contador", servicos: ["Abrir MEI"] })).toEqual(["CRC"]);
    expect(conselhosExigidos({ categoria: "contador", servicos: ["Abrir MEI"], assistenteMei: true })).toBeNull();
    expect(conselhosExigidos({ categoria: "personal", servicos: ["Massagem"] })).toBeNull();
    expect(conselhosExigidos({ categoria: "personal", servicos: ["Personal trainer"] })).toEqual(["CREF", "CRN", "CREFITO"]);
    expect(conselhosExigidos({ categoria: "personal", servicos: ["Nutricionista"] })).toEqual(["CRN"]);
    expect(conselhosExigidos({ categoria: "personal", servicos: [] })).toEqual(["CREF", "CRN", "CREFITO"]);
    expect(conselhosExigidos({ categoria: "cuidados", servicos: ["Cuidado de idosos"] })).toBeNull();
    expect(conselhosExigidos({ categoria: "cuidados", servicos: [], texto: "Sou técnica de enfermagem" })).toEqual(["COREN"]);
    expect(conselhosExigidos({ categoria: "diarista", servicos: ["Faxina completa"] })).toBeNull();
    expect(servicosForaDoAssistente(["Abrir MEI", "Imposto de Renda"])).toEqual(["Imposto de Renda"]);
  });

  it("antecedentes só para cuidador e babá", () => {
    expect(categorias.filter((c) => exigeAntecedentes(c.slug)).map((c) => c.slug).sort()).toEqual(["baba", "cuidados"]);
  });

  it("palavras proibidas e de atenção", () => {
    expect(conferirTexto("Aplico BOTOX e faço sobrancelha").proibidas).toEqual(["botox"]);
    expect(conferirTexto("Segurança de eventos, vigilante").proibidas).toEqual(["segurança privada"]);
    expect(conferirTexto("Tiro CNH sem prova").proibidas).toEqual(["CNH sem exame"]);
    expect(conferirTexto("Consultoria", ["Sou advogada trabalhista"]).proibidas).toEqual(["serviços de advocacia"]);
    expect(conferirTexto("Laje de concreto armado e reboco").proibidas).toEqual([]);
    expect(conferirTexto("Trabalho com segurança e capricho").proibidas).toEqual([]);
    expect(conferirTexto("Faxina com produtos de limpeza", ["Ajuda com banho e remédios"]).proibidas).toEqual([]);
    expect(conferirTexto("Aplico injeção e faço curativo").atencao).toEqual(["procedimento de enfermagem"]);
    expect(conferirTexto("Faço laudo e ART").atencao).toEqual(["laudo ou ART"]);
    expect(conferirTexto("Arte em parede").atencao).toEqual([]);
  });

  it("os serviços sugeridos não caem nas palavras proibidas", () => {
    for (const [slug, lista] of Object.entries(servicosSugeridos)) expect(conferirTexto(lista).proibidas, slug).toEqual([]);
  });
});
