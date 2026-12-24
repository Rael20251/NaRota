/**
 * Dados de DEMONSTRAÇÃO. Perfis, vagas e avaliações abaixo são fictícios e
 * servem para mostrar as telas antes de o Supabase estar ligado.
 * As funções têm a mesma forma que as consultas reais vão ter.
 */

import { ordenarComDestaque } from "./destaque";
import { categorias, categoriasDoTexto, nomeCategoria, nomeRegiao, regioes } from "./catalogo";
import { jaPassou, noPeriodo, type Periodo, type TipoOportunidade } from "./quando";

export { categorias, nomeCategoria, nomeRegiao, regioes };
export type { Categoria, Regiao } from "./catalogo";
export type Dia = "seg" | "ter" | "qua" | "qui" | "sex" | "sab" | "dom";
export type Turno = "manha" | "tarde" | "noite";

export type Avaliacao = {
  autor: string;
  nota: number;
  data: string;
  comentario: string;
  criterios: string[];
  id?: string;
  resposta?: string;
};

export type Perfil = {
  id: string;
  nome: string;
  categoria: string;
  titulo: string;
  descricao: string;
  servicos: string[];
  regioes: string[];
  dias: Dia[];
  /** Turnos em que atende (manhã, tarde, noite). Vazio = não informou. */
  turnos?: Turno[];
  /** Um dos 10 primeiros da profissão na cidade ("Fundadores da região"). */
  fundador?: boolean;
  precoMin?: number;
  precoMax?: number;
  unidadePreco: string;
  verificacao: 0 | 1 | 2 | 3;
  comparecimento?: { foi: number; total: number };
  contratadoPorVizinhos: number;
  /** Endereços das fotos dos trabalhos já aprovadas. */
  fotos?: string[];
  /** Em pausa: aparece, mas avisa que não está pegando serviço agora. */
  pausado?: boolean;
  /** Quantos clientes marcaram "Respondeu rápido" na avaliação. */
  respondeRapido?: number;
  whatsapp: string;
  destaqueAte?: string;
  /** Regiões em que o destaque vale agora. Sem isso (demonstração), vale em todas até `destaqueAte`. */
  destaqueRegioes?: string[];
  /** Nesta lista, está entre os destaques do topo (preenchido pela busca). */
  noTopo?: boolean;
  avaliacoes: Avaliacao[];
};

export type Oportunidade = {
  id: string;
  contratante: string;
  categoria: string;
  regiao: string;
  titulo: string;
  descricao: string;
  quando: string;
  remuneracao?: number;
  unidade: string;
  requisitos?: string;
  whatsapp: string;
  destaque?: boolean;
  publicadaEm: string;
  tipo?: TipoOportunidade;
  dataInicio?: string;
  dataFim?: string;
  dataFlexivel?: boolean;
};

export const dias: { slug: Dia; nome: string; curto: string }[] = [
  { slug: "seg", nome: "Segunda", curto: "Seg" },
  { slug: "ter", nome: "Terça", curto: "Ter" },
  { slug: "qua", nome: "Quarta", curto: "Qua" },
  { slug: "qui", nome: "Quinta", curto: "Qui" },
  { slug: "sex", nome: "Sexta", curto: "Sex" },
  { slug: "sab", nome: "Sábado", curto: "Sáb" },
  { slug: "dom", nome: "Domingo", curto: "Dom" },
];

export const turnos: { slug: Turno; nome: string }[] = [
  { slug: "manha", nome: "Manhã" },
  { slug: "tarde", nome: "Tarde" },
  { slug: "noite", nome: "Noite" },
];

/** "Manhã e tarde", "Manhã, tarde e noite". */
export function textoTurnos(t: Turno[] | undefined) {
  const nomes = turnos.filter((x) => t?.includes(x.slug)).map((x) => x.nome.toLowerCase());
  if (!nomes.length) return "";
  const frase = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
  return frase[0].toUpperCase() + frase.slice(1);
}

const DEMO_ZAP = "5561900000000"; // número fictício

