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
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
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
