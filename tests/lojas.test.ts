import { describe, expect, it } from "vitest";
import { categorias } from "@/lib/catalogo";
import { cabeNoLetreiro } from "@/lib/letreiro";
import { lojaPorSlug, lojaPorToken, numerosDaLoja } from "@/lib/lojasBanco";
import { ehExemplo, escolherLojas, etiquetaDaLoja, lojaExemplo, pareceRobo, ramos, reaisLoja, slugDaLoja, type LojaPublica } from "@/lib/lojas";
import { ETIQUETA_VALIDA } from "@/lib/origem";
import { desfecho } from "@/lib/mercadoPago";

const loja = (id: string, ramo: string, regioes: string[]): LojaPublica => ({ ...lojaExemplo, id, slug: id, ramo, regioes });

describe("lojas parceiras", () => {
  it("todo ramo aponta só para profissões do catálogo", () => {
    for (const r of ramos) {
      expect(r.profissoes.length).toBeGreaterThan(0);
      for (const p of r.profissoes) expect(categorias.some((c) => c.slug === p), `${r.slug}: ${p}`).toBe(true);
    }
  });

  it("mostra só loja do ramo da profissão e da região buscadas", () => {
    const todas = [loja("a", "tintas", ["guara"]), loja("b", "pet", ["guara"]), loja("c", "tintas", ["asa-sul"])];
    const ids = (f: { categoria?: string; regiao?: string }) => escolherLojas(todas, f, 0).map((l) => l.id);
    expect(ids({ categoria: "pintor", regiao: "guara" })).toEqual(["a"]);
    expect(ids({ categoria: "pintor" })).toEqual(["a", "c"]);
    expect(ids({ regiao: "guara" })).toEqual(["a", "b"]);
    expect(ids({ categoria: "contador", regiao: "guara" })).toEqual([]);
    expect(ids({})).toEqual([]);
  });

  it("reveza quando há mais lojas do que lugares, e todas aparecem", () => {
    const todas = ["a", "b", "c"].map((i) => loja(i, "tintas", ["guara"]));
    const vistas = new Set<string>();
    for (let dia = 0; dia < 3; dia++) {
      const hoje = escolherLojas(todas, { categoria: "pintor" }, dia).map((l) => l.id);
      expect(new Set(hoje).size).toBe(2);
      hoje.forEach((i) => vistas.add(i));
    }
    expect(vistas.size).toBe(3);
  });

  it("cria um endereço que cabe na etiqueta do QR", () => {
    expect(slugDaLoja("Casa das Tintas & Cia")).toBe("casa-das-tintas-cia");
    const longo = slugDaLoja("Materiais de Construção São João do Entorno Sul Limitada")!;
    expect(ETIQUETA_VALIDA.test(etiquetaDaLoja(`${longo}-20`))).toBe(true);
    expect(slugDaLoja("★★")).toBeNull();
  });

  it("não conta robô nem prévia de link", () => {
    expect(pareceRobo("Mozilla/5.0 (Linux; Android 16; SM-S942B) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36")).toBe(false);
    for (const ua of [null, "Googlebot/2.1", "WhatsApp/2.24", "facebookexternalhit/1.1"]) expect(pareceRobo(ua)).toBe(true);
  });

  it("mostra o preço sem centavos quando é redondo", () => {
    expect(reaisLoja(9900).replace(/\s/g, " ")).toBe("R$ 99");
    expect(reaisLoja(9990).replace(/\s/g, " ")).toBe("R$ 99,90");
  });

  it("entende o status do Mercado Pago", () => {
    expect(["approved", "expired", "charged_back", "pending"].map(desfecho)).toEqual(["pago", "cancelado", "reembolsado", null]);
  });

  it("só põe no letreiro nome curto e com letras que ele tem", () => {
    expect(cabeNoLetreiro("Casa do Pão & Cia")).toBe(false);
    expect(cabeNoLetreiro("Casa das Tintas")).toBe(true);
    expect(cabeNoLetreiro("Zé & Filhos 24")).toBe(true);
    expect(cabeNoLetreiro("Loja (nova)")).toBe(false);
    expect(cabeNoLetreiro(" ")).toBe(false);
  });

  it("a página e o painel de exemplo abrem sem banco e não são de nenhuma loja", async () => {
    const l = await lojaPorToken("exemplo");
    expect(l && ehExemplo(l)).toBe(true);
    expect((await lojaPorSlug("exemplo"))?.telefone).toBe("");
    expect((await numerosDaLoja(l!.id)).chamadas30).toBeGreaterThan(0);
  });
});
