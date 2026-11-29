"use client";

import Link from "next/link";
import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { DiaServico } from "./DiaServico";
import { Cartao, estiloBotao, estiloBotaoClaro } from "./ui";

export function Fechou({ id, nome, papel, token }: { id: string; nome: string; papel: "contratante" | "profissional"; token?: string | null }) {
  const [resposta, setResposta] = useState<"sim" | "nao" | "ainda" | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const outro = papel === "contratante" ? nome : "o cliente";

  async function responder(r: "sim" | "nao" | "ainda") {
    setEnviando(true);
    setErro("");
    const resposta = r === "sim" ? "fechou" : r === "ainda" ? "ainda_nao" : "nao_fechou";
    const res = await enviar(`/api/pedidos/${id}/fechou`, { resposta, ...(token ? { token } : {}) });
    setEnviando(false);
    if (res.ok) setResposta(r);
    else setErro(res.erro);
  }

  return (
    <Cartao className="mx-auto max-w-md text-center">
      {!resposta && (
        <>
          <p className="text-sm font-semibold text-grafite/60">Pergunta rápida</p>
          <h2 className="mt-1 text-2xl font-extrabold">Fechou o serviço com {outro}?</h2>
          <p className="mt-2 text-sm text-grafite/60">
            Sua resposta não aparece para ninguém. Quem confirma que fechou pode avaliar; a avaliação só aparece quando os dois avaliam ou depois de 14 dias.
          </p>
          <div className="mt-6 grid gap-2">
            <button disabled={enviando} onClick={() => responder("sim")} className={estiloBotao}>Sim, fechou</button>
            <button disabled={enviando} onClick={() => responder("ainda")} className={estiloBotaoClaro}>Ainda não, mas vai fechar</button>
            <button disabled={enviando} onClick={() => responder("nao")} className={estiloBotaoClaro}>Não fechou</button>
          </div>
          {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
        </>
      )}
      {resposta === "sim" && (
        <>
          <p className="text-4xl" aria-hidden="true">🤝</p>
          <h2 className="mt-2 text-2xl font-extrabold">Que bom!</h2>
          <p className="mt-2 text-sm text-grafite/60">Depois do serviço, conte como foi. Isso ajuda os vizinhos a escolher.</p>
          <div className="mt-5">
            <DiaServico id={id} token={token} />
          </div>
          <div className="mt-6 grid gap-2">
            <Link href={`/avaliar/${id}${token ? `?t=${token}` : ""}`} className={estiloBotao}>
              Avaliar agora
            </Link>
            <Link href="/" className={estiloBotaoClaro}>Avaliar depois</Link>
          </div>
        </>
      )}
      {resposta === "ainda" && (
        <>
          <h2 className="text-2xl font-extrabold">Combinado</h2>
          <p className="mt-2 text-sm text-grafite/60">Quando fechar, volte por este mesmo link para contar e avaliar.</p>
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
