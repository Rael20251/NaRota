import type { FiltroPerfis, Perfil } from "./dados";

/** Quantos anúncios em destaque cabem no topo de cada profissão em cada região. */
export const MAX_DESTAQUES = 3;

/** Uma vaga ocupada: quem está em destaque naquela região e até quando. */
export type Ocupacao = { regiao: string; perfil_id: string; ate: string };
export type VagasDestaque = {
  /** Regiões do anúncio com vaga no topo. */
  livres: string[];
  /** Regiões lotadas e quando abre a próxima vaga. */
  cheias: { regiao: string; abreEm: string }[];
};

export function calcularVagas(regioes: string[], ocupacao: Ocupacao[]): VagasDestaque {
  const r: VagasDestaque = { livres: [], cheias: [] };
  for (const regiao of regioes) {
    const fins = ocupacao.filter((o) => o.regiao === regiao).map((o) => o.ate).sort((a, b) => Date.parse(a) - Date.parse(b));
    if (fins.length < MAX_DESTAQUES) r.livres.push(regiao);
    // Com 3 ocupadas, abre quando a primeira acaba; com 5 (destaques antigos), só na terceira.
    else r.cheias.push({ regiao, abreEm: fins[fins.length - MAX_DESTAQUES] });
  }
  return r;
}

/** Sorteio estável do dia: o mesmo anúncio recebe o mesmo número o dia todo e outro amanhã. */
function sorteio(texto: string) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Põe os destaques no topo e marca cada anúncio com `noTopo`.
 * - Profissão e região escolhidas: sobem os que compraram aquela região (no máximo 3, pelo limite da venda;
 *   os destaques dados antes do limite continuam valendo).
 * - Busca aberta: cabem 3 no topo, em rodízio diário entre todos os destaques.
 * `comparar` ordena dentro de cada grupo.
 */
export function ordenarComDestaque(lista: Perfil[], f: FiltroPerfis, comparar: (a: Perfil, b: Perfil) => number, hoje: string): Perfil[] {
  const vale = (p: Perfil) =>
    p.destaqueRegioes ? (f.regiao ? p.destaqueRegioes.includes(f.regiao) : p.destaqueRegioes.length > 0) : !!p.destaqueAte && p.destaqueAte >= hoje;
  let topo = lista.filter(vale);
  if (!f.categoria || !f.regiao) {
    topo = topo
      .map((p) => ({ p, n: sorteio(`${hoje}:${p.id}`) }))
      .sort((a, b) => a.n - b.n)
      .slice(0, MAX_DESTAQUES)
      .map((x) => x.p);
  }
  const ids = new Set(topo.map((p) => p.id));
  return lista
    .map((p) => ({ ...p, noTopo: ids.has(p.id) }))
    .sort((a, b) => Number(b.noTopo) - Number(a.noTopo) || comparar(a, b));
}
