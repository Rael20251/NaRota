import { semAcento } from "./catalogo";

/**
 * Regras por profissão (08/12/2026): registro no conselho, antecedentes, palavras proibidas e dicas de segurança.
 * Análise completa em docs/REGRAS-PROFISSOES.md. Este arquivo roda no navegador e no servidor.
 */

export type Conselho = "CRC" | "CREF" | "CRN" | "CREFITO" | "COREN";

export const conselhos: Record<Conselho, { nome: string; profissao: string }> = {
  CRC: { nome: "Conselho Regional de Contabilidade", profissao: "contador(a)" },
  CREF: { nome: "Conselho Regional de Educação Física", profissao: "profissional de educação física" },
  CRN: { nome: "Conselho Regional de Nutricionistas", profissao: "nutricionista" },
  CREFITO: { nome: "Conselho Regional de Fisioterapia e Terapia Ocupacional", profissao: "fisioterapeuta" },
  COREN: { nome: "Conselho Regional de Enfermagem", profissao: "técnico(a) ou enfermeiro(a)" },
};

/** Link para a equipe conferir o registro (busca, porque os endereços dos conselhos mudam). */
export const consultarConselho = (c: Conselho) => `https://www.google.com/search?q=${encodeURIComponent(`consulta de inscrição ${c} ${conselhos[c].nome}`)}`;

export const LINK_CERTIDAO_PF = "https://www.gov.br/pt-br/servicos/emitir-certidao-de-antecedentes-criminais";
export const LINK_VALIDAR_PF = "https://www.gov.br/pt-br/servicos/validar-certidao-de-antecedentes-criminais";
export const LINK_CERTIDAO_TJ = `https://www.google.com/search?q=${encodeURIComponent("certidão negativa criminal TJDFT emitir online")}`;

/** Quem só ajuda com MEI (sem CRC) pode marcar só estes serviços. */
export const SERVICOS_ASSISTENTE_MEI = ["Abrir MEI", "Declaração do MEI", "Nota fiscal"];

type Regra = {
  /** Profissão que só publica com antecedentes conferidos e identidade conferida (nível 2). */
  antecedentes?: boolean;
  /** Dica de segurança mostrada no perfil, para quem contrata. */
  dica: string;
  /** Aviso curto no cadastro, para quem anuncia. */
  aviso?: string;
};

