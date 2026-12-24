import { limparEtiqueta } from "./origem";

/**
 * Lojas parceiras: publicidade de lojas da região, sempre marcada como "Apoio · publicidade".
 * Aqui ficam a oferta, os ramos e as regras sem banco (servem também no navegador).
 */

// A oferta num lugar só: mudar aqui muda a página /lojas, o painel da loja e o /admin.
export const OFERTA_LOJA = {
  diasGratis: 30,
  precoLancamentoCentavos: 9900,
  precoCentavos: 14900,
  lojasNoLancamento: 10,
  mesesPrecoGarantido: 12,
  maxRegioes: 3,
} as const;

export type Ramo = { slug: string; nome: string; exemplo: string; profissoes: string[] };

/** Ramos aceitos e as profissões em que a loja aparece. */
export const ramos: Ramo[] = [
  { slug: "material-construcao", nome: "Material de construção", exemplo: "Tudo para obra e reforma", profissoes: ["pedreiro", "reparos", "encanador", "eletricista", "pintor", "serralheiro"] },
  { slug: "tintas", nome: "Tintas", exemplo: "Tintas e acessórios de pintura", profissoes: ["pintor", "reparos", "pedreiro"] },
  { slug: "eletrica-hidraulica", nome: "Elétrica e hidráulica", exemplo: "Fios, disjuntores, tubos e conexões", profissoes: ["eletricista", "encanador", "ar-condicionado", "reparos"] },
  { slug: "ferragens", nome: "Ferragens e ferramentas", exemplo: "Ferramentas, parafusos e fechaduras", profissoes: ["montador", "marceneiro", "serralheiro", "reparos"] },
  { slug: "madeiras", nome: "Madeiras e MDF", exemplo: "Chapas, cortes e acessórios", profissoes: ["marceneiro", "montador"] },
  { slug: "limpeza", nome: "Produtos de limpeza", exemplo: "Limpeza para casa e empresa", profissoes: ["diarista"] },
  { slug: "jardim-piscina", nome: "Jardim e piscina", exemplo: "Plantas, adubo e produtos de piscina", profissoes: ["jardinagem"] },
  { slug: "pet", nome: "Pet shop", exemplo: "Ração, banho e tosa", profissoes: ["pets"] },
  { slug: "autopecas", nome: "Autopeças", exemplo: "Peças e acessórios para carro e moto", profissoes: ["mecanico", "motorista"] },
  { slug: "festas", nome: "Artigos para festa", exemplo: "Descartáveis, balões e aluguel", profissoes: ["eventos"] },
  { slug: "cosmeticos", nome: "Cosméticos", exemplo: "Produtos para salão e beleza", profissoes: ["beleza"] },
  { slug: "armarinho", nome: "Tecidos e armarinho", exemplo: "Tecidos, linhas e aviamentos", profissoes: ["costura"] },
];

export const ramoValido = (slug: string) => ramos.some((r) => r.slug === slug);
export const nomeRamo = (slug: string) => ramos.find((r) => r.slug === slug)?.nome ?? slug;
export const ramosDaProfissao = (categoria: string) => ramos.filter((r) => r.profissoes.includes(categoria)).map((r) => r.slug);

export type StatusLoja = "interesse" | "ativa" | "pausada" | "encerrada";

/** O que o público vê de uma loja. */
export type LojaPublica = {
  id: string;
  slug: string;
  nome: string;
  ramo: string;
  regioes: string[];
  endereco: string | null;
  descricao: string | null;
  oferta: string | null;
  logo: string | null;
};

export const MAX_LOJAS_POR_PAGINA = 2;

/**
 * Lojas que cabem numa página: só do ramo da profissão e da região buscadas.
 * Sem profissão nem região não mostra nenhuma: publicidade fora de contexto atrapalha quem busca.
 * Quando há mais lojas do que lugares, elas se revezam a cada dia.
 */
export function escolherLojas(lojas: LojaPublica[], f: { categoria?: string; regiao?: string }, dia: number): LojaPublica[] {
  if (!f.categoria && !f.regiao) return [];
  const doRamo = f.categoria ? new Set(ramosDaProfissao(f.categoria)) : null;
  const servem = lojas
    .filter((l) => (!doRamo || doRamo.has(l.ramo)) && (!f.regiao || l.regioes.includes(f.regiao)))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (servem.length <= MAX_LOJAS_POR_PAGINA) return servem;
  return Array.from({ length: MAX_LOJAS_POR_PAGINA }, (_, i) => servem[(dia * MAX_LOJAS_POR_PAGINA + i) % servem.length]);
}

/** "Casa das Tintas & Cia" vira "casa-das-tintas-cia". Cabe na etiqueta de origem "loja-<slug>" (até 40 letras). */
export const slugDaLoja = (nome: string) => limparEtiqueta(nome)?.slice(0, 30).replace(/-$/, "") ?? null;
export const etiquetaDaLoja = (slug: string) => `loja-${slug}`;

export const reaisLoja = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: centavos % 100 ? 2 : 0, maximumFractionDigits: 2 });

export function urlLogoLoja(caminho: string | null) {
  if (!caminho) return null;
  if (caminho.startsWith("/")) return caminho;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/lojas/${caminho}`;
}

const ROBO = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|monitor|curl|wget|python|node-fetch/i;
/** Robôs e prévias de link não entram nos números que a loja vê. */
export const pareceRobo = (userAgent: string | null) => !userAgent || ROBO.test(userAgent);

/** Loja de mentira para mostrar a página, o painel e o cartaz a quem ainda vai entrar: /lojas/exemplo e /parceiro/exemplo. */
export const lojaExemplo: LojaPublica = {
  id: "exemplo",
  slug: "exemplo",
  nome: "Sua loja aqui",
  ramo: "material-construcao",
  regioes: ["aguas-claras"],
  endereco: "Endereço da sua loja",
  descricao: "Uma frase sobre o que você vende.",
  oferta: "10% de desconto para profissional do NaRota",
  logo: null,
};
export const ehExemplo = (l: { id: string }) => l.id === lojaExemplo.id;
/** Números inventados do painel de exemplo (a tela avisa). */
export const numerosExemplo = { vistas30: 412, aberturas30: 58, chamadas30: 17, vistas: 980, aberturas: 131, chamadas: 39, cartaz30: 24, cartaz: 61, anuncios: 3 };

/** Dias que faltam para a data, contando o de hoje. Negativo ou zero: já passou. */
export const diasAte = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
