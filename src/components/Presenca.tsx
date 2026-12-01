"use client";

import Link from "next/link";
import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { DiaServico } from "./DiaServico";
import { Cartao, estiloBotao, estiloBotaoClaro } from "./ui";

type Props = {
  id: string;
  token: string | null;
  papel: "contratante" | "profissional";
  nome: string;
  dataServico: string | null;
  presenca: "vou" | "nao_vou" | null;
  compareceu: boolean | null;
  /** Anúncio do profissional (para o "Chamar de novo"). Null quando o contato veio de uma vaga. */
  perfilId?: string | null;
  /** O dia do serviço já chegou (pode responder se compareceu). */
  jaChegou: boolean;
};

const dataBr = (d: string) => d.split("-").reverse().join("/");

/** Véspera e depois do serviço: o profissional confirma se vai; o contratante diz se ele compareceu. */
export function Presenca({ id, token, papel, nome, dataServico, presenca: p0, compareceu: c0, perfilId, jaChegou }: Props) {
  const [presenca, setPresenca] = useState(p0);
  const [compareceu, setCompareceu] = useState(c0);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function mandar(corpo: Record<string, unknown>, depois: () => void) {
    setEnviando(true);
    setErro("");
    const r = await enviar(`/api/pedidos/${id}/servico`, { ...corpo, ...(token ? { token } : {}) });
    setEnviando(false);
    if (r.ok) depois();
    else setErro(r.erro);
  }

  if (!dataServico)
    return (
      <Cartao className="mx-auto max-w-md text-center">
        <h2 className="text-2xl font-extrabold">Qual o dia do serviço?</h2>
        <p className="mt-2 text-sm text-grafite/60">Com o dia marcado, a gente lembra os dois na véspera.</p>
        <div className="mt-4">
          <DiaServico id={id} token={token} />
        </div>
      </Cartao>
    );

  return (
    <Cartao className="mx-auto max-w-md text-center">
      <p className="text-sm font-semibold text-grafite/60">Serviço em {dataBr(dataServico)}</p>
      {papel === "profissional" ? (
        presenca ? (
          <>
            <h2 className="mt-1 text-2xl font-extrabold">{presenca === "vou" ? "Presença confirmada ✓" : "Avisamos o cliente"}</h2>
            <p className="mt-2 text-sm text-grafite/60">
              {presenca === "vou" ? "Obrigado! Quem cumpre o combinado ganha o selo de comparecimento no perfil." : "Obrigado por avisar com antecedência. Isso conta a seu favor."}
            </p>
            <button type="button" disabled={enviando} onClick={() => mandar({ acao: "presenca", presenca: presenca === "vou" ? "nao_vou" : "vou" }, () => setPresenca(presenca === "vou" ? "nao_vou" : "vou"))} className="mt-4 text-sm underline">
              Mudar resposta
            </button>
          </>
        ) : (
          <>
            <h2 className="mt-1 text-2xl font-extrabold">Você vai ao serviço com {nome}?</h2>
            <p className="mt-2 text-sm text-grafite/60">O cliente vê a sua confirmação.</p>
            <div className="mt-6 grid gap-2">
              <button disabled={enviando} onClick={() => mandar({ acao: "presenca", presenca: "vou" }, () => setPresenca("vou"))} className={estiloBotao}>Sim, eu vou</button>
              <button disabled={enviando} onClick={() => mandar({ acao: "presenca", presenca: "nao_vou" }, () => setPresenca("nao_vou"))} className={estiloBotaoClaro}>Não vou poder ir</button>
            </div>
          </>
        )
      ) : (
        <>
          <h2 className="mt-1 text-2xl font-extrabold">
            {presenca === "vou" ? `${nome} confirmou presença ✓` : presenca === "nao_vou" ? `${nome} avisou que não vai poder ir` : `${nome} ainda não confirmou`}
          </h2>
          {presenca === "nao_vou" && <Link href="/buscar" className={`${estiloBotao} mt-4`}>Ver outros profissionais</Link>}
          {jaChegou && presenca !== "nao_vou" && (
            <div className="mt-6 border-t border-black/10 pt-5">
              {compareceu === null ? (
                <>
                  <p className="font-bold">O profissional compareceu?</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button disabled={enviando} onClick={() => mandar({ acao: "compareceu", compareceu: true }, () => setCompareceu(true))} className={estiloBotao}>Sim</button>
                    <button disabled={enviando} onClick={() => mandar({ acao: "compareceu", compareceu: false }, () => setCompareceu(false))} className={estiloBotaoClaro}>Não</button>
                  </div>
                </>
              ) : compareceu ? (
                <>
                  <p className="font-bold">Obrigado! Agora conte como foi.</p>
                  <Link href={`/avaliar/${id}${token ? `?t=${token}` : ""}`} className={`${estiloBotao} mt-3`}>Avaliar</Link>
                  {perfilId && (
                    <Link href={`/profissional/${perfilId}`} className={`${estiloBotaoClaro} mt-2 w-full`}>Chamar de novo</Link>
                  )}
                  <p className="mt-2 text-xs text-grafite/50">O contato também fica em “Salvos”, para chamar de novo quando precisar.</p>
                </>
              ) : (
                <>
                  <p className="font-bold">Sentimos muito. Obrigado por contar.</p>
                  <p className="mt-1 text-sm text-grafite/60">Isso aparece no perfil dele como comparecimento e ajuda outros vizinhos.</p>
                  <Link href="/buscar" className={`${estiloBotao} mt-3`}>Ver outros profissionais</Link>
                  <Link href={`/avaliar/${id}${token ? `?t=${token}` : ""}`} className="mt-3 block text-sm underline">Avaliar mesmo assim</Link>
                </>
              )}
            </div>
          )}
        </>
      )}
      {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
    </Cartao>
  );
}
