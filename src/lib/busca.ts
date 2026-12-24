import { categorias, regioes, semAcento } from "./catalogo";
import { servicosSugeridos } from "./servicos";

/**
 * Entende o que a pessoa escreveu na busca: "eletrecista em aguas claras" vira
 * profissão eletricista + cidade Águas Claras. Sem IA: só o catálogo, regras do DF e tolerância a erro de digitação.
 */
export type BuscaEntendida = {
  /** Cidade citada no texto. */
  regiao?: string;
  /** O texto sem a cidade. */
  resto: string;
  /** Profissões que combinam com o texto. */
  categorias: string[];
  /** As profissões só foram achadas corrigindo a escrita. */
  corrigido: boolean;
  /** Palavras que dizem algo (sem "preciso", "de", "urgente"...). */
  termos: string[];
};

const VAZIAS = new Set(
  ("a o as os um uma uns umas de do da dos das em no na nos nas e ou para pra pro por com sem que me mim meu minha eu alguem quem " +
    "preciso precisa precisando quero queria procuro procurando busco contratar chamar achar servico servicos profissional profissionais " +
    "bom boa bons boas barato barata urgente hoje amanha agora perto proximo proxima aqui casa apartamento apto regiao cidade df brasilia").split(" "),
);
// Palavras dos serviços sugeridos que servem para várias profissões e não ajudam a escolher.
const GENERICAS = new Set(
  "trocar troca instalar conserto consertos limpeza pequenos pequeno pequena geral dia completa completo nova novo recarga fotos levar buscar casa casas sob controle ajuda recepcao organizacao pessoas particular empresa documentos gas agua caixa".split(" "),
);

const palavras = (t: string) => semAcento(t).split(/[^a-z0-9]+/).filter(Boolean);
const singular = (p: string) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p);

/** Escrita pelo som: "fachina" e "faxina", "piscineiro" e "pissineiro" ficam iguais. */
const peloSom = (p: string) =>
  p.replace(/ch/g, "x").replace(/ph/g, "f").replace(/sc(?=[ei])/g, "s").replace(/c(?=[ei])/g, "s").replace(/qu(?=[ei])/g, "k").replace(/z/g, "s").replace(/y/g, "i").replace(/h/g, "").replace(/(.)\1+/g, "$1");

