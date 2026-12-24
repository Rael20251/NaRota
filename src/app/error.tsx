"use client";

import { useEffect } from "react";
import { avisarErro } from "@/lib/vigiaErros";
import Link from "next/link";
import { Letreiro } from "@/components/Letreiro";
import { colunasProfissao } from "@/lib/letreiro";
import { estiloBotao } from "@/components/ui";

/** Erro dentro de uma página: mostra uma tela amigável e avisa o Sentry (se estiver ligado). */
export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    avisarErro(error);
  }, [error]);

  return (
    <main className="min-h-[70vh] px-4">
      <div className="mx-auto max-w-md py-16 text-center">
        <Letreiro colunas={colunasProfissao("ja voltamos")} className="block h-auto w-full drop-shadow-xl" />
        <h1 className="mt-8 titulo-destaque">Algo saiu da rota</h1>
        <p className="mt-2 text-grafite/60">Tivemos um problema para abrir esta página. Tente de novo em alguns segundos.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <button type="button" onClick={reset} className={estiloBotao}>Tentar de novo</button>
          <Link href="/" className="text-sm font-semibold underline">Voltar ao início</Link>
        </div>
        {error.digest && <p className="mt-4 text-xs text-grafite/60">Código do erro: {error.digest}</p>}
      </div>
    </main>
  );
}
