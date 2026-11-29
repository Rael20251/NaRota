import { NextResponse, type NextRequest } from "next/server";
import { authAtiva, caminhoSeguro, clienteAuth } from "@/lib/auth";

/** Começa o login com Google e manda a pessoa para a tela do Google. */
export async function GET(req: NextRequest) {
  if (!authAtiva()) return NextResponse.redirect(new URL("/entrar", req.url));
  const proximo = caminhoSeguro(req.nextUrl.searchParams.get("proximo"));
  const { data, error } = await (await clienteAuth()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${req.nextUrl.origin}/auth/callback?proximo=${encodeURIComponent(proximo)}`, skipBrowserRedirect: true },
  });
  if (error || !data.url) return NextResponse.redirect(new URL("/entrar?erro=google", req.url));
  return NextResponse.redirect(data.url);
}
