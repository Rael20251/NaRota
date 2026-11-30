import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { pedidoAdminDeFora, situacaoAdmin } from "@/lib/adminAuth";

/**
 * 1. Guarda a origem do acesso (código do motorista no QR, ex.: /?m=ABC123)
 *    num cookie por 30 dias e conta o acesso no banco, para atribuir visitas,
 *    cadastros e contatos ao motorista. O código não muda o que a pessoa vê.
 * 2. Protege /admin e /api/admin com a senha ADMIN_SENHA (login do navegador).
 * 3. Renova a sessão de quem fez login (cookies do Supabase Auth), quando o login está ligado.
 */
export const COOKIE_ORIGEM = "narota_origem";
/** Código do colega que indicou (link "indique um colega"). */
export const COOKIE_CONVITE = "narota_convite";
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{2,32}$/;

export async function middleware(req: NextRequest, evento: NextFetchEvent) {
  const caminho = req.nextUrl.pathname;
  if (caminho === "/admin" || caminho.startsWith("/admin/") || caminho.startsWith("/api/admin/")) {
    return protegerAdmin(req);
  }

  const convite = req.nextUrl.searchParams.get("convite");
  if (convite && /^[0-9a-f]{8}$/.test(convite)) {
    const url = req.nextUrl.clone();
    url.searchParams.delete("convite");
    const res = NextResponse.redirect(url);
    res.cookies.set(COOKIE_CONVITE, convite, { maxAge: 60 * 60 * 24 * 30, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/" });
    return res;
  }

  const codigo = req.nextUrl.searchParams.get("m");
  if (!codigo || !CODIGO_VALIDO.test(codigo)) return renovarSessao(req);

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

/** Mantém o login válido: troca o token vencido por um novo e grava nos cookies da resposta. */
async function renovarSessao(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let res = NextResponse.next({ request: req });
  if (!url || !chave || !req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return res;
  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) req.cookies.set(name, value);
        res = NextResponse.next({ request: req });
        for (const { name, value, options } of lista) res.cookies.set(name, value, options);
      },
    },
  });
  try {
    await supabase.auth.getUser();
  } catch {
    // Auth fora do ar: a página abre como visitante.
  }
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

async function protegerAdmin(req: NextRequest) {
  const deFora = pedidoAdminDeFora({
    metodo: req.method,
    host: req.headers.get("host"),
    origem: req.headers.get("origin"),
    secFetchSite: req.headers.get("sec-fetch-site"),
    tipo: req.headers.get("content-type"),
  });
  if (deFora) return new NextResponse("Pedido recusado: use o painel do próprio site.", { status: 403 });
  const authorization = req.headers.get("authorization");
  const situacao = situacaoAdmin(authorization);
  if (situacao === "sem_senha_configurada") return new NextResponse("Defina ADMIN_SENHA para usar o painel.", { status: 503 });
  if (situacao === "liberado" && !authorization) return NextResponse.next(); // demonstração sem senha
  if (authorization) {
    // Quem errou a senha 10 vezes em 15 minutos fica bloqueado nesse período, mesmo que acerte depois.
    // Assim não dá para ficar chutando senhas: depois do limite, nenhuma resposta diz se a senha estava certa.
    const chave = await chaveAdmin(req);
    if (await rpcAdmin("admin_bloqueado", { p_chave: chave, p_maximo: 10, p_janela_min: 15 })) {
      return new NextResponse("Muitas tentativas erradas. Espere 15 minutos.", { status: 429, headers: { "Retry-After": "900" } });
    }
    if (situacao === "liberado") return NextResponse.next();
    await rpcAdmin("permitir_tentativa", { p_chave: chave, p_maximo: 1000, p_janela_min: 15 });
  }
  return new NextResponse("Senha necessária.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="NaRota admin", charset="UTF-8"' },
  });
}

/** Chave das tentativas: o IP vira um resumo (hash) que não dá para desfazer; o IP nunca é salvo. */
async function chaveAdmin(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "sem-ip";
  const sal = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-12) ?? "narota";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${sal}:${ip}`));
  return `admin:ip:${[...new Uint8Array(bytes)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** Chama uma função do banco. Sem banco, ou se falhar, devolve false (não bloqueia). */
async function rpcAdmin(funcao: string, corpo: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return false;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/${funcao}`, {
      method: "POST",
      headers: { apikey: chave, ...(chave.startsWith("eyJ") ? { Authorization: `Bearer ${chave}` } : {}), "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    return r.ok && (await r.json()) === true;
  } catch {
    return false;
  }
}

export const config = { matcher: ["/((?!_next/|icon.svg|.*\\..*).*)"] };