export const perfis: Perfil[] = [
  {
    id: "p1",
    nome: "Maria S.",
    categoria: "diarista",
    titulo: "Diarista · limpeza completa e organização",
    descricao:
      "Faço faxina completa, limpeza pós-obra leve e organização de armários. Trabalho com diarista há 9 anos, levo meus panos e luvas.",
    servicos: ["Faxina completa", "Organização", "Passar roupa"],
    regioes: ["aguas-claras", "taguatinga"],
    dias: ["seg", "qua", "sex"],
    turnos: ["manha", "tarde"],
    precoMin: 160,
    precoMax: 200,
    unidadePreco: "por diária",
    verificacao: 2,
    comparecimento: { foi: 23, total: 24 },
    contratadoPorVizinhos: 5,
    whatsapp: DEMO_ZAP,
    destaqueAte: "2026-12-31",
    fundador: true,
    avaliacoes: [
      {
        autor: "Ana, Águas Claras",
        nota: 5,
        data: "2026-11-20",
        comentario: "Pontual e muito caprichosa. Já chamei de novo.",
        criterios: ["Pontualidade", "Qualidade", "Organização"],
      },
      {
        autor: "Carlos, Taguatinga",
        nota: 5,
        data: "2026-11-02",
        comentario: "Combinou tudo certinho pelo WhatsApp.",
        criterios: ["Comunicação", "Profissionalismo"],
      },
    ],
  },
  {
    id: "p2",
    nome: "Joana R.",
    categoria: "diarista",
    titulo: "Diarista · casas e apartamentos",
    descricao: "Limpeza de apartamentos pequenos e médios. Disponível também aos sábados pela manhã.",
    servicos: ["Faxina completa", "Limpeza de vidros"],
    regioes: ["asa-sul", "asa-norte"],
    dias: ["ter", "qui", "sab"],
    precoMin: 150,
    precoMax: 180,
    unidadePreco: "por diária",
    verificacao: 1,
    comparecimento: { foi: 11, total: 12 },
    contratadoPorVizinhos: 2,
    whatsapp: DEMO_ZAP,
    avaliacoes: [
      {
        autor: "Paula, Asa Sul",
        nota: 4,
        data: "2026-11-15",
        comentario: "Bom serviço, chegou 20 minutos atrasada mas avisou.",
        criterios: ["Qualidade", "Comunicação"],
      },
    ],
  },
  {
    id: "p3",
    nome: "Seu Antônio",
    categoria: "reparos",
    titulo: "Marido de aluguel · elétrica e hidráulica simples",
    descricao:
      "Troca de chuveiro, tomadas, torneiras, instalação de prateleiras e cortinas. Levo ferramentas. Orçamento pelo WhatsApp com foto.",
    servicos: ["Elétrica simples", "Hidráulica simples", "Montagem", "Prateleiras e cortinas"],
    regioes: ["aguas-claras", "taguatinga", "asa-sul"],
    dias: ["seg", "ter", "qua", "qui", "sex", "sab"],
    turnos: ["manha", "tarde", "noite"],
    precoMin: 80,
    precoMax: 150,
    unidadePreco: "por visita",
    verificacao: 2,
    contratadoPorVizinhos: 8,
    whatsapp: DEMO_ZAP,
    avaliacoes: [
      {
        autor: "Renata, Águas Claras",
        nota: 5,
        data: "2026-11-22",
        comentario: "Resolveu o chuveiro em 20 minutos e explicou o problema.",
        criterios: ["Qualidade", "Pontualidade"],
      },
      {
        autor: "Marcos, Asa Sul",
        nota: 5,
        data: "2026-10-30",
        comentario: "Preço justo, deixou tudo limpo.",
        criterios: ["Profissionalismo", "Organização"],
      },
      {
        autor: "Lúcia, Taguatinga",
        nota: 4,
        data: "2026-10-12",
        comentario: "Bom serviço. Precisou voltar para terminar, sem cobrar a mais.",
        criterios: ["Comunicação"],
      },
    ],
  },
  {
    id: "p4",
    nome: "Diego M.",
    categoria: "reparos",
    titulo: "Montador de móveis e pequenos reparos",
    descricao: "Monto móveis de loja, guarda-roupas e cozinhas. Pequenos reparos de marcenaria.",
    servicos: ["Montagem de móveis", "Marcenaria leve"],
    regioes: ["asa-norte", "asa-sul"],
    dias: ["sab", "dom"],
    precoMin: 100,
    precoMax: 250,
    unidadePreco: "por serviço",
    verificacao: 1,
    contratadoPorVizinhos: 1,
    whatsapp: DEMO_ZAP,
    avaliacoes: [],
  },
  {
    id: "p5",
    nome: "Cláudia F.",
    categoria: "cuidados",
    titulo: "Cuidadora de idosos · plantão diurno",
    descricao: "Acompanhamento de idosos, banho, alimentação e medicação conforme receita. Curso de cuidador concluído.",
    servicos: ["Acompanhamento", "Higiene", "Medicação com receita"],
    regioes: ["asa-sul"],
    dias: ["seg", "ter", "qua", "qui", "sex"],
    precoMin: 180,
    precoMax: 220,
    unidadePreco: "por plantão de 12h",
    verificacao: 3,
    comparecimento: { foi: 30, total: 30 },
    contratadoPorVizinhos: 3,
    whatsapp: DEMO_ZAP,
    avaliacoes: [
      {
        autor: "Família B., Asa Sul",
        nota: 5,
        data: "2026-11-10",
        comentario: "Atenciosa e muito responsável com os horários dos remédios.",
        criterios: ["Profissionalismo", "Pontualidade"],
      },
    ],
  },
  {
    id: "p6",
    nome: "Rafael T.",
    categoria: "eventos",
    titulo: "Garçom e barman para eventos",
    descricao: "Garçom com experiência em buffets e festas em casa. Também faço drinks simples.",
    servicos: ["Garçom", "Barman"],
    regioes: ["aguas-claras", "asa-norte", "taguatinga"],
    dias: ["sex", "sab", "dom"],
    precoMin: 150,
    precoMax: 200,
    unidadePreco: "por evento",
    verificacao: 1,
    comparecimento: { foi: 15, total: 16 },
    contratadoPorVizinhos: 0,
    whatsapp: DEMO_ZAP,
    avaliacoes: [],
  },
];

