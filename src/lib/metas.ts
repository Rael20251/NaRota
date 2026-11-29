import { nomeCategoria, nomeRegiao } from "./catalogo";

/**
 * Metas do piloto (ROADMAP.md, "Metas do piloto").
 * O QR só vai para os carros quando cada combinação de categoria e região do
 * recorte tiver pelo menos `PERFIS_POR_CELULA` perfis publicados.
 */
export const RECORTE = {
  categorias: ["diarista", "reparos"],
  regioes: ["aguas-claras", "asa-sul"],
} as const;

export const PERFIS_POR_CELULA = 5;

export const METAS = {
  perfis: 30,
  acessosQr: 100,
  contatos: 10,
  contratacoes: 3,
  pagos: 2,
} as const;

/** O que o banco devolve: um item por perfil publicado, mais as contagens. */
export type DadosMetas = {
  perfis: { categoria: string; regioes: string[] }[];
  acessosQr: number;
  contatos: number;
  contratacoes: number;
  pagos: number;
};

export type Celula = { categoria: string; regiao: string; nomeCategoria: string; nomeRegiao: string; perfis: number; falta: number };
export type Indicador = { chave: keyof typeof METAS; nome: string; valor: number; meta: number; ajuda: string };

export type Metas = {
  celulas: Celula[];
  /** Todas as combinações do recorte chegaram ao mínimo: pode colar os QR. */
  prontoParaQr: boolean;
  faltamPerfis: number;
  indicadores: Indicador[];
};

export function calcularMetas(d: DadosMetas): Metas {
  const celulas: Celula[] = [];
  for (const categoria of RECORTE.categorias)
    for (const regiao of RECORTE.regioes) {
      const perfis = d.perfis.filter((p) => p.categoria === categoria && p.regioes.includes(regiao)).length;
      celulas.push({
        categoria,
        regiao,
        nomeCategoria: nomeCategoria(categoria),
        nomeRegiao: nomeRegiao(regiao),
        perfis,
        falta: Math.max(0, PERFIS_POR_CELULA - perfis),
      });
    }
  const faltamPerfis = celulas.reduce((s, c) => s + c.falta, 0);
  return {
    celulas,
    prontoParaQr: faltamPerfis === 0,
    faltamPerfis,
    indicadores: [
      { chave: "perfis", nome: "Perfis publicados", valor: d.perfis.length, meta: METAS.perfis, ajuda: "Todas as categorias e regiões" },
      { chave: "acessosQr", nome: "Acessos pelo QR", valor: d.acessosQr, meta: METAS.acessosQr, ajuda: "Soma de todos os motoristas" },
      { chave: "contatos", nome: "Contatos pelo WhatsApp", valor: d.contatos, meta: METAS.contatos, ajuda: "Cliques em Chamar no WhatsApp" },
      { chave: "contratacoes", nome: "Contratações confirmadas", valor: d.contratacoes, meta: METAS.contratacoes, ajuda: "As duas partes responderam que fechou" },
      { chave: "pagos", nome: "Destaques pagos", valor: d.pagos, meta: METAS.pagos, ajuda: "Perfis e vagas, Pix aprovado" },
    ],
  };
}

/** Números de exemplo para o modo de demonstração. */
export const dadosDemonstracao: DadosMetas = {
  perfis: [
    ...Array.from({ length: 6 }, () => ({ categoria: "diarista", regioes: ["aguas-claras"] })),
    ...Array.from({ length: 3 }, () => ({ categoria: "diarista", regioes: ["asa-sul", "asa-norte"] })),
    ...Array.from({ length: 5 }, () => ({ categoria: "reparos", regioes: ["aguas-claras", "taguatinga"] })),
    ...Array.from({ length: 2 }, () => ({ categoria: "reparos", regioes: ["asa-sul"] })),
    ...Array.from({ length: 4 }, () => ({ categoria: "eletricista", regioes: ["guara"] })),
  ],
  acessosQr: 37,
  contatos: 6,
  contratacoes: 1,
  pagos: 0,
};
