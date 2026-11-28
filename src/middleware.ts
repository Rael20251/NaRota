import { NextResponse, type NextRequest } from "next/server";

/**
 * Guarda a origem do acesso (código do motorista no QR, ex.: /?m=ABC123)
 * num cookie por 30 dias, para atribuir visitas e cadastros ao motorista.
 * O código não limita o que a pessoa vê: o catálogo é o mesmo para todos.
 */
export const COOKIE_ORIGEM = "narota_origem";
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{2,32}$/;

export function middleware(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get("m");
  if (!codigo || !CODIGO_VALIDO.test(codigo)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.searchParams.delete("m");
  const res = NextResponse.redirect(url);
  res.cookies.set(COOKIE_ORIGEM, codigo.toUpperCase(), {
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res;
}

export const config = { matcher: ["/((?!_next/|icon.svg|.*\\..*).*)"] };