export const regras: Record<string, Regra> = {
  diarista: {
    dica: "Combine por escrito o que vai ser feito. Quem trabalha 3 dias ou mais por semana na mesma casa é empregada doméstica, com carteira assinada.",
  },
  reparos: { dica: "Peça o orçamento por escrito antes de começar e pague só o combinado." },
  eletricista: {
    dica: "Peça o orçamento por escrito. Projeto elétrico e laudo só com engenheiro ou técnico registrado (CREA ou CFT).",
    aviso: "Projeto elétrico, laudo ou ART só podem ser anunciados por quem tem registro no CREA ou no CFT.",
  },
  encanador: { dica: "Peça o orçamento por escrito antes de começar e pague só o combinado." },
  pedreiro: {
    dica: "Reforma que mexe em parede, laje ou coluna precisa de engenheiro ou arquiteto responsável. Em condomínio, avise o síndico antes.",
  },
  pintor: { dica: "Peça o orçamento por escrito, com o material incluído ou não." },
  montador: { dica: "Confira as peças com o montador antes de ele ir embora." },
  marceneiro: { dica: "Combine prazo, medidas e sinal por escrito. Evite pagar tudo adiantado." },
  serralheiro: { dica: "Guarda-corpo e box de banheiro precisam de vidro temperado ou laminado." },
  "ar-condicionado": { dica: "Peça a nota das peças e do gás. Em prédio comercial, a manutenção precisa de responsável técnico (PMOC)." },
  jardinagem: { dica: "Poda de árvore em área pública precisa de autorização do governo." },
  eventos: { dica: "Bebida alcoólica não pode ser servida a menores de 18 anos." },
  cuidados: {
    antecedentes: true,
    dica: "Converse antes, peça referências e acompanhe os primeiros dias. Remédio injetável, curativo e sonda só com técnico de enfermagem (COREN).",
    aviso: "Para cuidar de idosos, seu perfil só vai ao ar com a identidade conferida e a certidão de antecedentes. Procedimentos de enfermagem só com registro no COREN.",
  },
  baba: {
    antecedentes: true,
    dica: "Peça referências, faça uma conversa antes e acompanhe os primeiros dias.",
    aviso: "Para trabalhar com crianças, seu perfil só vai ao ar com a identidade conferida e a certidão de antecedentes.",
  },
  beleza: {
    dica: "Procedimentos com agulha, como botox e preenchimento, só com profissional de saúde.",
    aviso: "Botox, preenchimento, harmonização e microagulhamento não podem ser anunciados aqui.",
  },
  costura: { dica: "Combine o prazo e o valor antes de deixar a roupa." },
  fretes: { dica: "Combine o valor antes, confira a placa do veículo e evite pagar tudo adiantado." },
  motorista: {
    dica: "Confira a placa e o nome antes de entrar no carro ou entregar uma encomenda.",
    aviso: "Transportar pessoas ou fazer entregas exige CNH com atividade remunerada (EAR). Motoboy precisa do curso e de 2 anos de CNH A.",
  },
  mecanico: { dica: "Peça o orçamento por escrito e as peças trocadas de volta." },
  tecnico: { dica: "Faça backup e saia das suas contas antes de entregar o aparelho." },
  aulas: { dica: "Em aulas para crianças, prefira que um adulto esteja em casa." },
  pets: {
    dica: "Vacinas, remédios e consultas só com veterinário registrado no CRMV.",
    aviso: "Vacinas, remédios e consultas de animais só podem ser anunciados por veterinário com CRMV.",
  },
  seguranca: {
    dica: "Segurança e vigilância só podem ser feitas por empresas autorizadas pela Polícia Federal.",
    aviso: "Aqui entram porteiro e zelador. Segurança, vigilante e escolta só podem ser feitos por empresas autorizadas pela Polícia Federal e não são aceitos.",
  },
  contador: {
    dica: "Abrir o MEI é grátis no gov.br. Só quem tem registro no CRC é contador.",
    aviso: "Só quem tem registro no CRC pode se apresentar como contador(a). Se você só ajuda com MEI, marque a opção no fim do cadastro.",
  },
  despachante: {
    dica: "Ninguém pode garantir CNH sem exame nem cancelar multa por fora. Pague taxas do Detran só pelos boletos oficiais.",
    aviso: "É proibido prometer resultado em órgão público, como CNH sem exame ou cancelamento de multas.",
  },
  fotografo: { dica: "Fotos de crianças só com autorização dos pais. Voo de drone precisa de registro na ANAC." },
  personal: {
    dica: "Confira o registro: personal no CREF, nutricionista no CRN e fisioterapeuta no CREFITO.",
    aviso: "Personal, nutricionista e fisioterapeuta só publicam com o número do registro no conselho, conferido pela equipe.",
  },
  outros: { dica: "Converse antes, combine por escrito e evite pagar tudo adiantado." },
};

const DICA_PADRAO = "Nunca pague tudo adiantado e combine o preço por escrito no WhatsApp antes do serviço.";
export const dicaDaProfissao = (categoria: string) => regras[categoria]?.dica ?? DICA_PADRAO;
export const avisoDaProfissao = (categoria: string) => regras[categoria]?.aviso;
export const exigeAntecedentes = (categoria: string) => regras[categoria]?.antecedentes === true;

/**
 * Quais conselhos servem para o anúncio, ou null se não precisa de registro.
 * - contador: CRC, a não ser que a pessoa só ajude com MEI;
 * - personal: CREF, CRN ou CREFITO, a não ser que só ofereça massagem;
 * - cuidados: COREN quando fala em enfermagem.
 */
