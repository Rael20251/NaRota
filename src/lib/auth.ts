import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Login pelo Supabase Auth (e-mail com código ou Google).
 * Liga quando NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY (a chave
 * pública, "publishable") estão configuradas. Sem elas, o site publica sem login,
 * como antes, e tudo passa pela revisão do /admin.
 */
export const authAtiva = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Cliente do Auth que lê e grava a sessão nos cookies da requisição. */
export async function clienteAuth() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) jar.set(name, value, options);
        } catch {
          // Em páginas (Server Components) não dá para gravar cookie; o middleware renova a sessão.
        }
      },
    },
  });
}

export type Sessao = { authId: string; email: string | null; nome: string | null };

/** Quem está logado agora, ou null. Uma consulta por requisição. */
export const sessaoAtual = cache(async (): Promise<Sessao | null> => {
  if (!authAtiva()) return null;
  const jar = await cookies();
  if (!jar.getAll().some((c) => c.name.startsWith("sb-"))) return null;
  const { data } = await (await clienteAuth()).auth.getUser();
  const u = data.user;
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as { full_name?: string; name?: string };
  return { authId: u.id, email: u.email ?? null, nome: meta.full_name ?? meta.name ?? null };
});

/**
 * Logo depois do login: cria a linha da conta (se ainda não existe), lendo os cookies do QR do motorista
 * e do convite. Falhas não impedem o login (a conta é criada depois, na primeira tela que precisar dela).
 */
export async function criarContaNaEntrada(auth: ReturnType<typeof createServerClient>["auth"]) {
  try {
    const { data } = await auth.getUser();
    const u = data.user;
    if (!u) return;
    const meta = (u.user_metadata ?? {}) as { full_name?: string; name?: string };
    const { contaDaSessao } = await import("./contas");
    await contaDaSessao({ authId: u.id, email: u.email ?? null, nome: meta.full_name ?? meta.name ?? null });
  } catch {
    // Banco fora do ar: segue o login.
  }
}

/** Provedores ligados no Supabase (para mostrar só os botões que funcionam). */
export async function provedoresAtivos(): Promise<{ email: boolean; google: boolean }> {
  if (!authAtiva()) return { email: false, google: false };
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      next: { revalidate: 300 },
    });
    const j = (await r.json()) as { external?: Record<string, boolean> };
    return { email: j.external?.email !== false, google: !!j.external?.google };
  } catch {
    return { email: true, google: false };
  }
}

/** Só aceita voltar para um caminho do próprio site (evita redirecionar para fora). */
export function caminhoSeguro(p: string | null | undefined, padrao = "/conta") {
  // Só caminhos do próprio site. Barra invertida, espaços e caracteres de controle ficam de fora,
  // porque o navegador apaga tab/quebra de linha ("/\t/site.com" viraria "//site.com", outro site).
  return p && /^\/(?![\/\\])[\x21-\x7e]*$/.test(p) && !p.includes("\\") ? p : padrao;
}
