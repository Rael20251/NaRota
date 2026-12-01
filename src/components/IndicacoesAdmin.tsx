"use client";

import { useState } from "react";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { enviar } from "@/lib/enviar";
import { Cartao } from "./ui";

export type IndicacaoAberta = { id: string; nome: string; telefone: string; categoria: string; regiao: string | null; motivo: string | null; quemIndicou: string; em: string };

/** Profissionais indicados por clientes, para a equipe convidar pelo WhatsApp. */
export function IndicacoesAdmin({ indicacoes, site }: { indicacoes: IndicacaoAberta[]; site: string }) {
  const [lista, setLista] = useState(indicacoes);
  const [erro, setErro] = useState("");
  async function convidado(id: string) {
    setErro("");
    const r = await enviar("/api/admin/indicacoes", { id });
    if (!r.ok) return setErro(r.erro);
    setLista((l) => l.filter((i) => i.id !== id));
  }
  return (
    <Cartao>
      <h2 className="text-xl font-extrabold">Profissionais indicados {lista.length > 0 && <span className="ml-1 rounded-full bg-limao px-2 py-0.5 text-sm">{lista.length}</span>}</h2>
      <p className="text-sm text-grafite/60">Clientes indicaram estes profissionais. Convide pelo WhatsApp e conte quem indicou.</p>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
      {!lista.length ? (
        <p className="mt-3 text-sm text-grafite/60">Nenhuma indicação esperando convite.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {lista.map((i) => {
            const msg = `Oi, ${i.nome.split(" ")[0]}! Aqui é do NaRota, um site de profissionais do DF. ${i.quemIndicou.split(" ")[0]} indicou você como ${nomeCategoria(i.categoria).toLowerCase()} de confiança! Anunciar é grátis, o cliente te chama direto no WhatsApp e não ficamos com parte do seu serviço. Leva 5 minutos: ${site}/ofereco`;
            return (
              <li key={i.id} className="rounded-2xl bg-nevoa p-3">
                <p className="font-bold">
                  {i.nome} · {nomeCategoria(i.categoria)}
                  {i.regiao ? ` · ${nomeRegiao(i.regiao)}` : ""}
                </p>
                <p className="text-sm text-grafite/60">
                  Indicado por {i.quemIndicou} em {new Date(i.em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                </p>
                {i.motivo && <p className="mt-1 text-sm">“{i.motivo}”</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <a href={`https://wa.me/${i.telefone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-limao px-4 py-2 text-sm font-bold">
                    Convidar no WhatsApp
                  </a>
                  <button type="button" onClick={() => convidado(i.id)} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha">
                    Já convidei
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Cartao>
  );
}
