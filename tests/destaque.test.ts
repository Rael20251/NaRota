import { describe, expect, it } from "vitest";
import { emDestaque, type Perfil } from "@/lib/dados";
import { calcularVagas, MAX_DESTAQUES, ordenarComDestaque } from "@/lib/destaque";

const perfil = (id: string, destaqueRegioes: string[] = []) => ({ id, destaqueRegioes, avaliacoes: [] }) as unknown as Perfil;
const porId = (a: Perfil, b: Perfil) => a.id.localeCompare(b.id);
const ocupada = (regiao: string, perfil_id: string, dia: string) => ({ regiao, perfil_id, ate: `2027-01-${dia}T12:00:00Z` });

describe("vagas do destaque", () => {
  it("com 2 ocupadas ainda cabe; com 3, mostra quando a primeira acaba", () => {
    const v = calcularVagas(
      ["asa-sul", "aguas-claras", "guara"],
      [ocupada("asa-sul", "a", "20"), ocupada("asa-sul", "b", "10"), ocupada("aguas-claras", "a", "20"), ocupada("aguas-claras", "b", "10"), ocupada("aguas-claras", "c", "15")],
    );
    expect(v.livres).toEqual(["asa-sul", "guara"]);
    expect(v.cheias).toEqual([{ regiao: "aguas-claras", abreEm: "2027-01-10T12:00:00Z" }]);
  });

  it("com mais de 3 (destaques antigos), só abre quando sobrarem 2", () => {
    const v = calcularVagas(["asa-sul"], ["05", "08", "12", "20", "25"].map((d) => ocupada("asa-sul", d, d)));
    expect(v.cheias[0].abreEm).toBe("2027-01-12T12:00:00Z");
  });
});

describe("ordem da busca", () => {
  it("sobe só quem comprou a região buscada, e só ele leva a etiqueta", () => {
    const r = ordenarComDestaque([perfil("a"), perfil("b", ["guara"]), perfil("c", ["asa-sul"])], { categoria: "diarista", regiao: "asa-sul" }, porId, "2027-01-01");
    expect(r.map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(r.filter(emDestaque).map((p) => p.id)).toEqual(["c"]);
  });

  it("na busca aberta sobem 3, em rodízio, e ninguém some da lista", () => {
    const lista = Array.from({ length: 8 }, (_, i) => perfil(`p${i}`, ["asa-sul"]));
    const vistos = new Set<string>();
    for (let d = 1; d <= 28; d++) {
      const dia = `2027-01-${String(d).padStart(2, "0")}`;
      const r = ordenarComDestaque(lista, {}, porId, dia);
      expect(r).toHaveLength(8);
      const topo = r.filter((p) => p.noTopo).map((p) => p.id);
      expect(topo).toHaveLength(MAX_DESTAQUES);
      expect(r.slice(0, MAX_DESTAQUES).map((p) => p.id)).toEqual(topo);
      topo.forEach((id) => vistos.add(id));
    }
    expect(vistos.size).toBe(8);
  });
});
