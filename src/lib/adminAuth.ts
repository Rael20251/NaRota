/**
 * Senha do /admin (login do navegador, "Basic"). Sem nada do Node, para rodar também no middleware.
 * O middleware é a primeira barreira; a página e a API do admin conferem de novo (defesa em camadas).
 */

/** Comparação em tempo constante, para não dar pistas da senha pelo tempo de resposta. */
export function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferenca === 0;
}

/** Senha digitada no cabeçalho Authorization ("Basic base64(usuario:senha)"), ou null. */
export function senhaDoCabecalho(authorization: string | null) {
  const [tipo, credencial] = (authorization ?? "").split(" ");
  if (tipo !== "Basic" || !credencial) return null;
  try {
    const texto = atob(credencial);
    return texto.slice(texto.indexOf(":") + 1);
  } catch {
    return null;
  }
}

export type SituacaoAdmin = "liberado" | "senha_errada" | "sem_senha_configurada";

/**
 * Sem ADMIN_SENHA: liberado só na demonstração (sem banco). Com banco de verdade, ninguém entra.
 */
export function situacaoAdmin(authorization: string | null, env: Record<string, string | undefined> = process.env): SituacaoAdmin {
  const senha = env.ADMIN_SENHA;
  const comBanco = !!(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
  if (!senha) return comBanco ? "sem_senha_configurada" : "liberado";
  const digitada = senhaDoCabecalho(authorization);
  return digitada !== null && iguais(digitada, senha) ? "liberado" : "senha_errada";
}
