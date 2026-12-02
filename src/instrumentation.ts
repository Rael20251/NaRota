import * as Sentry from "@sentry/nextjs";

/**
 * Sentry no servidor: só liga quando SENTRY_DSN (ou NEXT_PUBLIC_SENTRY_DSN) estiver na Vercel.
 * Sem a chave, nada é enviado e o site funciona igual.
 * Não mandamos dados pessoais: sendDefaultPii desligado e sem IP/cookies.
 */
export async function register() {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0,
    sendDefaultPii: false,
  });
}

export const onRequestError = Sentry.captureRequestError;
