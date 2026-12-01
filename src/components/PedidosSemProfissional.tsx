"use client";

import { useState } from "react";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { enviar } from "@/lib/enviar";
import { Cartao } from "./ui";

export type PedidoSemProfissional = { id: string; nome: string; telefone: string; categoria: string; regiao: string; descricao: string; quando: string | null; em: string };

/** Modo concierge: pedidos de orçamento sem profissional na região, para a equipe atender à mão. */
export function PedidosSemProfissional({ pedidos }: { pedidos: PedidoSemProfissional[] }) {
  const [lista, setLista] = useState(pedidos);
  const [erro, setErro] = useState("");
  async function atendido(id: string) {
    setErro("");
    const r = await enviar("/api/admin/orcamentos", { id });
    if (!r.ok) return setErro(r.erro);
    setLista((l) => l.filter((p) => p.id !== id));
  }
  return (
    <Cartao>
      <h2 className="text-xl font-extrabold">Pedidos sem profissional {lista.length > 0 && <span className="ml-1 rounded-full bg-limao px-2 py-0.5 text-sm">{lista.length}</span>}</h2>
      <p className="text-sm text-grafite/60">Gente que pediu orçamento onde ainda não há ninguém publicado. Ache um profissional e chame a pessoa no WhatsApp.</p>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
      {!lista.length ? (
        <p className="mt-3 text-sm text-grafite/60">Nenhum pedido esperando.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {lista.map((p) => {
            const primeiro = p.nome.split(" ")[0];
            const msg = `Oi, ${primeiro}! Aqui é do NaRota. Vi seu pedido de ${nomeCategoria(p.categoria).toLowerCase()} em ${nomeRegiao(p.regiao)}. Estou procurando alguém de confiança para você.`;
            return (
              <li key={p.id} className="rounded-2xl bg-nevoa p-3">
                <p className="font-bold">
                  {nomeCategoria(p.categoria)} · {nomeRegiao(p.regiao)}
                </p>
                <p className="text-sm text-grafite/60">
                  {p.nome} · {new Date(p.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}
                  {p.quando ? ` · para ${p.quando}` : ""}
                </p>
                <p className="mt-1 text-sm">“{p.descricao}”</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <a href={`https://wa.me/${p.telefone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-limao px-4 py-2 text-sm font-bold">
                    Chamar no WhatsApp
                  </a>
                  <button type="button" onClick={() => atendido(p.id)} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha">
                    Já atendi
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
