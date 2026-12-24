import { describe, expect, it } from "vitest";
import { faltaMigracao, precisaRevisao, type ParteRevisada } from "@/lib/edicao";

const noAr: ParteRevisada = {
  tipo: "servicos", categoria: "diarista", titulo: "Faxina completa", descricao: "Faço faxina e passo roupa.",
  servicos: ["Faxina", "Passar roupa"], regioes: ["asa-sul", "aguas-claras"], unidadePreco: "por diária",
};

describe("editar anúncio que está no ar", () => {
  it("mesmo texto, em outra ordem, não precisa de revisão", () => {
    expect(precisaRevisao(noAr, { ...noAr, titulo: " Faxina completa ", servicos: [...noAr.servicos].reverse(), regioes: [...noAr.regioes].reverse() })).toBe(false);
  });

  it("unidade de preço da lista muda na hora; texto livre espera a equipe", () => {
    expect(precisaRevisao(noAr, { ...noAr, unidadePreco: "por hora" })).toBe(false);
    expect(precisaRevisao(noAr, { ...noAr, unidadePreco: "ligue 61 99999" })).toBe(true);
  });

  it.each([
    ["título", { titulo: "Outra coisa" }],
    ["descrição", { descricao: "Texto novo" }],
    ["serviços", { servicos: ["Faxina"] }],
    ["cidades", { regioes: ["asa-sul"] }],
    ["profissão", { categoria: "baba" }],
    ["tipo", { tipo: "trabalho" }],
  ])("mudar %s espera a equipe", (_n, muda) => {
    expect(precisaRevisao(noAr, { ...noAr, ...muda })).toBe(true);
  });

  it("só tabela ou função que não existe conta como migração pendente", () => {
    expect(faltaMigracao({ code: "PGRST205" })).toBe(true);
    expect(faltaMigracao({ code: "42P01" })).toBe(true);
    expect(faltaMigracao({ code: "23505" })).toBe(false);
    expect(faltaMigracao(null)).toBe(false);
  });
});
