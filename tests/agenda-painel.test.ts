import { describe, expect, it } from "vitest";
import { montarPainel } from "@/lib/painel";
import { linhaDoCompromisso, textoLembreteAgenda } from "@/lib/agendaTexto";
import { textoTurnos } from "@/lib/dados";
import { categorias } from "@/lib/catalogo";

const base = {
  motoristas: [] as { status: string; criado_em: string }[],
  lista: [],
  acessosTotal: 0,
  acessos30d: 0,
  cadastrosVindos: 0,
  pagos: [] as { valor_centavos: number; fim: string | null; criado_em: string }[],
  planosPro: 0,
  buscas: [] as { dia: string; categoria: string; regiao: string; total: number }[],
  visitas30d: 0,
  contatos30d: 0,
  orcamentos30d: 0,
};

describe("painel do admin", () => {
  it("vazio dá tudo zero, com 8 semanas e 14 dias", () => {
    const p = montarPainel("2026-11-29", base);
    expect(p.motoristas.total).toBe(0);
    expect(p.motoristas.porSemana).toHaveLength(8);
    expect(p.procura.porDia).toHaveLength(14);
    expect(p.procura.porDia.at(-1)?.dia).toBe("2026-11-29");
    expect(p.pagantes.receitaTotalCentavos).toBe(0);
  });

  it("soma motoristas, buscas e pagamentos nos períodos certos", () => {
    const p = montarPainel(
      "2026-11-29",
      {
        ...base,
        motoristas: [
          { status: "ativo", criado_em: "2026-11-28T10:00:00Z" },
          { status: "pendente", criado_em: "2026-11-27T10:00:00Z" },
          { status: "ativo", criado_em: "2026-08-01T10:00:00Z" },
        ],
        pagos: [
          { valor_centavos: 490, fim: "2026-12-05T00:00:00Z", criado_em: "2026-11-28T10:00:00Z" },
          { valor_centavos: 1490, fim: "2026-09-01T00:00:00Z", criado_em: "2026-08-01T10:00:00Z" },
        ],
        buscas: [
          { dia: "2026-11-29", categoria: "diarista", regiao: "asa-sul", total: 3 },
          { dia: "2026-11-25", categoria: "diarista", regiao: "", total: 2 },
          { dia: "2026-11-10", categoria: "eletricista", regiao: "asa-sul", total: 1 },
          { dia: "2026-10-01", categoria: "pintor", regiao: "gama", total: 50 },
        ],
      },
      new Date("2026-11-29T15:00:00Z"),
    );
    expect(p.motoristas).toMatchObject({ total: 3, ativos: 2, pendentes: 1, novos30d: 2 });
    expect(p.motoristas.porSemana.at(-1)?.n).toBe(2);
    expect(p.pagantes).toMatchObject({ pagamentos: 2, destaquesAtivos: 1, receitaTotalCentavos: 1980, receita30dCentavos: 490 });
    expect(p.procura).toMatchObject({ buscasHoje: 3, buscas7d: 5, buscas30d: 6 });
    expect(p.procura.topProfissoes[0]).toEqual({ slug: "diarista", n: 5 });
    // "" (busca sem cidade) não entra no ranking; buscas antigas também não.
    expect(p.procura.topCidades).toEqual([{ slug: "asa-sul", n: 4 }]);
  });
});

describe("agenda e turnos", () => {
  it("monta a linha e o lembrete", () => {
    const a = { turno: "manha" as const, hora: "08:30", cliente: "Dona Maria", local: "Asa Sul" };
    expect(linhaDoCompromisso(a)).toBe("Manhã, 08:30 · Dona Maria · Asa Sul");
    expect(textoLembreteAgenda([a])).toBe("Amanhã você tem: Manhã, 08:30 · Dona Maria · Asa Sul.");
    const b = { turno: "noite" as const, hora: null, cliente: null, local: null };
    expect(textoLembreteAgenda([a, b])).toContain("2 compromissos");
  });

  it("escreve os turnos em português", () => {
    expect(textoTurnos(undefined)).toBe("");
    expect(textoTurnos(["tarde"])).toBe("Tarde");
    expect(textoTurnos(["noite", "manha", "tarde"])).toBe("Manhã, tarde e noite");
  });

  it("tem as novas profissões, com outros no fim", () => {
    for (const s of ["advogado", "contador", "despachante", "fotografo", "personal"]) expect(categorias.some((c) => c.slug === s)).toBe(true);
    expect(categorias.at(-1)?.slug).toBe("outros");
  });
});
