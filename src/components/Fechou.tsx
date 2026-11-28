"use client";

import Link from "next/link";
import { useState } from "react";
import { Cartao, estiloBotao, estiloBotaoClaro } from "./ui";

export function Fechou({ id, nome, papel }: { id: string; nome: string; papel: "contratante" | "profissional" }) {
  const [resposta, setResposta] = useState<"sim" | "nao" | "ainda" | null>(null);
  const outro = papel === "contratante" ? nome : "o cliente";

  return (
    <Cartao className="mx-auto max-w-md text-center">
      {!resposta && (
        <>
          <p className="text-sm font-semibold text-grafite/60">Pergunta rápida</p>
          <h2 className="mt-1 text-2xl font-extrabold">Fechou o serviço com {outro}?</h2>
          <p className="mt-2 text-sm text-grafite/60">
            Sua resposta não aparece para ninguém. Quando os dois confirmam, cada um pode avaliar o outro.
          </p>
          <div className="mt-6 grid gap-2">
            <button onClick={() => setResposta("sim")} className={estiloBotao}>Sim, fechou</button>
            <button onClick={() => setResposta("ainda")} className={estiloBotaoClaro}>Ainda não, mas vai fechar</button>
            <button onClick={() => setResposta("nao")} className={estiloBotaoClaro}>Não fechou</button>
          </div>
        </>
      )}
      {resposta === "sim" && (
        <>
          <p className="text-4xl" aria-hidden="true">🤝</p>
          <h2 className="mt-2 text-2xl font-extrabold">Que bom!</h2>
          <p className="mt-2 text-sm text-grafite/60">Depois do serviço, conte como foi. Isso ajuda os vizinhos a escolher.</p>
          <div className="mt-6 grid gap-2">
            <Link href={`/avaliar/${id}?papel=${papel === "contratante" ? "profissional" : "contratante"}`} className={estiloBotao}>
              Avaliar agora
            </Link>
            <Link href="/" className={estiloBotaoClaro}>Avaliar depois</Link>
          </div>
        </>
      )}
      {resposta === "ainda" && (
        <>
          <h2 className="text-2xl font-extrabold">Combinado</h2>
          <p className="mt-2 text-sm text-grafite/60">Perguntamos de novo em 3 dias.</p>
        </>
      )}
      {resposta === "nao" && (
        <>
          <h2 className="text-2xl font-extrabold">Obrigado por avisar</h2>
          <p className="mt-2 text-sm text-grafite/60">Quer ver outras opções perto de você?</p>
          <Link href="/buscar" className={`${estiloBotao} mt-5`}>Ver outros profissionais</Link>
        </>
      )}
    </Cartao>
  );
}
