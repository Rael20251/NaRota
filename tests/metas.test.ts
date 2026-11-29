import { describe, expect, it } from "vitest";
import { calcularMetas, dadosDemonstracao, PERFIS_POR_CELULA, RECORTE } from "@/lib/metas";
import { categorias, regioes } from "@/lib/catalogo";

const vazio = { perfis: [], acessosQr: 0, contatos: 0, contratacoes: 0, pagos: 0 };
const varios = (n: number, categoria: string, rs: string[]) => Array.from({ length: n }, () => ({ categoria, regioes: rs }));

describe("metas do piloto", () => {
  it("o recorte usa slugs que existem no catálogo", () => {
    for (const c of RECORTE.categorias) expect(categorias.some((x) => x.slug === c)).toBe(true);
    for (const r of RECORTE.regioes) expect(regioes.some((x) => x.slug === r)).toBe(true);
  });

  it("sem perfis, faltam 5 em cada combinação e não pode colar QR", () => {
    const m = calcularMetas(vazio);
    expect(m.celulas).toHaveLength(4);
    expect(m.faltamPerfis).toBe(4 * PERFIS_POR_CELULA);
    expect(m.prontoParaQr).toBe(false);
  });

  it("um perfil que atende duas regiões conta nas duas", () => {
    const m = calcularMetas({ ...vazio, perfis: varios(5, "diarista", ["aguas-claras", "asa-sul"]) });
    expect(m.celulas.filter((c) => c.categoria === "diarista").every((c) => c.falta === 0)).toBe(true);
    expect(m.faltamPerfis).toBe(2 * PERFIS_POR_CELULA);
  });

  it("libera o QR quando todas as combinações chegam a 5", () => {
    const perfis = [...varios(5, "diarista", ["aguas-claras", "asa-sul"]), ...varios(7, "reparos", ["aguas-claras", "asa-sul"])];
    const m = calcularMetas({ ...vazio, perfis });
    expect(m.prontoParaQr).toBe(true);
    expect(m.faltamPerfis).toBe(0);
  });

  it("perfis de fora do recorte contam no total, mas não nas combinações", () => {
    const m = calcularMetas({ ...vazio, perfis: varios(3, "eletricista", ["aguas-claras"]) });
    expect(m.indicadores.find((i) => i.chave === "perfis")?.valor).toBe(3);
    expect(m.faltamPerfis).toBe(4 * PERFIS_POR_CELULA);
  });

  it("os números de demonstração mostram progresso parcial", () => {
    const m = calcularMetas(dadosDemonstracao);
    expect(m.prontoParaQr).toBe(false);
    expect(m.faltamPerfis).toBeGreaterThan(0);
  });
});
