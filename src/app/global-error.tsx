"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/** Erro no próprio layout (o site inteiro caiu): página mínima, sem depender de nada do site. */
export default function ErroGeral({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#F6F8F1", color: "#0E0F12" }}>
        <main style={{ maxWidth: 420, margin: "0 auto", padding: "64px 16px", textAlign: "center" }}>
          <p style={{ fontSize: 48, fontWeight: 800, margin: 0 }}>NaRota</p>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>O site está com um problema</h1>
          <p style={{ opacity: 0.65 }}>Já estamos vendo. Tente de novo em alguns minutos.</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 16, padding: "12px 20px", borderRadius: 12, border: 0, background: "#0E0F12", color: "#fff", fontWeight: 700 }}
          >
            Tentar de novo
          </button>
          {error.digest && <p style={{ marginTop: 16, fontSize: 12, opacity: 0.4 }}>Código do erro: {error.digest}</p>}
        </main>
      </body>
    </html>
  );
}
