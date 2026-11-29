import { NextResponse, type NextRequest } from "next/server";
import { authAtiva, clienteAuth } from "@/lib/auth";

/** Sai da conta (formulário com POST, para um link não deslogar ninguém sem querer). */
export async function POST(req: NextRequest) {
  if (authAtiva()) await (await clienteAuth()).auth.signOut();
  return NextResponse.redirect(new URL("/", req.url), { status: 303 });
}
