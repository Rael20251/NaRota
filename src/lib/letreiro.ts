/**
 * Logo "o letreiro": painel de pontos de LED, como o letreiro de destino do ônibus.
 * "NA" aceso em branco, "ROTA" em limão. Fonte de pontos 5×7, uma coluna vazia entre letras.
 * Usado no cabeçalho, no ícone, na imagem de compartilhamento, no cartão do profissional e na abertura.
 */
export const CORES = { caixa: "#0E0F12", limao: "#C6F432", branco: "#EEF1E8", apagado: "#262A30", borda: "#2C3036", bordaEscuro: "#3A3F47" };

const F: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  "!": ["1", "1", "1", "1", "1", "0", "1"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  ">": ["00000", "00100", "00010", "11111", "00010", "00100", "00000"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

/** Uma coluna do painel: 7 pontos (aceso ou não) e a cor dos acesos. */
export type Coluna = { bits: boolean[]; cor: string };

/** Corta acentos e passa para maiúsculas, para caber na fonte de pontos. */
export function normalizar(t: string) {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
}

export function colunas(texto: string, cor: (i: number, ch: string) => string): Coluna[] {
  const c: Coluna[] = [];
  [...normalizar(texto)].forEach((ch, i) => {
    const g = F[ch] ?? F[" "];
    for (let x = 0; x < g[0].length; x++) c.push({ bits: g.map((r) => r[x] === "1"), cor: cor(i, ch) });
    c.push({ bits: Array(7).fill(false), cor: CORES.apagado });
  });
  c.pop();
  return c;
}

/** O nome da marca: NA branco, ROTA limão. */
export const colunasNome = () => colunas("NAROTA", (i) => (i < 2 ? CORES.branco : CORES.limao));

/** Uma profissão no painel: "> DIARISTA", seta branca e nome limão. */
export const colunasProfissao = (p: string) => colunas(`> ${p}`, (_, ch) => (ch === ">" ? CORES.branco : CORES.limao));

/** A letra N acesa, para o ícone (5 colunas). */
export const colunasIcone = () => colunas("N", () => CORES.limao);

/** Centraliza as colunas num painel de largura fixa (para o letreiro que troca de texto). */
export function centralizar(cols: Coluna[], largura: number): Coluna[] {
  const vazia = (): Coluna => ({ bits: Array(7).fill(false), cor: CORES.apagado });
  const esq = Math.floor((largura - cols.length) / 2);
  return [...Array.from({ length: Math.max(0, esq) }, vazia), ...cols, ...Array.from({ length: Math.max(0, largura - cols.length - esq) }, vazia)];
}

/** Texto livre no painel, todo em limão (ou na cor pedida). */
export const colunasTexto = (t: string, cor: string = CORES.limao) => colunas(t, () => cor);

/**
 * Os pontos acesos como um desenho só por cor (cada ponto é um "M x y h0" com ponta redonda).
 * Um painel de 40 colunas vira 3 elementos em vez de 280 bolinhas: pesa menos em toda página que tem a logo.
 */
export function tracos(cols: Coluna[], pad = 2): { cor: string; d: string }[] {
  const porCor = new Map<string, string>();
  cols.forEach((c, x) => c.bits.forEach((b, y) => { if (b) porCor.set(c.cor, `${porCor.get(c.cor) ?? ""}M${pad + x + 0.5} ${pad + y + 0.5}h0`); }));
  return [...porCor].map(([cor, d]) => ({ cor, d }));
}
/** Todos os pontos do painel (os apagados ficam embaixo dos acesos), uma linha pontilhada por fileira. */
export const tracoFundo = (largura: number, pad = 2) => Array.from({ length: 7 }, (_, y) => `M${pad + 0.5} ${pad + y + 0.5}h${largura - 1}`).join("");

/** O nome dá para ler no painel do celular: até 16 letras, e só com letras que a fonte de pontos tem. */
export const cabeNoLetreiro = (t: string) => t.trim().length > 0 && t.trim().length <= 16 && [...normalizar(t.trim())].every((ch) => ch in F);
