import { describe, expect, it } from "vitest";
import { entenderProfissao } from "@/lib/busca";
import { filtrarOportunidades, type Oportunidade } from "@/lib/dados";
import { descreverQuando, hojeEmBrasilia, jaPassou, noPeriodo, proximaData, somarDias } from "@/lib/quando";

const base = { dataInicio: null, dataFim: null, horaInicio: null, horaFim: null, dataFlexivel: false, horarioACombinar: false };

describe("data e horário da vaga", () => {
  it("monta o texto a partir dos campos", () => {
    expect(descreverQuando({ ...base, dataInicio: "2026-12-05", horaInicio: "18:00", horaFim: "23:30" })).toBe("Sáb, 05/12 · 18h às 23h30");
    expect(descreverQuando({ ...base, dataInicio: "2026-12-07", dataFim: "2026-12-18", horaInicio: "07:00" })).toBe(
      "Seg, 07/12 a Sex, 18/12 · a partir das 7h",
    );
    expect(descreverQuando({ ...base, dataFlexivel: true, horarioACombinar: true, detalhe: "3 noites por semana" })).toBe(
      "Data flexível · Horário a combinar · 3 noites por semana",
    );
  });
  it("acha a próxima data de um dia da semana", () => {
    expect(proximaData("sab", "2026-11-29")).toBe("2026-12-05"); // 29/11/2026 é domingo
    expect(proximaData("dom", "2026-11-29")).toBe("2026-11-29");
    expect(proximaData("xyz", "2026-11-29")).toBeNull();
  });
  it("usa o fuso de Brasília", () => {
    expect(hojeEmBrasilia(new Date("2026-11-29T02:00:00Z"))).toBe("2026-11-28");
  });
  it("períodos e vagas vencidas", () => {
    const hoje = "2026-11-29";
    expect(noPeriodo({ dataInicio: hoje }, "hoje", hoje)).toBe(true);
    expect(noPeriodo({ dataInicio: somarDias(hoje, 6) }, "semana", hoje)).toBe(true);
    expect(noPeriodo({ dataInicio: somarDias(hoje, 7) }, "semana", hoje)).toBe(false);
    expect(noPeriodo({ dataInicio: "2026-11-20", dataFim: "2026-12-10" }, "hoje", hoje)).toBe(true);
    expect(noPeriodo({ dataFlexivel: true }, "flexivel", hoje)).toBe(true);
    expect(jaPassou({ dataInicio: "2026-11-28" }, hoje)).toBe(true);
    expect(jaPassou({}, hoje)).toBe(false); // vaga antiga, só com texto
  });
});

describe("filtros de oportunidades", () => {
  const o = (id: string, extra: Partial<Oportunidade>): Oportunidade => ({
    id, contratante: "X", categoria: "eventos", regiao: "asa-sul", titulo: id, descricao: "", quando: "", unidade: "por diária",
    whatsapp: "", publicadaEm: "2026-11-01", ...extra,
  });
  const hoje = hojeEmBrasilia();
  const lista = [
    o("antiga", { publicadaEm: "2026-11-20" }),
    o("longe", { dataInicio: somarDias(hoje, 20), remuneracao: 300, tipo: "fixa" }),
    o("perto", { dataInicio: somarDias(hoje, 1), remuneracao: 100 }),
    o("vencida", { dataInicio: somarDias(hoje, -2) }),
    o("patrocinada", { destaque: true, dataInicio: somarDias(hoje, 25) }),
  ];
  it("tira vencidas e mantém patrocinada no topo", () => {
    const r = filtrarOportunidades(lista, { ordem: "data" }).map((x) => x.id);
    expect(r).toEqual(["patrocinada", "perto", "longe", "antiga"]);
  });
  it("ordena por pagamento e filtra por tipo e período", () => {
    expect(filtrarOportunidades(lista, { ordem: "remuneracao" }).map((x) => x.id).slice(1, 3)).toEqual(["longe", "perto"]);
    expect(filtrarOportunidades(lista, { tipo: "fixa" }).map((x) => x.id)).toEqual(["longe"]);
    expect(filtrarOportunidades(lista, { periodo: "semana" }).map((x) => x.id)).toEqual(["perto"]);
  });
});

describe("busca por profissão", () => {
  it("liga palavras à profissão", () => {
    expect(entenderProfissao("chuveiro").categorias).toContain("eletricista");
    expect(entenderProfissao("Faxina").categorias).toContain("diarista");
    expect(entenderProfissao("eletric").categorias).toContain("eletricista");
    expect(entenderProfissao("ab").categorias).toEqual([]);
  });
});
