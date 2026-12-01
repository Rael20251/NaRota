import { describe, expect, it } from "vitest";
import { lerPeriodo, limitesIso, montarRelatorio, relatorioCsv, segundaDaSemana } from "@/lib/relatorio";
import { relatorioDemonstracao } from "@/lib/relatorioBanco";

describe("período do relatório", () => {
  it("padrão é a última semana fechada, de segunda a domingo", () => {
    // 2026-12-02 é quarta-feira.
    expect(segundaDaSemana("2026-12-02")).toBe("2026-11-30");
    const p = lerPeriodo("2026-12-02", {});
    expect(p).toMatchObject({ de: "2026-11-23", ate: "2026-11-29", chave: "semana" });
  });
  it("piloto começa em 30/11 e datas livres não passam de hoje", () => {
    expect(lerPeriodo("2027-01-10", { periodo: "piloto" })).toMatchObject({ de: "2026-11-30", ate: "2027-01-10" });
    expect(lerPeriodo("2026-12-05", { de: "2026-12-01", ate: "2026-12-31" })).toMatchObject({ de: "2026-12-01", ate: "2026-12-05", chave: "livre" });
    // Datas inválidas ou invertidas voltam para o padrão.
    expect(lerPeriodo("2026-12-05", { de: "2026-12-09", ate: "2026-12-01" }).chave).toBe("semana");
    expect(lerPeriodo("2026-12-05", { de: "x", ate: "2026-12-01" }).chave).toBe("semana");
  });
  it("limites em horário de Brasília", () => {
    expect(limitesIso({ de: "2026-12-01", ate: "2026-12-07" })).toEqual({ desde: "2026-12-01T03:00:00Z", antes: "2026-12-08T03:00:00Z" });
  });
});

describe("montarRelatorio", () => {
  const r = montarRelatorio(relatorioDemonstracao());
  it("soma por motorista e esconde motorista pendente sem números", () => {
    expect(r.motoristas.map((m) => m.codigo)).toEqual(["RAEL", "JOAO"]);
    expect(r.motoristas[0]).toMatchObject({ acessos: 42, contas: 6, contatos: 7, pagamentos: 1, receitaCentavos: 490 });
  });
  it("comparecimento só conta quem respondeu", () => {
    expect(r.comparecimento).toMatchObject({ servicos: 6, confirmaramVespera: 4, avisaramQueNao: 1, respondidos: 5, compareceram: 4, taxa: 80 });
  });
  it("totais e conversão do QR", () => {
    expect(r.totais).toMatchObject({ acessosQr: 59, contasNovas: 13, contasPeloQr: 8, contatos: 14, contatosPeloQr: 9, fecharamOsDois: 4, notaMedia: 4.7 });
    expect(r.conversaoQr).toBe(15.3);
    expect(r.topProfissoes[0].n).toBe(61);
  });
  it("sem dados não divide por zero", () => {
    const vazio = montarRelatorio({ ...relatorioDemonstracao(), acessos: [], servicos: [], avaliacoes: [] });
    expect(vazio.conversaoQr).toBeNull();
    expect(vazio.comparecimento.taxa).toBeNull();
    expect(vazio.totais.notaMedia).toBeNull();
  });
});

describe("planilha", () => {
  it("separa com ; e não deixa nome virar fórmula", () => {
    const d = relatorioDemonstracao();
    d.motoristas[0].nome = "=HYPERLINK(\"x\")";
    const csv = relatorioCsv(montarRelatorio(d), lerPeriodo("2026-12-02", {}));
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("Acessos pelo QR;59");
    expect(csv).toContain(`"'=HYPERLINK(""x"")";RAEL`);
    expect(csv).toContain("4,90");
  });
});
