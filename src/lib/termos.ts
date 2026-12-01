/**
 * Versão dos Termos de Uso e da Política de Privacidade.
 * Ao mudar algo importante nos textos, suba a versão: os próximos aceites ficam com a versão nova.
 */
export const VERSAO_TERMOS = "1.0";
export const VIGENCIA_TERMOS = "1º de dezembro de 2026";

/** Quem responde pelo NaRota (controlador dos dados). Definido na Vercel; sem isso, o texto diz que será publicado. */
export function controlador() {
  const nome = process.env.CONTROLADOR_NOME?.trim();
  const documento = process.env.CONTROLADOR_DOCUMENTO?.trim();
  const email = process.env.CONTROLADOR_EMAIL?.trim() || process.env.ENCARREGADO_EMAIL?.trim() || process.env.SUPORTE_EMAIL?.trim();
  return { nome, documento, email, cidade: "Brasília, DF" };
}
