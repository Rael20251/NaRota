/**
 * Catálogo de profissões e regiões. É a fonte única: o site, a IA do cadastro
 * e o banco (supabase/migrations) usam esta mesma lista de slugs.
 * Para incluir um item: acrescente aqui e numa nova migração com o mesmo slug.
 */

export type Categoria = { slug: string; nome: string; palavras: string[] };
export type Regiao = { slug: string; nome: string; grupo: GrupoRegiao; apelidos?: string[] };
export type GrupoRegiao = "Plano Piloto e arredores" | "Demais regiões do DF" | "Entorno (Goiás)";

export const gruposRegiao: GrupoRegiao[] = ["Plano Piloto e arredores", "Demais regiões do DF", "Entorno (Goiás)"];

// `palavras` ajudam a reconhecer a profissão no texto (sem acento, minúsculas).
export const categorias: Categoria[] = [
  { slug: "diarista", nome: "Diarista e limpeza", palavras: ["diarista", "faxina", "limpeza", "passar roupa", "passo roupa", "organiza", "faxineira"] },
  { slug: "reparos", nome: "Reparos gerais (marido de aluguel)", palavras: ["marido de aluguel", "reparo", "conserto", "pequenos servicos", "manutencao"] },
  { slug: "eletricista", nome: "Eletricista", palavras: ["eletric", "chuveiro", "tomada", "disjuntor", "fiacao", "quadro de luz"] },
  { slug: "encanador", nome: "Encanador", palavras: ["encanad", "torneira", "vazamento", "hidraul", "desentup", "caixa d"] },
  { slug: "pedreiro", nome: "Pedreiro e obras", palavras: ["pedreiro", "obra", "reforma", "alvenaria", "azulejo", "piso", "reboco", "servente"] },
  { slug: "pintor", nome: "Pintor", palavras: ["pintor", "pintura", "textura", "grafiato"] },
  { slug: "montador", nome: "Montador de móveis", palavras: ["montador", "montagem", "monto moveis", "desmontagem"] },
  { slug: "marceneiro", nome: "Marceneiro e carpinteiro", palavras: ["marcen", "carpint", "moveis planejados", "madeira"] },
  { slug: "serralheiro", nome: "Serralheiro e vidraceiro", palavras: ["serralh", "solda", "portao", "grade", "vidrac", "vidro", "box"] },
  { slug: "ar-condicionado", nome: "Ar-condicionado e refrigeração", palavras: ["ar condicionado", "ar-condicionado", "split", "refrigera", "geladeira"] },
  { slug: "jardinagem", nome: "Jardinagem e piscina", palavras: ["jardin", "jardim", "grama", "poda", "piscin", "paisag"] },
  { slug: "eventos", nome: "Eventos e gastronomia", palavras: ["garcom", "barman", "cozinh", "buffet", "evento", "churrasqueiro", "festa", "copeira", "salgad", "bolo", "confeit"] },
  { slug: "cuidados", nome: "Cuidador de idosos", palavras: ["cuidador", "cuidadora", "idoso", "acompanhante", "tecnico de enfermagem"] },
  { slug: "baba", nome: "Babá", palavras: ["baba", "crianca", "bebe", "infantil"] },
  { slug: "beleza", nome: "Beleza e estética", palavras: ["manicure", "pedicure", "cabelo", "cabeleire", "maquia", "sobrancelha", "depila", "trancas", "barbeiro", "estetica", "unha"] },
  { slug: "costura", nome: "Costura e ajustes", palavras: ["costur", "ajuste de roupa", "barra", "bainha"] },
  { slug: "fretes", nome: "Fretes e mudanças", palavras: ["frete", "mudanca", "carreto", "caminhao", "transporte de"] },
  { slug: "motorista", nome: "Motorista e entregas", palavras: ["motorista", "entrega", "motoboy", "entregador", "motofrete"] },
  { slug: "mecanico", nome: "Mecânico e auto", palavras: ["mecanic", "carro", "moto", "lava jato", "lavagem de carro", "funilaria", "borracha"] },
  { slug: "tecnico", nome: "Técnico de eletrônicos e informática", palavras: ["computador", "notebook", "celular", "informatica", "eletronico", "tv", "maquina de lavar", "eletrodomestic"] },
  { slug: "aulas", nome: "Aulas e reforço escolar", palavras: ["aula", "reforco", "professor", "professora", "ingles", "matematica", "musica"] },
  { slug: "pets", nome: "Pets", palavras: ["cachorro", "pet", "passeador", "banho e tosa", "gato", "adestra"] },
  // 08/12/2026: segurança privada só por empresa autorizada pela PF (Lei 14.967/2024); aqui só portaria e zeladoria.
  { slug: "seguranca", nome: "Portaria e zeladoria", palavras: ["porteiro", "portaria", "zelador", "zeladoria", "controle de acesso"] },
  // Serviços profissionais (29/11/2026). Advogado saiu em 08/12/2026: a OAB não permite anúncio em plataforma que indica advogados.
  { slug: "contador", nome: "Contador e MEI", palavras: ["contad", "contabil", "mei", "imposto de renda", "declaracao", "nota fiscal"] },
  { slug: "despachante", nome: "Despachante e documentos", palavras: ["despachant", "cnh", "detran", "licenciamento", "transferencia de veiculo", "documentacao"] },
  { slug: "fotografo", nome: "Fotografia e vídeo", palavras: ["fotograf", "filmag", "ensaio", "video", "drone"] },
  { slug: "personal", nome: "Personal trainer e saúde", palavras: ["personal", "treino", "academia", "nutricion", "fisioterap", "massag", "pilates"] },
  { slug: "outros", nome: "Outros serviços", palavras: [] },
];