export const oportunidades: Oportunidade[] = [
  {
    id: "o1",
    contratante: "Buffet Sabor do Cerrado",
    categoria: "eventos",
    regiao: "asa-norte",
    titulo: "Garçom freelancer para casamento",
    descricao: "Evento para 150 convidados. Precisa de camisa social branca e calça preta.",
    quando: "Sábado, 05/12 · 18h às 00h",
    remuneracao: 180,
    unidade: "pelo evento",
    requisitos: "Experiência em eventos",
    whatsapp: DEMO_ZAP,
    destaque: true,
    publicadaEm: "2026-11-27",
    tipo: "freelancer",
  },
  {
    id: "o2",
    contratante: "Condomínio Residencial Ipê",
    categoria: "diarista",
    regiao: "aguas-claras",
    titulo: "Auxiliar de limpeza para áreas comuns",
    descricao: "Limpeza do salão de festas e academia após eventos de fim de semana.",
    quando: "Domingos · 8h às 14h",
    remuneracao: 140,
    unidade: "por diária",
    whatsapp: DEMO_ZAP,
    publicadaEm: "2026-11-26",
  },
  {
    id: "o3",
    contratante: "Obra particular",
    categoria: "reparos",
    regiao: "taguatinga",
    titulo: "Ajudante de obra",
    descricao: "Reforma de cozinha. Carregar material e ajudar o pedreiro.",
    quando: "Seg a sex, 07/12 a 18/12 · 7h às 16h",
    tipo: "temporaria",
    remuneracao: 120,
    unidade: "por dia",
    whatsapp: DEMO_ZAP,
    publicadaEm: "2026-11-25",
  },
  {
    id: "o4",
    contratante: "Família na Asa Sul",
    categoria: "cuidados",
    regiao: "asa-sul",
    titulo: "Cuidador(a) de idoso · plantão noturno",
    descricao: "Senhora de 82 anos, lúcida, precisa de companhia e ajuda para ir ao banheiro à noite.",
    quando: "3 noites por semana · 19h às 7h",
    remuneracao: 200,
    unidade: "por plantão",
    requisitos: "Certidão de antecedentes",
    whatsapp: DEMO_ZAP,
    publicadaEm: "2026-11-24",
  },
];

// Consultas --------------------------------------------------------------

export type FiltroPerfis = { categoria?: string; regiao?: string; dia?: string; q?: string };

