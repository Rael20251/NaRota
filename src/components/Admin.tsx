"use client";

import { useState } from "react";
import { Cartao } from "./ui";

type Item = { id: string; tipo: string; titulo: string; detalhe: string; estado: "pendente" | "aprovado" | "oculto" };

const inicial: Item[] = [
  { id: "a1", tipo: "Perfil novo", titulo: "Joana R. · Diarista", detalhe: "Asa Sul e Asa Norte · telefone confirmado", estado: "pendente" },
  { id: "a2", tipo: "Perfil novo", titulo: "Rafael T. · Garçom", detalhe: "Águas Claras · sem documento", estado: "pendente" },
  { id: "a3", tipo: "Vaga nova", titulo: "Ajudante de obra · Taguatinga", detalhe: "R$ 120 por dia · obra particular", estado: "pendente" },
  { id: "a4", tipo: "Denúncia", titulo: "Vaga “Trabalhe em casa R$ 500/dia”", detalhe: "Motivo: pede dinheiro adiantado (3 denúncias)", estado: "pendente" },
  { id: "a5", tipo: "Documento", titulo: "Seu Antônio · selfie + RG", detalhe: "Conferir para nível 2", estado: "pendente" },
];

export function Admin() {
  const [itens, setItens] = useState(inicial);
  const [filtro, setFiltro] = useState("Todos");
  const tipos = ["Todos", ...Array.from(new Set(inicial.map((i) => i.tipo)))];
  const marcar = (id: string, estado: Item["estado"]) => setItens(itens.map((i) => (i.id === id ? { ...i, estado } : i)));
  const pendentes = itens.filter((i) => i.estado === "pendente").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ["Pendentes", pendentes],
          ["Perfis publicados", 6],
          ["Vagas abertas", 4],
          ["Contatos na semana", 14],
        ] as const).map(([t, v]) => (
          <Cartao key={t} className="text-center">
            <p className="text-3xl font-extrabold">{v}</p>
            <p className="text-sm text-grafite/60">{t}</p>
          </Cartao>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {tipos.map((t) => (
          <button
            key={t}
            onClick={() => setFiltro(t)}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${filtro === t ? "bg-grafite text-limao" : "bg-white ring-1 ring-black/10"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <ul className="space-y-3">
        {itens
          .filter((i) => filtro === "Todos" || i.tipo === filtro)
          .map((i) => (
            <li key={i.id}>
              <Cartao className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-grafite/50">{i.tipo}</p>
                  <p className="font-bold">{i.titulo}</p>
                  <p className="text-sm text-grafite/60">{i.detalhe}</p>
                </div>
                {i.estado === "pendente" ? (
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => marcar(i.id, "aprovado")} className="rounded-full bg-limao px-4 py-2 text-sm font-bold">
                      {i.tipo === "Denúncia" ? "Ocultar anúncio" : "Aprovar"}
                    </button>
                    <button onClick={() => marcar(i.id, "oculto")} className="rounded-full bg-black/5 px-4 py-2 text-sm font-bold">
                      {i.tipo === "Denúncia" ? "Arquivar" : "Recusar"}
                    </button>
                  </div>
                ) : (
                  <span className="shrink-0 rounded-full bg-black/5 px-3 py-1.5 text-sm font-semibold">
                    {i.estado === "aprovado" ? "Feito ✓" : "Recusado"}
                  </span>
                )}
              </Cartao>
            </li>
          ))}
      </ul>
    </div>
  );
}