export function conselhosExigidos(p: { categoria: string; servicos: string[]; texto?: string; assistenteMei?: boolean }): Conselho[] | null {
  const t = normalizar([...p.servicos, p.texto ?? ""].join(" "));
  if (p.categoria === "contador") return p.assistenteMei ? null : ["CRC"];
  if (p.categoria === "personal") {
    const s = p.servicos.map(normalizar);
    if (s.length && s.every((x) => x.includes("massag")) && !/nutri|fisio|personal|treino|pilates/.test(t)) return null;
    // Sugere primeiro o conselho do que a pessoa marcou.
    if (/nutri/.test(t) && !/personal|treino|fisio|pilates/.test(t)) return ["CRN"];
    if (/fisio/.test(t) && !/personal|treino|nutri/.test(t)) return ["CREFITO"];
    return ["CREF", "CRN", "CREFITO"];
  }
  if (p.categoria === "cuidados" && /enfermag|coren/.test(t)) return ["COREN"];
  return null;
}

/** Quem só ajuda com MEI não pode marcar serviço de contador. */
export const servicosForaDoAssistente = (servicos: string[]) => servicos.filter((s) => !SERVICOS_ASSISTENTE_MEI.includes(s));

// Palavras ------------------------------------------------------------------

const normalizar = (s: string) => ` ${semAcento(s).replace(/[^a-z0-9%]+/g, " ").trim()} `;

/** Não podem aparecer em anúncio nem vaga. [trecho procurado (sem acento), o que aparece na mensagem] */
const PROIBIDAS: [RegExp, string][] = [
  [/ botox | toxina botulinica /, "botox"],
  [/ preenchimento (facial|labial|de labio|com acido)| acido hialuronico /, "preenchimento"],
  [/ harmonizacao (facial|orofacial)/, "harmonização facial"],
  [/ microagulhamento /, "microagulhamento"],
  [/ bioestimulador /, "bioestimulador"],
  [/ (cnh|carteira|habilitacao) sem (prova|exame|autoescola|auto escola)/, "CNH sem exame"],
  [/ (tirar|zerar|apagar|baixar) (os )?pontos /, "tirar pontos da CNH"],
  [/ (limpar|limpa|limpo) (o )?nome /, "limpar nome"],
  [/ emprestimo | agiota /, "empréstimo"],
  [/ vigilante | escolta | seguranca (armad|particular|patrimonial|pessoal|privad|de evento|de festa|de show)/, "segurança privada"],
  [/ advogad| advocacia | oab /, "serviços de advocacia"],
  [/ rifa | cripto| piramide financeira| investimento garantido /, "rifa ou investimento"],
];

/** Mandam o anúncio para conferência com atenção (aparecem para a equipe no /admin). */
const ATENCAO: [RegExp, string][] = [
  [/ enfermag| injec| injet| sonda | curativo/, "procedimento de enfermagem"],
  [/ nutricion| dieta /, "nutrição"],
  [/ fisioterap/, "fisioterapia"],
  [/ psicolog| terapia | terapeut/, "terapia"],
  [/ laudo | art | trt | projeto eletric/, "laudo ou ART"],
  [/ credenciad/, "diz ser credenciado"],
  [/ garantid| 100% /, "promete resultado"],
  [/ veterinar| vacina /, "serviço veterinário"],
  [/ drone /, "drone"],
];

/** Confere o texto do anúncio. `proibidas` barra a publicação; `atencao` só avisa a equipe. */
export function conferirTexto(...partes: (string | string[] | undefined)[]) {
  const t = normalizar(partes.flat().filter(Boolean).join(" "));
  const achar = (lista: [RegExp, string][]) => Array.from(new Set(lista.filter(([re]) => re.test(t)).map(([, nome]) => nome)));
  return { proibidas: achar(PROIBIDAS), atencao: achar(ATENCAO) };
}

export function mensagemProibida(proibidas: string[]) {
  return `Seu anúncio fala em ${proibidas.join(", ")}, que não pode ser anunciado no NaRota. Tire esse trecho e tente de novo. Veja as regras em /termos.`;
}

/** Número de registro no conselho: letras, números, ponto, barra e traço. */
export const REGISTRO_VALIDO = /^[A-Za-z0-9][A-Za-z0-9./ -]{2,19}$/;
/** Código de validação de certidão. */
export const CODIGO_CERTIDAO = /^[A-Za-z0-9][A-Za-z0-9./ -]{3,59}$/;

/** Marca de atenção (no /admin e no e-mail) do anúncio de quem não teve a localização confirmada. */
export const AVISO_LOCAL = "localização não confirmada";
