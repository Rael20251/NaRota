import { buscarPerfis } from "@/lib/dados";
import { describe, expect, it } from "vitest";
import { anuncioFalaDe, entenderBusca, entenderProfissao } from "@/lib/busca";
import { categorias, regioes } from "@/lib/catalogo";

describe("busca entende a cidade", () => {
  it.each([
    ["Eletricista Águas Claras", "aguas-claras", ["eletricista"]],
    ["eletrecista em aguas claras", "aguas-claras", ["eletricista"]],
    ["diarista no guará 2", "guara", ["diarista"]],
    ["encanador taguatinga norte", "taguatinga", ["encanador"]],
    ["pintor tagutinga", "taguatinga", ["pintor"]],
    ["preciso de diarista na 308 sul", "asa-sul", ["diarista"]],
    ["babá SQN 205", "asa-norte", ["baba"]],
    ["montador ceilandia", "ceilandia", ["montador"]],
    ["frete novo gama", "novo-gama", ["fretes"]],
    ["pedreiro planaltina de goias", "planaltina-go", ["pedreiro"]],
    ["pedreiro planaltina", "planaltina", ["pedreiro"]],
  ])("%s", (texto, regiao, cats) => {
    const b = entenderBusca(texto);
    expect(b.regiao).toBe(regiao);
    expect(b.categorias).toEqual(cats);
  });

  it("só a cidade: não sobra texto para filtrar", () => {
    expect(entenderBusca("em Águas Claras")).toMatchObject({ regiao: "aguas-claras", resto: "", termos: [] });
  });

  it("o que sobra mantém a escrita da pessoa", () => {
    expect(entenderBusca("instalação de chuveiro em Samambaia").resto).toBe("instalação de chuveiro");
  });

  it("todo nome de cidade do catálogo é entendido", () => {
    for (const r of regioes) expect(entenderBusca(`pintor em ${r.nome.replace(" (DF)", "")}`).regiao, r.nome).toBe(r.slug);
  });

  it("profissão não vira cidade", () => {
    for (const t of ["cortar grama", "reforma", "madeira", "carro", "faxina", "passar roupa", "piscineiro", "jardineiro"]) expect(entenderBusca(t).regiao, t).toBeUndefined();
  });
});

describe("busca entende a profissão", () => {
  it.each([
    ["eletrecista", "eletricista"], ["eletrisista", "eletricista"], ["incanador", "encanador"], ["dirista", "diarista"], ["dairista", "diarista"], ["fachina", "diarista"],
    ["pedrero", "pedreiro"], ["marcinero", "marceneiro"], ["manicuri", "beleza"], ["cabelereiro", "beleza"], ["jardinero", "jardinagem"], ["cuidadora de idoso", "cuidados"],
    ["fechadura", "reparos"], ["tranças", "beleza"], ["desentupidor", "encanador"], ["marido de aluguel", "reparos"], ["portão", "serralheiro"],
  ])("%s é %s", (texto, slug) => expect(entenderProfissao(texto).categorias).toContain(slug));

  it("avisa quando corrigiu a escrita", () => {
    expect(entenderProfissao("eletrecista").corrigido).toBe(true);
    expect(entenderProfissao("eletricista").corrigido).toBe(false);
  });

  it("não acha palavra curta dentro de outra", () => {
    expect(entenderProfissao("meia").categorias).not.toContain("contador");
    expect(entenderProfissao("motorista").categorias).not.toContain("mecanico");
    expect(entenderProfissao("carpete").categorias).not.toContain("pets");
    expect(entenderProfissao("xyzkw").categorias).toEqual([]);
  });

  it("o nome de cada profissão acha ela mesma", () => {
    for (const c of categorias.filter((x) => x.slug !== "outros")) expect(entenderProfissao(c.nome.split(" (")[0]).categorias, c.nome).toContain(c.slug);
  });
});

it("procura também nos serviços, sem acento e no plural", () => {
  const p = { titulo: "Marido de aluguel", descricao: "Levo ferramentas", nome: "Antônio", servicos: ["Elétrica simples", "Prateleiras e cortinas"] };
  expect(anuncioFalaDe(p, ["eletrica"])).toBe(true);
  expect(anuncioFalaDe(p, ["cortina"])).toBe(true);
  expect(anuncioFalaDe(p, ["cortinas", "prateleira"])).toBe(true);
  expect(anuncioFalaDe(p, ["piscina"])).toBe(false);
  expect(anuncioFalaDe(p, [])).toBe(false);
});

describe("busca nos anúncios", () => {
  const quem = (q: string) => buscarPerfis({ q }).map((p) => p.categoria);
  it("erro de digitação acha a profissão", () => {
    expect(new Set(quem("diaristta"))).toEqual(new Set(["diarista"]));
  });
  it("cidade no texto filtra a região", () => {
    const achados = buscarPerfis({ q: "diarista na asa sul" });
    expect(achados.length).toBeGreaterThan(0);
    expect(achados.every((p) => p.regioes.includes("asa-sul"))).toBe(true);
  });
  it("nada a ver não traz ninguém", () => {
    expect(quem("astronauta")).toEqual([]);
  });
});
