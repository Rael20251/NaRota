import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { pedidoAdminDeFora, situacaoAdmin } from "@/lib/adminAuth";
import { limparEtiqueta, origemDoReferer } from "@/lib/origem";

/**
 * 1. Guarda a origem do acesso (código do motorista no QR, ex.: /?m=ABC123)
 *    num cookie por 30 dias e conta o acesso no banco, para atribuir visitas,
 *    cadastros e contatos ao motorista. O código não muda o que a pessoa vê.
 * 2. Protege /admin e /api/admin com a senha ADMIN_SENHA (login do navegador).
 * 1b. Guarda de onde a pessoa chegou (link com etiqueta /?o=instagram, ou o site que mandou a visita,
 *    como Google e Instagram) num cookie por 30 dias e conta a chegada, para saber qual divulgação funciona.
 * 3. Renova a sessão de quem fez login (cookies do Supabase Auth), quando o login está ligado.
 */
export const COOKIE_ORIGEM = "narota_origem";
/** Código do colega que indicou (link "indique um colega"). */
export const COOKIE_CONVITE = "narota_convite";
/** De onde a pessoa chegou (etiqueta do link ou site que mandou a visita). */
export const COOKIE_FONTE = "narota_fonte";
const TRINTA_DIAS = 60 * 60 * 24 * 30;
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

  // Link com etiqueta (/?o=instagram): guarda a origem, conta a chegada e tira a etiqueta da URL.
  if (req.nextUrl.searchParams.has("o")) {
    const etiqueta = limparEtiqueta(req.nextUrl.searchParams.get("o"));
    const url = req.nextUrl.clone();
    url.searchParams.delete("o");
    const res = NextResponse.redirect(url);
    if (etiqueta) {
      const novo = req.cookies.get(COOKIE_FONTE)?.value !== etiqueta;
      evento.waitUntil(resumoIp(req, "origem").then((chave) => registrarOrigem(etiqueta, novo, chave)));
      res.cookies.set(COOKIE_FONTE, etiqueta, opcoesCookie());
    }
    return res;
  }

  const codigo = req.nextUrl.searchParams.get("m");
  if (!codigo || !CODIGO_VALIDO.test(codigo)) {
    const res = await renovarSessao(req);
    // Primeira chegada vinda de outro site (Google, Instagram...): guarda e conta. Só abertura de página, nunca prefetch.
    if (!req.cookies.get(COOKIE_FONTE) && !req.cookies.get(COOKIE_ORIGEM) && req.method === "GET" && req.headers.get("sec-fetch-dest") === "document") {
      const fonte = origemDoReferer(req.headers.get("referer"), req.headers.get("host"));
      if (fonte) {
        evento.waitUntil(resumoIp(req, "origem").then((chave) => registrarOrigem(fonte, true, chave)));
        res.cookies.set(COOKIE_FONTE, fonte, opcoesCookie());
      }
    }
    return res;
  }

  // Pessoa nova = este navegador ainda não tinha vindo por este QR (não guardamos nada que identifique o passageiro).
  const novo = req.cookies.get(COOKIE_ORIGEM)?.value !== codigo.toUpperCase();
  evento.waitUntil(resumoIp(req, "qr").then((chave) => registrarAcesso(codigo, novo, chave)));
  const url = req.nextUrl.clone();
  url.searchParams.delete("m");
  // Quem lê o QR no banco do carro cai numa tela de boas-vindas simples e leve, feita para o celular.
  if (url.pathname === "/") url.pathname = "/bem-vindo";
  const res = NextResponse.redirect(url);
  res.cookies.set(COOKIE_ORIGEM, codigo.toUpperCase(), opcoesCookie());
  return res;
}

function opcoesCookie() {
  return { maxAge: TRINTA_DIAS, sameSite: "lax" as const, httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/" };
}

/** Conta a chegada por origem (mesmo esquema do QR: sem identificar ninguém, repetições do mesmo lugar não inflam). */
async function registrarOrigem(origem: string, novo: boolean, chaveLugar: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return;
  const headers = { apikey: chave, ...(chave.startsWith("eyJ") ? { Authorization: `Bearer ${chave}` } : {}), "Content-Type": "application/json" };
  try {
    await fetch(`${url}/rest/v1/rpc/registrar_acesso_origem`, { method: "POST", headers, body: JSON.stringify({ p_origem: origem, p_novo: novo, p_chave: chaveLugar }) });
  } catch {
    // Banco fora do ar ou sem a migração: a visita segue normalmente.
  }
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

/**
 * Conta a leitura do QR. Sem banco configurado, não faz nada. Falhas não atrapalham a visita.
 * O banco ignora leituras repetidas do mesmo lugar (mais de 6 por hora no mesmo QR), para ninguém inflar o número.
 */
async function registrarAcesso(codigo: string, novo: boolean, chaveLugar: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return;
  // Chaves novas (sb_secret_...) vão só no apikey; as antigas (JWT, começam com "eyJ") também no Authorization.
  const headers = { apikey: chave, ...(chave.startsWith("eyJ") ? { Authorization: `Bearer ${chave}` } : {}), "Content-Type": "application/json" };
  try {
    const r = await fetch(`${url}/rest/v1/rpc/registrar_acesso_qr`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_codigo: codigo, p_novo: novo, p_chave: chaveLugar }),
    });
    // Banco ainda sem a função nova (migração das indicações): conta do jeito antigo.
    if (r.status === 404) {
      await fetch(`${url}/rest/v1/rpc/registrar_acesso_qr`, { method: "POST", headers, body: JSON.stringify({ p_codigo: codigo }) });
    }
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
    // Se a checagem falhar (null), bloqueia também: sem contagem, daria para chutar senhas à vontade.
    const bloqueado = await rpcAdmin("admin_bloqueado", { p_chave: chave, p_maximo: 10, p_janela_min: 15 });
    if (bloqueado === null) return new NextResponse("Não deu para conferir as tentativas agora. Tente daqui a pouco.", { status: 503, headers: { "Retry-After": "60" } });
    if (bloqueado) {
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
  return `admin:ip:${await resumoIp(req, "")}`;
}

/** Resumo (hash) do IP com um "sal" secreto; não dá para voltar ao IP. `uso` separa os resumos de cada finalidade. */
async function resumoIp(req: NextRequest, uso: string) {
  // x-real-ip vem da Vercel (o visitante não troca); x-forwarded-for só de reserva. Mesma regra de ipDoPedido.
  const ip = req.headers.get("x-real-ip")?.trim() || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sem-ip";
  const sal = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-12) ?? "narota";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uso ? `${sal}:${uso}:${ip}` : `${sal}:${ip}`));
  return [...new Uint8Array(bytes)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Chama uma função do banco. Sem banco (demonstração) devolve false; se a chamada falhar, devolve null. */
async function rpcAdmin(funcao: string, corpo: Record<string, unknown>): Promise<boolean | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return false;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/${funcao}`, {
      method: "POST",
      headers: { apikey: chave, ...(chave.startsWith("eyJ") ? { Authorization: `Bearer ${chave}` } : {}), "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    if (!r.ok) return null;
    return (await r.json()) === true;
  } catch {
    return null;
  }
}

export const config = { matcher: ["/((?!_next/|icon.svg|.*\\..*).*)"] };
