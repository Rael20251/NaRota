import "server-only";
import { cookies } from "next/headers";
import { COOKIE_ORIGEM } from "@/middleware";
import { authAtiva, sessaoAtual } from "./auth";
import { contaDaSessao, resumoDaConta } from "./contas";

/**
 * Situação de quem abre uma tela de publicar:
 * - "livre": login desligado, publica como antes;
 * - "entrar": precisa fazer login;
 * - "conta": logado (com a conta e o que já publicou).
 */
export async function situacaoParaPublicar() {
  if (!authAtiva()) return { tipo: "livre" } as const;
  const sessao = await sessaoAtual();
  if (!sessao) return { tipo: "entrar" } as const;
  const conta = await contaDaSessao(sessao, (await cookies()).get(COOKIE_ORIGEM)?.value);
  if (!conta) return { tipo: "livre" } as const;
  return { tipo: "conta", conta, ...(await resumoDaConta(conta.id)) } as const;
}
