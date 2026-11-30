import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { situacaoAdmin } from "./adminAuth";

/** Página do admin: confere a senha de novo no servidor (além do middleware). */
export async function garantirAdmin() {
  if (situacaoAdmin((await headers()).get("authorization")) !== "liberado") notFound();
}

/** API do admin: devolve uma resposta 401 pronta quando a senha não confere. */
export function bloqueioAdmin(req: NextRequest) {
  if (situacaoAdmin(req.headers.get("authorization")) === "liberado") return null;
  return NextResponse.json({ erro: "Senha necessária." }, { status: 401 });
}