// Regiões administrativas do DF (35) e cidades do Entorno em Goiás.
// O Plano Piloto aparece dividido nos bairros que as pessoas usam no dia a dia.
export const regioes: Regiao[] = [
  { slug: "asa-sul", nome: "Asa Sul", grupo: "Plano Piloto e arredores" },
  { slug: "asa-norte", nome: "Asa Norte", grupo: "Plano Piloto e arredores" },
  { slug: "noroeste", nome: "Noroeste", grupo: "Plano Piloto e arredores" },
  { slug: "sudoeste-octogonal", nome: "Sudoeste e Octogonal", grupo: "Plano Piloto e arredores", apelidos: ["sudoeste", "octogonal"] },
  { slug: "cruzeiro", nome: "Cruzeiro", grupo: "Plano Piloto e arredores" },
  { slug: "lago-sul", nome: "Lago Sul", grupo: "Plano Piloto e arredores" },
  { slug: "lago-norte", nome: "Lago Norte", grupo: "Plano Piloto e arredores" },
  { slug: "varjao", nome: "Varjão", grupo: "Plano Piloto e arredores" },
  { slug: "park-way", nome: "Park Way", grupo: "Plano Piloto e arredores" },
  { slug: "jardim-botanico", nome: "Jardim Botânico", grupo: "Plano Piloto e arredores" },
  { slug: "guara", nome: "Guará", grupo: "Plano Piloto e arredores" },
  { slug: "nucleo-bandeirante", nome: "Núcleo Bandeirante", grupo: "Plano Piloto e arredores", apelidos: ["bandeirante"] },
  { slug: "candangolandia", nome: "Candangolândia", grupo: "Plano Piloto e arredores" },
  { slug: "sia", nome: "SIA", grupo: "Plano Piloto e arredores" },
  { slug: "estrutural", nome: "SCIA e Estrutural", grupo: "Plano Piloto e arredores", apelidos: ["estrutural", "scia"] },

  { slug: "aguas-claras", nome: "Águas Claras", grupo: "Demais regiões do DF" },
  { slug: "arniqueira", nome: "Arniqueira", grupo: "Demais regiões do DF", apelidos: ["arniqueiras"] },
  { slug: "vicente-pires", nome: "Vicente Pires", grupo: "Demais regiões do DF" },
  { slug: "taguatinga", nome: "Taguatinga", grupo: "Demais regiões do DF" },
  { slug: "ceilandia", nome: "Ceilândia", grupo: "Demais regiões do DF" },
  { slug: "sol-nascente", nome: "Sol Nascente e Pôr do Sol", grupo: "Demais regiões do DF", apelidos: ["sol nascente", "por do sol"] },
  { slug: "samambaia", nome: "Samambaia", grupo: "Demais regiões do DF" },
  { slug: "recanto-das-emas", nome: "Recanto das Emas", grupo: "Demais regiões do DF", apelidos: ["recanto"] },
  { slug: "riacho-fundo", nome: "Riacho Fundo", grupo: "Demais regiões do DF" },
  { slug: "riacho-fundo-ii", nome: "Riacho Fundo II", grupo: "Demais regiões do DF", apelidos: ["riacho fundo 2"] },
  { slug: "gama", nome: "Gama", grupo: "Demais regiões do DF" },
  { slug: "santa-maria", nome: "Santa Maria", grupo: "Demais regiões do DF" },
  { slug: "agua-quente", nome: "Água Quente", grupo: "Demais regiões do DF" },
  { slug: "brazlandia", nome: "Brazlândia", grupo: "Demais regiões do DF" },
  { slug: "sobradinho", nome: "Sobradinho", grupo: "Demais regiões do DF" },
  { slug: "sobradinho-ii", nome: "Sobradinho II", grupo: "Demais regiões do DF", apelidos: ["sobradinho 2"] },
  { slug: "fercal", nome: "Fercal", grupo: "Demais regiões do DF" },
  { slug: "planaltina", nome: "Planaltina (DF)", grupo: "Demais regiões do DF", apelidos: ["planaltina"] },
  { slug: "arapoanga", nome: "Arapoanga", grupo: "Demais regiões do DF" },
  { slug: "paranoa", nome: "Paranoá", grupo: "Demais regiões do DF" },
  { slug: "itapoa", nome: "Itapoã", grupo: "Demais regiões do DF" },
  { slug: "sao-sebastiao", nome: "São Sebastião", grupo: "Demais regiões do DF" },

  { slug: "aguas-lindas", nome: "Águas Lindas de Goiás", grupo: "Entorno (Goiás)", apelidos: ["aguas lindas"] },
  { slug: "valparaiso", nome: "Valparaíso de Goiás", grupo: "Entorno (Goiás)", apelidos: ["valparaiso"] },
  { slug: "novo-gama", nome: "Novo Gama", grupo: "Entorno (Goiás)" },
  { slug: "cidade-ocidental", nome: "Cidade Ocidental", grupo: "Entorno (Goiás)" },
  { slug: "luziania", nome: "Luziânia e Jardim Ingá", grupo: "Entorno (Goiás)", apelidos: ["luziania", "jardim inga"] },
  { slug: "santo-antonio-do-descoberto", nome: "Santo Antônio do Descoberto", grupo: "Entorno (Goiás)", apelidos: ["santo antonio"] },
  { slug: "planaltina-go", nome: "Planaltina de Goiás", grupo: "Entorno (Goiás)", apelidos: ["planaltina de goias", "brasilinha"] },
  { slug: "formosa", nome: "Formosa", grupo: "Entorno (Goiás)" },
  { slug: "cristalina", nome: "Cristalina", grupo: "Entorno (Goiás)" },
  { slug: "padre-bernardo", nome: "Padre Bernardo", grupo: "Entorno (Goiás)" },
  { slug: "alexania", nome: "Alexânia", grupo: "Entorno (Goiás)" },
  { slug: "cocalzinho", nome: "Cocalzinho de Goiás", grupo: "Entorno (Goiás)", apelidos: ["cocalzinho"] },
];

