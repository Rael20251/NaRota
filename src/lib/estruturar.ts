import { categorias, dias, regioes, type Dia } from "./dados";

/** Perfil estruturado que a IA devolve para a pessoa revisar. */
export type PerfilSugerido = {
  categoria: string;
  titulo: string;
  descricao: string;
  servicos: string[];
  regioes: string[];
  dias: Dia[];
  precoMin: number | null;
  precoMax: number | null;
  unidadePreco: string;
  avisos: string[];
};

const palavrasCategoria: Record<string, string[]> = {
  diarista: ["diarista", "faxina", "limpeza", "passar roupa", "passo roupa", "organiza"],
  reparos: ["eletric", "chuveiro", "tomada", "encanad", "torneira", "pedreiro", "pintor", "pintura", "montagem", "montador", "marido de aluguel", "reparo", "conserto", "obra"],
  eventos: ["garçom", "garcom", "barman", "cozinh", "buffet", "evento", "churrasqueiro", "festa"],
  cuidados: ["cuidador", "cuidadora", "idoso", "babá", "baba", "criança", "acompanhante"],
};

const palavrasDia: Record<Dia, string[]> = {
  seg: ["segunda"], ter: ["terça", "terca"], qua: ["quarta"], qui: ["quinta"], sex: ["sexta"],
  sab: ["sábado", "sabado"], dom: ["domingo"],
};

const servicosConhecidos: Record<string, string[]> = {
  "Faxina completa": ["faxina"],
  "Passar roupa": ["passar roupa", "passo roupa", "passa roupa"],
  "Organização": ["organiza"],
  "Limpeza pós-obra": ["pos-obra", "pos obra"],
  "Elétrica simples": ["eletric", "tomada", "chuveiro"],
  "Hidráulica simples": ["encanad", "torneira", "vazamento", "hidraul"],
  "Montagem de móveis": ["montagem", "montador", "monto moveis"],
  "Pintura": ["pintura", "pintor"],
  "Garçom": ["garcom"],
  "Barman": ["barman", "drink"],
  "Cozinha": ["cozinh"],
  "Cuidado de idosos": ["idoso"],
  "Babá": ["baba", "crianca"],
};

function sem(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Estruturação sem IA (usada quando não há chave da API configurada).
 * Procura palavras conhecidas; nunca inventa formação, registro ou experiência.
 */
export function estruturarLocal(texto: string): PerfilSugerido {
  const t = sem(texto);
  let categoria = categorias[0].slug;
  let melhor = 0;
  for (const [slug, palavras] of Object.entries(palavrasCategoria)) {
    const n = palavras.filter((p) => t.includes(sem(p))).length;
    if (n > melhor) [categoria, melhor] = [slug, n];
  }

  let ds = (Object.keys(palavrasDia) as Dia[]).filter((d) => palavrasDia[d].some((p) => t.includes(sem(p))));
  if (/segunda a sexta|seg a sex|dias de semana|dia de semana/.test(t)) ds = ["seg", "ter", "qua", "qui", "sex"];
  if (/fim de semana|final de semana/.test(t)) ds = Array.from(new Set([...ds, "sab", "dom"] as Dia[]));
  if (/todos os dias|qualquer dia/.test(t)) ds = dias.map((d) => d.slug);

  const rs = regioes.filter((r) => t.includes(sem(r.nome))).map((r) => r.slug);
  const valores = Array.from(
    t.matchAll(
      /r\$\s?(\d{2,4})|(\d{2,4})\s?(?:reais|conto)|(?:cobro|custa|valor de|sai por)\s(?:uns\s|de\s)?(\d{2,4})|(\d{2,4})\s(?:a|por)\s(?:di[aá]ria|dia|hora|servi[cç]o|visita|evento)/g,
    ),
  ).map((m) => Number(m[1] ?? m[2] ?? m[3] ?? m[4]));
  const servicos = Object.entries(servicosConhecidos)
    .filter(([, chaves]) => chaves.some((c) => t.includes(c)))
    .map(([nome]) => nome);

  const avisos: string[] = [];
  if (!rs.length) avisos.push("Não encontrei os bairros onde você atende. Escolha abaixo.");
  if (!ds.length) avisos.push("Não encontrei os dias disponíveis. Marque abaixo.");
  if (!valores.length) avisos.push("Não encontrei o preço. Você pode informar uma faixa ou deixar a combinar.");

  const nomeCat = categorias.find((c) => c.slug === categoria)?.nome ?? "";
  return {
    categoria,
    titulo: servicos.length ? `${nomeCat.split(" ")[0]} · ${servicos.slice(0, 2).join(" e ").toLowerCase()}` : nomeCat,
    descricao: texto.trim().replace(/\s+/g, " ").slice(0, 600),
    servicos,
    regioes: rs,
    dias: ds,
    precoMin: valores.length ? Math.min(...valores) : null,
    precoMax: valores.length ? Math.max(...valores) : null,
    unidadePreco: /hora/.test(t) ? "por hora" : /evento/.test(t) ? "por evento" : /visita/.test(t) ? "por visita" : "por diária",
    avisos,
  };
}
