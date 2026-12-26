import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
/** Sentry (desligado sem a chave): o navegador só pode enviar erros para o endereço da própria chave. */
const sentry = (() => {
  try {
    return process.env.NEXT_PUBLIC_SENTRY_DSN ? new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin : "";
  } catch {
    return "";
  }
})();

/**
 * Cabeçalhos de segurança em todas as páginas:
 * - CSP: só carrega scripts, estilos e imagens do próprio site (e fotos do Supabase). Script de outro site não roda.
 * - frame-ancestors/X-Frame-Options: ninguém coloca o NaRota dentro de outro site para enganar cliques.
 * - Permissions-Policy: a localização só o próprio site pode pedir (botão "Usar minha localização" do cadastro).
 * - nosniff, Referrer-Policy, Permissions-Policy e HSTS (só HTTPS).
 * 'unsafe-inline' em script é necessário para os scripts de inicialização do Next sem nonce;
 * o texto dos usuários nunca vira HTML (o React escapa tudo).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabase} ${sentry}`.trim(),
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const cabecalhos = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // O cartão do profissional (imagem gerada no servidor) lê estas fontes do disco.
  outputFileTracingIncludes: { "/profissional/[id]/cartao": ["./src/app/fontes/*.ttf"] },
  async headers() {
    return [{ source: "/:path*", headers: cabecalhos }];
  },
};

export default nextConfig;
