/**
 * Aviso de erros do navegador (Sentry). A biblioteca é pesada, então só é baixada depois que a página ficou pronta
 * ou quando acontece o primeiro erro; o que der errado antes disso fica guardado e é enviado em seguida.
 * Sem NEXT_PUBLIC_SENTRY_DSN, nada é baixado nem enviado.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
let pronto: Promise<typeof import("@sentry/nextjs")> | null = null;
const guardados: unknown[] = [];

function ligar() {
  return (pronto ??= import("@sentry/nextjs").then((Sentry) => {
    removeEventListener("error", aoErrar);
    removeEventListener("unhandledrejection", aoRejeitar);
    // Sem gravação de tela e sem dados pessoais.
    Sentry.init({ dsn, environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV, tracesSampleRate: 0, sendDefaultPii: false });
    guardados.splice(0).forEach((e) => Sentry.captureException(e));
    return Sentry;
  }));
}

const guardar = (e: unknown) => {
  guardados.push(e);
  // Se a internet caiu no meio do download, tenta de novo no próximo erro.
  ligar().catch(() => (pronto = null));
};
const aoErrar = (e: ErrorEvent) => guardar(e.error ?? e.message);
const aoRejeitar = (e: PromiseRejectionEvent) => guardar(e.reason);

export function vigiarErros() {
  if (!dsn) return;
  addEventListener("error", aoErrar);
  addEventListener("unhandledrejection", aoRejeitar);
  const depois = () => setTimeout(() => ligar().catch(() => (pronto = null)), 4000);
  if (document.readyState === "complete") depois();
  else addEventListener("load", depois, { once: true });
}

/** Erro que o React pegou (telas error.tsx). */
export function avisarErro(e: unknown) {
  if (!dsn) return;
  ligar().then((Sentry) => Sentry.captureException(e)).catch(() => (pronto = null));
}