export const regioesPorGrupo = gruposRegiao.map((g) => ({ grupo: g, regioes: regioes.filter((r) => r.grupo === g) }));

/** Cidades do piloto: aparecem primeiro nas listas, para quem chega pelo QR achar rápido. */
export const REGIOES_PILOTO = ["aguas-claras", "asa-sul"];
export const MAIS_PROCURADAS = "Mais procuradas";
/** Os grupos de sempre, com "Mais procuradas" (as cidades do piloto) no topo. */
export const regioesComPiloto = [
  { grupo: MAIS_PROCURADAS, regioes: REGIOES_PILOTO.map((slug) => regioes.find((r) => r.slug === slug)!).filter(Boolean) },
  ...regioesPorGrupo,
];

export const nomeCategoria = (slug: string) => categorias.find((c) => c.slug === slug)?.nome ?? slug;
/** Como se fala no DF: "na Asa Sul", "no Gama", "em Taguatinga". O que não está aqui usa "em". */
const COM_NO = ["noroeste", "sudoeste-octogonal", "cruzeiro", "lago-sul", "lago-norte", "varjao", "park-way", "jardim-botanico", "guara", "nucleo-bandeirante", "sia", "estrutural", "sol-nascente", "recanto-das-emas", "riacho-fundo", "riacho-fundo-ii", "gama", "arapoanga", "paranoa", "itapoa", "novo-gama"];
const COM_NA = ["asa-sul", "asa-norte", "candangolandia", "ceilandia", "fercal", "cidade-ocidental"];
export const naRegiao = (slug: string) => `${COM_NO.includes(slug) ? "no" : COM_NA.includes(slug) ? "na" : "em"} ${nomeRegiao(slug)}`;
export const nomeRegiao = (slug: string) => regioes.find((r) => r.slug === slug)?.nome ?? slug;

/** Texto sem acento e em minúsculas, para comparar o que a pessoa escreveu. */
export function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Regiões citadas num texto. Procura os nomes mais longos primeiro e apaga o
 * trecho achado, para "Novo Gama" não virar também "Gama", nem "Planaltina de
 * Goiás" virar "Planaltina (DF)".
 */
export function regioesNoTexto(texto: string): string[] {
  let t = ` ${semAcento(texto).replace(/[^a-z0-9]+/g, " ")} `;
  const termos = regioes
    .flatMap((r) => [semAcento(r.nome).replace(/\(df\)/, "").replace(/[^a-z0-9]+/g, " ").trim(), ...(r.apelidos ?? [])].map((x) => ({ slug: r.slug, x })))
    .filter((x) => x.x.length > 2)
    .sort((a, b) => b.x.length - a.x.length);
  const achadas: string[] = [];
  for (const { slug, x } of termos) {
    const alvo = ` ${x} `;
    if (t.includes(alvo)) {
      if (!achadas.includes(slug)) achadas.push(slug);
      t = t.split(alvo).join(" ");
    }
  }
  return regioes.map((r) => r.slug).filter((s) => achadas.includes(s));
}
