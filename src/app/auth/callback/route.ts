import { NextResponse, type NextRequest } from "next/server";
import { authAtiva, caminhoSeguro, clienteAuth, criarContaNaEntrada } from "@/lib/auth";

/** Volta do Google ou do link do e-mail: troca o código pela sessão e segue para a página pedida. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const proximo = caminhoSeguro(p.get("proximo"));
  if (!authAtiva()) return NextResponse.redirect(new URL("/entrar", req.url));
  const auth = (await clienteAuth()).auth;
  const code = p.get("code");
  const tokenHash = p.get("token_hash");
  const { error } = code
    ? await auth.exchangeCodeForSession(code)
    : tokenHash
      ? await auth.verifyOtp({ token_hash: tokenHash, type: p.get("type") === "signup" ? "signup" : "email" })
      : { error: new Error("sem código") };
  if (error) return NextResponse.redirect(new URL(`/entrar?erro=link&proximo=${encodeURIComponent(proximo)}`, req.url));
  // Cria a conta já na volta do login, enquanto o cookie do QR está aqui: a indicação do motorista não se perde.
  await criarContaNaEntrada(auth);
  return NextResponse.redirect(new URL(proximo, req.url));
}
