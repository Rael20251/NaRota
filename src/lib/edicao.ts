/**
 * Editar um anúncio que já está no ar: o que muda na hora e o que espera a equipe.
 * Preço, dias e turnos são escolhas de lista ou números, então mudam na hora.
 * Texto, serviços, profissão e cidades esperam a aprovação, e a versão aprovada continua na busca.
 */
export const UNIDADES_PRECO = ["por diária", "por hora", "por visita", "por serviço", "por evento", "por plantão"];

export type ParteRevisada = {
  tipo: string;
  categoria: string;
  titulo: string;
  descricao: string;
  servicos: string[];
  regioes: string[];
  unidadePreco: string;
};

const iguais = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join("\n") === [...b].sort().join("\n");

/** A mudança precisa passar pela equipe? */
export function precisaRevisao(noAr: ParteRevisada, novo: ParteRevisada) {
  return (
    noAr.tipo !== novo.tipo ||
    noAr.categoria !== novo.categoria ||
    noAr.titulo.trim() !== novo.titulo.trim() ||
    noAr.descricao.trim() !== novo.descricao.trim() ||
    !iguais(noAr.servicos, novo.servicos) ||
    !iguais(noAr.regioes, novo.regioes) ||
    // A unidade da lista muda na hora; um texto livre (só dá para mandar por fora do formulário) espera a equipe.
    (noAr.unidadePreco !== novo.unidadePreco && !UNIDADES_PRECO.includes(novo.unidadePreco))
  );
}

/** Tabela ou função nova que ainda não existe no banco (migração não aplicada). */
export const faltaMigracao = (e: { code?: string } | null | undefined) => !!e && ["42P01", "PGRST205", "PGRST202", "42883"].includes(e.code ?? "");
