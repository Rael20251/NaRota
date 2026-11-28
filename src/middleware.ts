import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

/**
 * 1. Guarda a origem do acesso (código do motorista no QR, ex.: /?m=ABC123)
 *    num cookie por 30 dias e conta o acesso no banco, para atribuir visitas,
 *    cadastros e contatos ao motorista. O código não muda o que a pessoa vê.
 * 2. Protege /admin e /api/admin com a senha ADMIN_SENHA (login do navegador).
 */
export const COOKIE_ORIGEM = "narota_origem";
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{2,32}$/;

export function middleware(req: NextRequest, evento: NextFetchEvent) {
  const caminho = req.nextUrl.pathname;
  if (caminho === "/admin" || caminho.startsWith("/admin/") || caminho.startsWith("/api/admin/")) {
    return protegerAdmin(req);
  }

  const codigo = req.nextUrl.searchParams.get("m");
  if (!codigo || !CODIGO_VALIDO.test(codigo)) return NextResponse.next();

  evento.waitUntil(registrarAcesso(codigo));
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

/** Conta o acesso pelo QR. Sem banco configurado, não faz nada. Falhas não atrapalham a visita. */
async function registrarAcesso(codigo: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return;
  try {
    await fetch(`${url}/rest/v1/rpc/registrar_acesso_qr`, {
      method: "POST",
      // Chaves novas (sb_secret_...) vão só no apikey; as antigas (JWT, começam com "eyJ") também no Authorization.
      headers: { apikey: chave, ...(chave.startsWith("eyJ") ? { Authorization: `Bearer ${chave}` } : {}), "Content-Type": "application/json" },
      body: JSON.stringify({ p_codigo: codigo }),
    });
  } catch {
    // Sem rede ou banco fora do ar: a visita segue normalmente.
  }
}

function protegerAdmin(req: NextRequest) {
  const senha = process.env.ADMIN_SENHA;
  const comBanco = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!senha) {
    // Na demonstração o painel fica aberto. Com banco de verdade, sem senha ninguém entra.
    return comBanco ? new NextResponse("Defina ADMIN_SENHA para usar o painel.", { status: 503 }) : NextResponse.next();
  }
  const [tipo, credencial] = (req.headers.get("authorization") ?? "").split(" ");
  if (tipo === "Basic" && credencial) {
    let texto = "";
    try {
      texto = atob(credencial);
    } catch {
      // Cabeçalho inválido: trata como senha errada.
    }
    const senhaDigitada = texto.slice(texto.indexOf(":") + 1);
    if (iguais(senhaDigitada, senha)) return NextResponse.next();
  }
  return new NextResponse("Senha necessária.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="NaRota admin", charset="UTF-8"' },
  });
}

/** Comparação em tempo constante, para não dar pistas da senha pelo tempo de resposta. */
function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferenca === 0;
}

export const config = { matcher: ["/((?!_next/|icon.svg|.*\\..*).*)"] };