export function buscarPerfis(f: FiltroPerfis): Perfil[] {
  const q = f.q?.trim().toLowerCase();
  const cats = q ? categoriasDoTexto(q) : [];
  const achados = perfis
    .filter((p) => !f.categoria || p.categoria === f.categoria)
    .filter((p) => !f.regiao || p.regioes.includes(f.regiao))
    .filter((p) => !f.dia || p.dias.includes(f.dia as Dia))
    .filter(
      (p) =>
        !q ||
        cats.includes(p.categoria) ||
        [p.titulo, p.descricao, p.nome, ...p.servicos].some((t) => t.toLowerCase().includes(q)),
    );
  return ordenarComDestaque(achados, f, (a, b) => pontuacao(b) - pontuacao(a), new Date().toISOString().slice(0, 10));
}

/** Ordem: verificação + média das avaliações + comparecimento. Destaque pago vem à parte. */
function pontuacao(p: Perfil) {
  const media = mediaNotas(p) ?? 3.5;
  const comp = p.comparecimento ? p.comparecimento.foi / p.comparecimento.total : 0.9;
  return p.verificacao * 0.5 + media + comp;
}

export function emDestaque(p: Perfil) {
  if (p.noTopo !== undefined) return p.noTopo;
  if (p.destaqueRegioes) return p.destaqueRegioes.length > 0;
  return !!p.destaqueAte && p.destaqueAte >= new Date().toISOString().slice(0, 10);
}

export function mediaNotas(p: Perfil): number | null {
  if (!p.avaliacoes.length) return null;
  return p.avaliacoes.reduce((s, a) => s + a.nota, 0) / p.avaliacoes.length;
}

export function perfilPorId(id: string) {
  return perfis.find((p) => p.id === id) ?? null;
}

export type OrdemOportunidades = "recentes" | "data" | "remuneracao";
export type FiltroOportunidades = { categoria?: string; regiao?: string; tipo?: string; periodo?: string; ordem?: string };

/**
 * Filtros de data, tipo e ordenação. Os mesmos para a demonstração e para o banco.
 * Patrocinadas ficam no topo; vagas com data que já passou saem da lista.
 */
export function filtrarOportunidades(lista: Oportunidade[], f: FiltroOportunidades) {
  const ordem = (f.ordem ?? "recentes") as OrdemOportunidades;
  return lista
    .filter((o) => !f.categoria || o.categoria === f.categoria)
    .filter((o) => !f.regiao || o.regiao === f.regiao)
    .filter((o) => !f.tipo || (o.tipo ?? "diaria") === f.tipo)
    .filter((o) => !jaPassou(o))
    .filter((o) => !f.periodo || noPeriodo(o, f.periodo as Periodo))
    .sort((a, b) => {
      const d = Number(!!b.destaque) - Number(!!a.destaque);
      if (d) return d;
      if (ordem === "data") {
        // Sem data (flexível ou antigas) vão para o fim.
        const da = a.dataFlexivel || !a.dataInicio ? "9999" : a.dataInicio;
        const db = b.dataFlexivel || !b.dataInicio ? "9999" : b.dataInicio;
        if (da !== db) return da.localeCompare(db);
      }
      if (ordem === "remuneracao" && (a.remuneracao ?? -1) !== (b.remuneracao ?? -1)) return (b.remuneracao ?? -1) - (a.remuneracao ?? -1);
      return b.publicadaEm.localeCompare(a.publicadaEm);
    });
}

export function buscarOportunidades(f: FiltroOportunidades) {
  return filtrarOportunidades(oportunidades, f);
}

export function oportunidadePorId(id: string) {
  return oportunidades.find((o) => o.id === id) ?? null;
}

// Formatação -------------------------------------------------------------


export function reais(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

export function faixaPreco(p: Pick<Perfil, "precoMin" | "precoMax" | "unidadePreco">) {
  if (p.precoMin == null) return "Preço a combinar";
  if (p.precoMax == null || p.precoMax === p.precoMin) return `${reais(p.precoMin)} ${p.unidadePreco}`;
  return `${reais(p.precoMin)} a ${reais(p.precoMax)} ${p.unidadePreco}`;
}

export function dataCurta(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export const niveisVerificacao = [
  { nivel: 0, nome: "Sem verificação", texto: "Ainda não confirmou nenhum dado." },
  { nivel: 1, nome: "Telefone confirmado", texto: "O número foi confirmado por código no WhatsApp." },
  { nivel: 2, nome: "Identidade conferida", texto: "Documento com foto e selfie conferidos pela equipe NaRota." },
  { nivel: 3, nome: "Antecedentes apresentados", texto: "Também apresentou certidão de antecedentes." },
] as const;
