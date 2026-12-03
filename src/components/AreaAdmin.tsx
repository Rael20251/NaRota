"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { Cartao } from "./ui";

type Conta = { id: string; nome: string; email: string | null };
export type BloqueioAreaTela = { id: number; acao: string; lugar: string; em: string; conta: (Conta & { liberado: boolean }) | null };

const ACOES: Record<string, string> = {
  anuncio: "publicar anúncio",
  vaga: "publicar vaga",
  contato: "ver WhatsApp de profissional",
  orcamento: "pedir orçamento",
  lembrete: "deixar telefone",
};

/** Tentativas barradas por estar fora do DF e Entorno, e as contas liberadas por engano. */
export function AreaAdmin({ bloqueios, liberadas, travaLigada }: { bloqueios: BloqueioAreaTela[]; liberadas: Conta[]; travaLigada: boolean }) {
  const [lib, setLib] = useState(liberadas);
  const [erro, setErro] = useState("");
  async function mudar(conta: Conta, liberado: boolean) {
    setErro("");
    const r = await enviar("/api/admin/area", { usuarioId: conta.id, liberado });
    if (!r.ok) return setErro(r.erro);
    setLib((l) => (liberado ? [...l.filter((x) => x.id !== conta.id), conta] : l.filter((x) => x.id !== conta.id)));
  }
  const liberada = (id: string) => lib.some((x) => x.id === id);
  return (
    <div className="space-y-4">
      <Cartao>
        <h2 className="titulo-cartao">Fora da área</h2>
        <p className="text-sm text-grafite/60">
          Quem acessa de fora do DF e de Goiás (ou de fora do Brasil) pode ver o site e entrar na conta, mas não publica, não pede orçamento e não vê o WhatsApp de ninguém.
          A localização vem do IP e às vezes erra (4G, VPN): se a pessoa estiver aqui, libere a conta dela.
        </p>
        {!travaLigada && <p className="mt-2 rounded-xl bg-limao-claro p-2 text-sm font-semibold">A trava está desligada (TRAVA_AREA=desligada na Vercel).</p>}
        {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
      </Cartao>

      <Cartao>
        <h3 className="titulo-cartao">Tentativas barradas (30 dias) {bloqueios.length > 0 && <span className="ml-1 rounded-full bg-limao px-2 py-0.5 text-sm">{bloqueios.length}</span>}</h3>
        {!bloqueios.length ? (
          <p className="mt-2 text-sm text-grafite/60">Ninguém foi barrado.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {bloqueios.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-nevoa p-3 text-sm">
                <div>
                  <p className="font-bold">
                    {b.lugar} · tentou {ACOES[b.acao] ?? b.acao}
                  </p>
                  <p className="text-grafite/60">
                    {new Date(b.em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}
                    {" · "}
                    {b.conta ? `${b.conta.nome}${b.conta.email ? ` (${b.conta.email})` : ""}` : "sem conta"}
                  </p>
                </div>
                {b.conta &&
                  (liberada(b.conta.id) ? (
                    <span className="rounded-full bg-limao-claro px-3 py-1 text-xs font-bold text-verde">Liberada</span>
                  ) : (
                    <button type="button" onClick={() => mudar(b.conta!, true)} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha">
                      Liberar conta
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <Cartao>
        <h3 className="titulo-cartao">Contas liberadas</h3>
        {!lib.length ? (
          <p className="mt-2 text-sm text-grafite/60">Nenhuma conta liberada.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {lib.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-nevoa p-3 text-sm">
                <span className="font-bold">
                  {c.nome}
                  {c.email && <span className="font-normal text-grafite/60"> · {c.email}</span>}
                </span>
                <button type="button" onClick={() => mudar(c, false)} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha">
                  Tirar liberação
                </button>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}
