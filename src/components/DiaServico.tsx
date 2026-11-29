"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { estiloCampo } from "./ui";

/** Pergunta o dia combinado. Com ele, o NaRota manda a confirmação na véspera. */
export function DiaServico({ id, token, inicial }: { id: string; token?: string | null; inicial?: string | null }) {
  const [dia, setDia] = useState(inicial ?? "");
  const [estado, setEstado] = useState<"aberto" | "salvando" | "ok">(inicial ? "ok" : "aberto");
  const [erro, setErro] = useState("");
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!dia) return;
    setEstado("salvando");
    setErro("");
    const r = await enviar(`/api/pedidos/${id}/servico`, { acao: "data", data: dia, ...(token ? { token } : {}) });
    if (r.ok) setEstado("ok");
    else {
      setEstado("aberto");
      setErro(r.erro);
    }
  }
  if (estado === "ok")
    return (
      <p className="rounded-xl bg-black/5 p-3 text-sm">
        Dia do serviço: <b>{dia.split("-").reverse().join("/")}</b>. Na véspera, a gente lembra os dois.{" "}
        <button type="button" onClick={() => setEstado("aberto")} className="underline">Mudar</button>
      </p>
    );
  return (
    <form onSubmit={salvar} className="rounded-xl bg-black/5 p-3 text-left text-sm">
      <label htmlFor={`dia-${id}`} className="font-semibold">Qual o dia do serviço? (opcional)</label>
      <p className="text-grafite/60">Na véspera, a gente lembra os dois e confirma a presença.</p>
      <div className="mt-2 flex gap-2">
        <input id={`dia-${id}`} type="date" value={dia} onChange={(e) => setDia(e.target.value)} className={`${estiloCampo} min-w-0 flex-1`} />
        <button disabled={!dia || estado === "salvando"} className="rounded-xl bg-grafite px-4 font-bold text-white disabled:opacity-50">Salvar</button>
      </div>
      {erro && <p role="alert" className="mt-2 font-semibold text-red-700">{erro}</p>}
    </form>
  );
}
