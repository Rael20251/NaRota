"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { Cartao } from "./ui";
import type { HabilitacaoFila } from "@/lib/repo";
import { LINK_VALIDAR_PF } from "@/lib/regras";

type Estado = "pendente" | "aprovado" | "oculto";
type Item = { id: string; tipo: string; titulo: string; detalhe: string; estado: Estado; imagem?: string; codigo?: string; habilitacao?: HabilitacaoFila };
export type ItemFila = { id: string; tipo: "perfil" | "vaga" | "avaliacao" | "denuncia" | "motorista" | "foto"; titulo: string; detalhe: string; imagem?: string; codigo?: string; habilitacao?: HabilitacaoFila };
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
      {/* Uma linha só: o resumo grande fica no topo do painel. */}
      <p className="text-sm text-grafite/60">
        <b className="text-grafite">{pendentes}</b> pendentes · <b className="text-grafite">{numeros?.perfis ?? 6}</b> perfis no ar ·{" "}
        <b className="text-grafite">{numeros?.vagas ?? 4}</b> vagas abertas · <b className="text-grafite">{numeros?.contatosSemana ?? 14}</b> contatos na semana
      </p>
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
                  {i.habilitacao && i.estado === "pendente" && (
                    <Habilitacao
                      h={i.habilitacao}
                      conferir={async (oQue) => {
                        setErro("");
                        const r = real ? await enviar("/api/admin/habilitacao", { perfilId: i.id, oQue }) : { ok: true as const };
                        if (!r.ok) return setErro(r.erro);
                        setItens((atual) =>
                          atual.map((x) =>
                            x.id === i.id && x.habilitacao
                              ? {
                                  ...x,
                                  habilitacao:
                                    oQue === "registro"
                                      ? { ...x.habilitacao, registroConferido: true }
                                      : { ...x.habilitacao, antecedentesConferidos: true, certidaoPf: null, certidaoEstadual: null },
                                }
                              : x,
                          ),
                        );
                      }}
                    />
                  )}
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

/** Registro no conselho, certidões e palavras de atenção de um anúncio, com os botões de conferência. */
function Habilitacao({ h, conferir }: { h: HabilitacaoFila; conferir: (oQue: "registro" | "antecedentes") => void }) {
  const botao = "rounded-full bg-grafite px-3 py-1 text-xs font-bold text-limao";
  if (!h.conselhos && !h.antecedentes && !h.atencao.length && !h.outros && !h.assistenteMei) return null;
  return (
    <div className="mt-2 space-y-1.5 rounded-xl bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
      {h.atencao.length > 0 && <p><b>Atenção:</b> fala em {h.atencao.join(", ")}. Leia o anúncio com cuidado.</p>}
      {h.outros && <p><b>“Outros serviços”:</b> confira se não é profissão com registro ou proibida.</p>}
      {h.assistenteMei && <p><b>Ajuda com MEI</b> (disse que não é contador): confira se o texto não diz que é.</p>}
      {h.conselhos && (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <b>Registro ({h.conselhos.join(" ou ")}):</b> {h.registro ?? "não informado"}
          </span>
          {h.registroConferido ? (
            <span className="font-semibold text-verde">conferido ✓</span>
          ) : (
            h.registro && (
              <>
                {h.consultar && (
                  <a href={h.consultar} target="_blank" rel="noopener noreferrer" className="underline">consultar no conselho</a>
                )}
                <button type="button" onClick={() => conferir("registro")} className={botao}>Registro conferido</button>
              </>
            )
          )}
        </div>
      )}
      {h.antecedentes && (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <b>Antecedentes:</b>{" "}
            {h.antecedentesConferidos
              ? ""
              : h.certidaoPf || h.certidaoEstadual
                ? `PF ${h.certidaoPf ?? "—"} · Justiça estadual ${h.certidaoEstadual ?? "—"}`
                : "não mandou (peça pelo WhatsApp)"}
          </span>
          {h.antecedentesConferidos ? (
            <span className="font-semibold text-verde">conferidos ✓</span>
          ) : (
            <>
              <a href={LINK_VALIDAR_PF} target="_blank" rel="noopener noreferrer" className="underline">validar certidão da PF</a>
              <button type="button" onClick={() => conferir("antecedentes")} className={botao}>Antecedentes conferidos</button>
            </>
          )}
          <span className="w-full text-xs text-grafite/60">Também precisa da identidade conferida (nível 2). Os códigos são apagados ao conferir.</span>
        </div>
      )}
    </div>
  );
}
