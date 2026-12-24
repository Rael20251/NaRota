"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import type { ContaBloqueada } from "@/lib/moderacao";
import { Cartao } from "./ui";

/** Contas que a equipe bloqueou, para poder voltar atrás. */
export function ContasBloqueadas({ contas }: { contas: ContaBloqueada[] }) {
  const [lista, setLista] = useState(contas);
  const [erro, setErro] = useState("");
  if (!lista.length) return null;
  async function desbloquear(id: string) {
    setErro("");
    const r = await enviar("/api/admin/conta", { usuarioId: id, bloquear: false });
    if (!r.ok) return setErro(r.erro);
    setLista((l) => l.filter((c) => c.id !== id));
  }
  return (
    <Cartao>
      <h2 className="titulo-cartao">Contas bloqueadas</h2>
      <p className="mt-1 text-sm text-grafite/60">Ao desbloquear, os anúncios da pessoa voltam para a fila antes de aparecer de novo.</p>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
      <ul className="mt-3 space-y-2">
        {lista.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-nevoa p-3 text-sm">
            <div className="min-w-0 break-words">
              <p className="font-bold">{c.nome}{c.email && <span className="font-normal text-grafite/60"> · {c.email}</span>}</p>
              <p className="text-grafite/60">{new Date(c.em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {c.motivo}</p>
            </div>
            <button type="button" onClick={() => desbloquear(c.id)} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha">Desbloquear</button>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