/** Distância de edição que conta troca de letras vizinhas ("dairista") como um erro só. */
function distancia(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
const tolerancia = (n: number) => (n >= 9 ? 2 : n >= 5 ? 1 : 0);

// Cidades ------------------------------------------------------------------------

const nomesDeRegiao = regioes
  .flatMap((r) => [r.nome.replace("(DF)", ""), r.nome.replace(/ de Goiás$/, ""), ...(r.apelidos ?? [])].map((n) => ({ slug: r.slug, partes: palavras(n) })))
  .filter((r) => r.partes.length)
  .sort((a, b) => b.partes.join(" ").length - a.partes.join(" ").length);

/** Endereços que só existem em uma região: "SQS 308", "308 sul", "CLN 205", "SQSW 300". */
const enderecos: { slug: string; re: RegExp }[] = [
  { slug: "sudoeste-octogonal", re: /\b(?:sqsw|clsw|qmsw|aos)(?: ?\d+)?\b/ },
  { slug: "asa-sul", re: /\b(?:sqs|cls|sgas|shcgs)(?: ?\d+)?\b|\b[1-9]\d\d sul\b/ },
  { slug: "asa-norte", re: /\b(?:sqn|cln|sgan|shcgn)(?: ?\d+)?\b|\b[1-9]\d\d norte\b/ },
  { slug: "ceilandia", re: /\bqn[mnopqr](?: ?\d+)?\b/ },
];

const PREPOSICOES = new Set(["em", "no", "na", "do", "da", "de", "para", "pra", "perto"]);

function acharRegiao(ps: string[]): { slug: string; de: number; ate: number } | null {
  const texto = ps.join(" ");
  for (const e of enderecos) {
    const m = texto.match(e.re);
    if (m) {
      const de = texto.slice(0, m.index).split(" ").filter(Boolean).length;
      return { slug: e.slug, de, ate: de + m[0].split(" ").length };
    }
  }
  const procurar = (igual: (a: string, b: string) => boolean) => {
    for (const { slug, partes } of nomesDeRegiao)
      for (let i = 0; i + partes.length <= ps.length; i++) if (igual(ps.slice(i, i + partes.length).join(" "), partes.join(" "))) return { slug, de: i, ate: i + partes.length };
    return null;
  };
  // Erro de digitação só em nomes compridos, e nunca numa palavra que já é de profissão ("grama" não vira Gama).
  return (
    procurar((a, b) => a === b) ??
    procurar((a, b) => b.length >= 7 && a[0] === b[0] && !categoriasExatas(a).length && distancia(peloSom(a), peloSom(b)) <= tolerancia(b.length))
  );
}

// Profissões -----------------------------------------------------------------------

/** A palavra-chave aparece no começo de uma palavra do texto? As curtas precisam da palavra inteira ("mei" não está em "meia"). */
function contem(texto: string, chave: string) {
  const i = ` ${texto}`.indexOf(` ${chave}`);
  if (i < 0) return false;
  const sobra = ` ${texto}`.slice(i + 1 + chave.length).split(" ")[0];
  if (chave.length <= 3) return sobra === "" || sobra === "s";
  return chave.length > 4 || sobra.length <= 2;
}

const normal = (t: string) => palavras(t).join(" ");

function categoriasExatas(texto: string): string[] {
  const t = normal(texto);
  if (t.length < 2) return [];
  return categorias
    .filter((c) => c.slug !== "outros")
    .filter((c) => {
      const nome = normal(c.nome);
      return (t.length >= 3 && ` ${nome}`.includes(` ${t}`)) || c.palavras.map(normal).some((p) => contem(t, p) || (t.length >= 3 && p.length >= 4 && p.startsWith(t)));
    })
    .map((c) => c.slug);
}

/** Pelos serviços que o próprio cadastro sugere: "fechadura" é de reparos, "tranças" é de beleza. */
function categoriasPorServico(termos: string[]): string[] {
  const uteis = termos.map(singular).filter((t) => t.length >= 4 && !GENERICAS.has(t));
  if (!uteis.length) return [];
  return Object.entries(servicosSugeridos)
    .filter(([, servicos]) => {
      const ps = servicos.flatMap(palavras).map(singular).filter((p) => !GENERICAS.has(p));
      return uteis.some((t) => ps.some((p) => p === t || (t.length >= 5 && p.startsWith(t))));
    })
    .map(([slug]) => slug);
}

function categoriasParecidas(termos: string[]): string[] {
  const pontos = new Map<string, number>();
  for (const t of termos.filter((x) => x.length >= 5)) {
    const som = peloSom(t);
    for (const c of categorias) {
      if (c.slug === "outros") continue;
      const chaves = [...palavras(c.nome), ...c.palavras.filter((p) => !p.includes(" "))].filter((p) => p.length >= 5);
      for (const chave of chaves) {
        const k = peloSom(chave);
        if (som.length < k.length - 1) continue;
        // As palavras-chave são começos ("eletric"): compara com o começo do que foi escrito, com uma letra a mais ou a menos.
        const d = Math.min(...[-1, 0, 1].map((x) => distancia(som.slice(0, k.length + x), k)));
        if (d <= tolerancia(Math.max(k.length, chave.length))) pontos.set(c.slug, Math.min(d, pontos.get(c.slug) ?? 9));
      }
    }
  }
  const melhor = Math.min(...pontos.values());
  return categorias.map((c) => c.slug).filter((slug) => pontos.get(slug) === melhor);
}

/** Profissões do texto, primeiro pelo nome e palavras-chave, depois pelos serviços, por último corrigindo a escrita. */
export function entenderProfissao(texto: string): { categorias: string[]; corrigido: boolean } {
  const exatas = categoriasExatas(texto);
  if (exatas.length) return { categorias: exatas, corrigido: false };
  const termos = palavras(texto).filter((p) => !VAZIAS.has(p));
  const soTermos = termos.length ? categoriasExatas(termos.join(" ")) : [];
  if (soTermos.length) return { categorias: soTermos, corrigido: false };
  const porServico = categoriasPorServico(termos);
  if (porServico.length) return { categorias: porServico, corrigido: false };
  const parecidas = categoriasParecidas(termos);
  return { categorias: parecidas, corrigido: parecidas.length > 0 };
}

export function entenderBusca(texto: string): BuscaEntendida {
  let ps = palavras(texto.slice(0, 80));
  const achada = acharRegiao(ps);
  let resto = texto.trim().slice(0, 80);
  if (achada) {
    let { de, ate } = achada;
    // "Taguatinga Norte", "Guará 2": o complemento é parte do lugar. "em Taguatinga": a preposição também sai.
    while (ate < ps.length && /^(norte|sul|i|ii|1|2|df|go)$/.test(ps[ate])) ate++;
    while (de > 0 && PREPOSICOES.has(ps[de - 1])) de--;
    // Mantém a escrita original (com acento) do que sobrou.
    const originais = resto.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    resto = [...originais.slice(0, de), ...originais.slice(ate)].join(" ");
    ps = [...ps.slice(0, de), ...ps.slice(ate)];
  }
  const termos = ps.filter((p) => !VAZIAS.has(p));
  return { regiao: achada?.slug, resto: termos.length ? resto : "", ...entenderProfissao(resto), termos };
}

/** O anúncio fala de tudo o que foi escrito? Olha título, descrição, serviços e nome, sem ligar para acento e plural. */
export function anuncioFalaDe(p: { titulo: string; descricao: string; nome: string; servicos: string[] }, termos: string[]) {
  if (!termos.length) return false;
  const texto = ` ${palavras([p.titulo, p.descricao, p.nome, ...p.servicos].join(" ")).join(" ")}`;
  return termos.every((t) => texto.includes(` ${singular(t)}`));
}

/** O anúncio aparece para o que foi escrito? Pela profissão entendida ou porque o próprio texto dele fala disso. */
export function combinaComBusca(p: { categoria: string; titulo: string; descricao: string; nome: string; servicos: string[] }, b: Pick<BuscaEntendida, "categorias" | "termos">) {
  return !b.termos.length || b.categorias.includes(p.categoria) || anuncioFalaDe(p, b.termos);
}
