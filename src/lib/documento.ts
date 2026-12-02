/**
 * CPF e CNPJ: só números, dígitos verificadores e formatação.
 * Roda no navegador e no servidor (não guarda nada).
 */
export const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Todos os dígitos iguais (111.111.111-11) passam na conta, mas não existem. */
const repetido = (d: string) => /^(\d)\1+$/.test(d);

function digitoCpf(base: string) {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
  const r = (soma * 10) % 11;
  return r === 10 ? 0 : r;
}

export function cpfValido(s: string) {
  const d = soDigitos(s);
  if (d.length !== 11 || repetido(d)) return false;
  return digitoCpf(d.slice(0, 9)) === Number(d[9]) && digitoCpf(d.slice(0, 10)) === Number(d[10]);
}

function digitoCnpj(base: string) {
  const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const soma = pesos.reduce((t, p, i) => t + Number(base[i]) * p, 0);
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

export function cnpjValido(s: string) {
  const d = soDigitos(s);
  if (d.length !== 14 || repetido(d)) return false;
  return digitoCnpj(d.slice(0, 12)) === Number(d[12]) && digitoCnpj(d.slice(0, 13)) === Number(d[13]);
}

/** Vai formatando enquanto a pessoa digita: 123.456.789-09 */
export function formatarCpf(s: string) {
  const d = soDigitos(s).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

/** Vai formatando enquanto a pessoa digita: 12.345.678/0001-95 */
export function formatarCnpj(s: string) {
  const d = soDigitos(s).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/\/(\d{4})(\d{1,2})$/, "/$1-$2");
}

/** CPF com o meio escondido, para listas da equipe: 123.***.***-09 */
export function mascararCpf(s: string) {
  const d = soDigitos(s);
  return d.length === 11 ? `${d.slice(0, 3)}.***.***-${d.slice(9)}` : "***";
}

/** Como a pessoa se identificou. O CNPJ do MEI é público; o CPF nunca sai do servidor. */
export type IdentificacaoPublica =
  | { tipo: "mei"; cnpj: string; ativo: boolean | null; mei: boolean | null; conferidoEm: string | null }
  | { tipo: "cpf" };
