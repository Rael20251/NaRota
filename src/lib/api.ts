import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";

/** Lê e valida o corpo JSON. Devolve os dados ou uma resposta 400 pronta. */
export async function lerCorpo<S extends z.ZodTypeAny>(req: NextRequest, esquema: S) {
  const bruto = await req.json().catch(() => null);
  const r = esquema.safeParse(bruto);
  if (!r.success) {
    const campo = r.error.issues[0]?.path.join(".") || "dados";
    return { erro: NextResponse.json({ erro: `Confira o campo: ${campo}.` }, { status: 400 }) } as const;
  }
  return { dados: r.data as z.infer<S> } as const;
}

/** Erro inesperado: registra no servidor e responde sem detalhes internos. */
export function falhaInterna(contexto: string, e: unknown) {
  console.error(`[${contexto}]`, e);
  return NextResponse.json({ erro: "Não deu certo agora. Tente de novo em instantes." }, { status: 500 });
}
