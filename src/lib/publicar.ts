import "server-only";
import { cookies } from "next/headers";
import { COOKIE_CONVITE, COOKIE_ORIGEM } from "@/middleware";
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
  const jar = await cookies();
  const conta = await contaDaSessao(sessao, jar.get(COOKIE_ORIGEM)?.value, jar.get(COOKIE_CONVITE)?.value);
  if (!conta) return { tipo: "livre" } as const;
  if (conta.bloqueada) return { tipo: "bloqueada" } as const;
  return { tipo: "conta", conta, ...(await resumoDaConta(conta.id)) } as const;
}
