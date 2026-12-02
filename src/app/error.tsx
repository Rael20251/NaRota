"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { estiloBotao } from "@/components/ui";

/** Erro dentro de uma página: mostra uma tela amigável e avisa o Sentry (se estiver ligado). */
export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="min-h-[70vh] bg-nevoa px-4">
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-6xl font-extrabold text-limao-escuro">Ops</p>
        <h1 className="mt-2 text-2xl font-extrabold">Algo saiu da rota</h1>
        <p className="mt-2 text-grafite/60">Tivemos um problema para abrir esta página. Tente de novo em alguns segundos.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <button type="button" onClick={reset} className={estiloBotao}>Tentar de novo</button>
          <Link href="/" className="text-sm font-semibold underline">Voltar ao início</Link>
        </div>
        {error.digest && <p className="mt-4 text-xs text-grafite/40">Código do erro: {error.digest}</p>}
      </div>
    </main>
  );
}
