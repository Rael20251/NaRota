import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { COOKIE_CONVITE, COOKIE_ORIGEM } from "@/middleware";
import { sessaoAtual } from "./auth";
import { contaDaSessao } from "./contas";
import { ErroConta } from "./erros";

/** Lê e valida o corpo JSON. Devolve os dados ou uma resposta 400 pronta. */
export async function lerCorpo<S extends z.ZodTypeAny>(req: NextRequest, esquema: S) {
  const bruto = await req.json().catch(() => null);
  const r = esquema.safeParse(bruto);
  if (!r.success) {
    const problema = r.error.issues[0];
    const campo = problema?.path.join(".") || "dados";
    const msg = problema?.code === "custom" ? problema.message : `Confira o campo: ${campo}.`;
    return { erro: NextResponse.json({ erro: msg }, { status: 400 }) } as const;
  }
  return { dados: r.data as z.infer<S> } as const;
}

/** Erro inesperado: registra no servidor e responde sem detalhes internos. */
export function falhaInterna(contexto: string, e: unknown) {
  console.error(`[${contexto}]`, e);
  return NextResponse.json({ erro: "Não deu certo agora. Tente de novo em instantes." }, { status: 500 });
}

/** Erro que a pessoa pode ler (ErroConta) vira a resposta certa; o resto, erro interno. */
export function responderErro(contexto: string, e: unknown) {
  if (e instanceof ErroConta) return NextResponse.json({ erro: e.message }, { status: e.status });
  return falhaInterna(contexto, e);
}

/** Exige login. Devolve a conta, ou uma resposta 401 pronta. */
export async function exigirConta(req: NextRequest) {
  const sessao = await sessaoAtual();
  if (!sessao) return { erro: NextResponse.json({ erro: "Entre na sua conta para continuar." }, { status: 401 }) } as const;
  const conta = await contaDaSessao(sessao, req.cookies.get(COOKIE_ORIGEM)?.value, req.cookies.get(COOKIE_CONVITE)?.value);
  if (!conta) return { erro: NextResponse.json({ erro: "Contas não estão disponíveis na demonstração." }, { status: 503 }) } as const;
  if (conta.bloqueada) return { erro: NextResponse.json({ erro: "Sua conta está suspensa. Fale com a gente pela página de Ajuda." }, { status: 403 }) } as const;
  return { conta } as const;
}
