"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { Cartao } from "./ui";

type Estado = "pendente" | "aprovado" | "oculto";
type Item = { id: string; tipo: string; titulo: string; detalhe: string; estado: Estado; imagem?: string; codigo?: string };
export type ItemFila = { id: string; tipo: "perfil" | "vaga" | "avaliacao" | "denuncia" | "motorista" | "foto"; titulo: string; detalhe: string; imagem?: string; codigo?: string };
export type Numeros = { perfis: number; vagas: number; contatosSemana: number };

const nomeTipo = { perfil: "Perfil novo", vaga: "Vaga nova", avaliacao: "Avaliação", denuncia: "Denúncia", motorista: "Motorista parceiro", foto: "Foto nova" } as const;
const tipoApi: Record<string, ItemFila["tipo"] | undefined> = { "Perfil novo": "perfil", "Vaga nova": "vaga", "Avaliação": "avaliacao", "Denúncia": "denuncia", "Motorista parceiro": "motorista", "Foto nova": "foto" };

const inicial: Item[] = [
  { id: "a1", tipo: "Perfil novo", titulo: "Joana R. · Diarista", detalhe: "Asa Sul e Asa Norte · telefone confirmado", estado: "pendente" },
  { id: "a2", tipo: "Perfil novo", titulo: "Rafael T. · Garçom", detalhe: "Águas Claras · sem documento", estado: "pendente" },
  { id: "a3", tipo: "Vaga nova", titulo: "Ajudante de obra · Taguatinga", detalhe: "R$ 120 por dia · obra particular", estado: "pendente" },
  { id: "a4", tipo: "Denúncia", titulo: "Vaga “Trabalhe em casa R$ 500/dia”", detalhe: "Motivo: pede dinheiro adiantado (3 denúncias)", estado: "pendente" },
  { id: "a5", tipo: "Documento", titulo: "Seu Antônio · selfie + RG", detalhe: "Conferir para nível 2", estado: "pendente" },
];

/** Sem `fila`, mostra a fila de demonstração e nada é salvo. */
export function Admin({ fila, numeros }: { fila?: ItemFila[]; numeros?: Numeros }) {
  const real = !!fila;
  const comeco: Item[] = fila ? fila.map((i) => ({ ...i, tipo: nomeTipo[i.tipo], estado: "pendente" })) : inicial;
  const [itens, setItens] = useState(comeco);
  const [filtro, setFiltro] = useState("Todos");
  const [erro, setErro] = useState("");
  // Código do motorista editável antes de aprovar (um curto, como RAEL, é mais fácil de falar e de imprimir).
  const [codigos, setCodigos] = useState<Record<string, string>>({});
  const tipos = ["Todos", ...Array.from(new Set(comeco.map((i) => i.tipo)))];
  async function marcar(id: string, estado: Estado) {
    const item = itens.find((i) => i.id === id);
    const tipo = item && tipoApi[item.tipo];
    if (real && tipo) {
      setErro("");
      // Denúncia: "Ocultar anúncio" oculta o perfil ou a vaga e encerra; "Arquivar" só encerra.
      const codigo = tipo === "motorista" && estado === "aprovado" && codigos[id] && codigos[id] !== item.codigo ? codigos[id] : undefined;
      const r = await enviar("/api/admin/moderar", { tipo, id, aprovar: estado === "aprovado", codigo });
      if (!r.ok) return setErro(r.erro);
    }
    setItens((atual) => atual.map((i) => (i.id === id ? { ...i, estado } : i)));
  }
  const pendentes = itens.filter((i) => i.estado === "pendente").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ["Pendentes", pendentes],
          ["Perfis publicados", numeros?.perfis ?? 6],
          ["Vagas abertas", numeros?.vagas ?? 4],
          ["Contatos na semana", numeros?.contatosSemana ?? 14],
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
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${filtro === t ? "bg-grafite text-limao" : "bg-white ring-1 ring-linha"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
      {real && !itens.length && <Cartao className="text-center text-grafite/60">Nada para revisar agora.</Cartao>}
      <ul className="space-y-3">
        {itens
          .filter((i) => filtro === "Todos" || i.tipo === filtro)
          .map((i) => (
            <li key={i.id}>
              <Cartao className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  {i.imagem && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <a href={i.imagem} target="_blank" rel="noopener noreferrer"><img src={i.imagem} alt="" className="h-24 w-24 shrink-0 rounded-xl object-cover" /></a>
                  )}
                  <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-grafite/50">{i.tipo}</p>
                  <p className="font-bold">{i.titulo}</p>
                  <p className="text-sm text-grafite/60">{i.detalhe}</p>
                  {i.codigo && i.estado === "pendente" && (
                    <label className="mt-2 flex items-center gap-2 text-sm">
                      <span className="font-semibold">Código no adesivo:</span>
                      <input
                        value={codigos[i.id] ?? i.codigo}
                        onChange={(e) => setCodigos({ ...codigos, [i.id]: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) })}
                        className="w-32 rounded-lg bg-nevoa px-2 py-1 font-mono uppercase ring-1 ring-linha"
                        aria-label="Código do motorista"
                      />
                    </label>
                  )}
                  </div>
                </div>
                {i.estado === "pendente" ? (
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => marcar(i.id, "aprovado")} className="rounded-full bg-limao px-4 py-2 text-sm font-bold">
                      {i.tipo === "Denúncia" ? "Ocultar anúncio" : "Aprovar"}
                    </button>
                    <button onClick={() => marcar(i.id, "oculto")} className="rounded-full bg-nevoa px-4 py-2 text-sm font-bold">
                      {i.tipo === "Denúncia" ? "Arquivar" : "Recusar"}
                    </button>
                  </div>
                ) : (
                  <span className="shrink-0 rounded-full bg-nevoa px-3 py-1.5 text-sm font-semibold">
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
