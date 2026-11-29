import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  // Garante o modo de demonstração, sem banco.
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

describe("normalizarTelefone", async () => {
  const { normalizarTelefone } = await import("@/lib/repo");
  it.each([
    ["(61) 9 9999-0000", "5561999990000"],
    ["61 3333-4444", "556133334444"],
    ["+55 61 99999-0000", "5561999990000"],
    ["061999990000", "5561999990000"],
  ])("%s vira %s", (entrada, saida) => expect(normalizarTelefone(entrada)).toBe(saida));
  it("recusa números curtos ou estrangeiros", () => {
    expect(normalizarTelefone("9999-0000")).toBeNull();
    expect(normalizarTelefone("+1 415 555 0100")).toBeNull();
  });
});

describe("conversões do banco", async () => {
  const { linhaParaPerfil, linhaParaOportunidade } = await import("@/lib/repo");
  it("perfil: centavos viram reais e a média é preservada", () => {
    const p = linhaParaPerfil({
      id: "x", nome: "Ana", whatsapp: "5561999990000", categoria: "diarista", titulo: "Diarista", descricao: "d",
      servicos: ["Faxina"], regioes: ["asa-sul"], dias: ["seg"], preco_min_centavos: 15000, preco_max_centavos: null,
      unidade_preco: "por diária", nivel_verificacao: 7, destaque_ate: "2027-01-10T00:00:00Z", contratado_por_vizinhos: 2,
      nota_media: 4.5, num_avaliacoes: 2,
    });
    expect(p.precoMin).toBe(150);
    expect(p.precoMax).toBeUndefined();
    expect(p.verificacao).toBe(3);
    expect(p.destaqueAte).toBe("2027-01-10");
    expect(p.avaliacoes).toHaveLength(2);
    expect(p.avaliacoes.every((a) => a.nota === 4.5)).toBe(true);
  });
  it("oportunidade: sem requisitos vira undefined", () => {
    const o = linhaParaOportunidade({
      id: "o", contratante_nome: "Buffet", whatsapp: "556199", categoria: "eventos", regiao: "asa-sul", titulo: "Garçom",
      descricao: "d", quando: "Sábado", remuneracao_centavos: 12000, unidade: "por evento", requisitos: null, destaque: false,
      criado_em: "2026-12-01T10:00:00Z",
    });
    expect(o.remuneracao).toBe(120);
    expect(o.requisitos).toBeUndefined();
    expect(o.publicadaEm).toBe("2026-12-01");
  });
});

describe("modo de demonstração", async () => {
  const repo = await import("@/lib/repo");
  it("busca filtra por categoria e bairro", async () => {
    const todos = await repo.listarPerfis({});
    const diaristas = await repo.listarPerfis({ categoria: "diarista" });
    expect(todos.length).toBeGreaterThan(diaristas.length);
    expect(diaristas.every((p) => p.categoria === "diarista")).toBe(true);
    const asaSul = await repo.listarPerfis({ regiao: "asa-sul" });
    expect(asaSul.every((p) => p.regioes.includes("asa-sul"))).toBe(true);
  });
  it("cria pedido só para perfil que existe", async () => {
    expect(await repo.criarPedido({ perfilId: "nao-existe" })).toBeNull();
    const p = await repo.criarPedido({ perfilId: "p1" });
    expect(p?.id).toBeTruthy();
    const pedido = await repo.obterPedido(p!.id);
    expect(pedido?.papel).toBe("contratante");
    expect(await repo.responderFechou(pedido!, "fechou")).toBe(true);
  });
  it("não salva nada sem banco", async () => {
    expect(repo.modoDemonstracao()).toBe(true);
    expect(await repo.filaModeracao()).toBeNull();
    expect(await repo.metricasMotorista("RAEL")).toBeNull();
  });
});
