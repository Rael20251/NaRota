"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Moon, Plus, Sun, Sunset, Trash2 } from "lucide-react";
import type { Turno } from "@/lib/dados";
import { nomeTurno } from "@/lib/agendaTexto";
import { enviar } from "@/lib/enviar";
import { Gaveta } from "./Gaveta";
import { Cartao, estiloBotao, estiloCampo } from "./ui";

export type ItemAgendaTela = {
  id: string;
  dia: string;
  turno: Turno;
  hora: string | null;
  cliente: string | null;
  local: string | null;
  observacao: string | null;
};

const iconeTurno = { manha: Sun, tarde: Sunset, noite: Moon } as const;
const corTurno = { manha: "bg-[#FFF4CC] text-[#8A6A00]", tarde: "bg-[#FFE1D9] text-[#9A3B1F]", noite: "bg-[#E3E6F5] text-[#2E3A7A]" } as const;
const semana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Datas no fuso de Brasília, como texto AAAA-MM-DD. */
function hoje() {
  return new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
}
function somar(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function rotuloDia(dia: string, hojeStr: string) {
  if (dia === hojeStr) return "Hoje";
  if (dia === somar(hojeStr, 1)) return "Amanhã";
  const d = new Date(`${dia}T12:00:00Z`);
  return `${semana[d.getUTCDay()]}, ${d.getUTCDate()} de ${meses[d.getUTCMonth()]}`;
}

const ordem: Record<Turno, number> = { manha: 0, tarde: 1, noite: 2 };

/**
 * Agenda do profissional: compromissos por dia e turno, para não esquecer.
 * Só o dono vê. Com os avisos ligados, chega um lembrete na véspera.
 */
export function Agenda({ itens: iniciais, demonstracao, lembrete }: { itens: ItemAgendaTela[]; demonstracao?: boolean; lembrete?: boolean }) {
  const [itens, setItens] = useState(iniciais);
  const [aberta, setAberta] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const hojeStr = hoje();
  const [novo, setNovo] = useState({ dia: somar(hojeStr, 1), turno: "manha" as Turno, hora: "", cliente: "", local: "", observacao: "" });

  const proximos7 = useMemo(() => Array.from({ length: 7 }, (_, i) => somar(hojeStr, i)), [hojeStr]);
  const porDia = useMemo(() => {
    const m = new Map<string, ItemAgendaTela[]>();
    [...itens]
      .filter((i) => i.dia >= hojeStr)
      .sort((a, b) => a.dia.localeCompare(b.dia) || ordem[a.turno] - ordem[b.turno] || (a.hora ?? "99").localeCompare(b.hora ?? "99"))
      .forEach((i) => m.set(i.dia, [...(m.get(i.dia) ?? []), i]));
    return [...m.entries()];
  }, [itens, hojeStr]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSalvando(true);
    const corpo = { ...novo, hora: novo.hora || null };
    const r = await enviar<{ item: ItemAgendaTela }>("/api/conta/agenda", corpo);
    setSalvando(false);
    if (!r.ok) return setErro(r.erro);
    setItens((x) => [...x, r.dados.item]);
    setAberta(false);
    setNovo((n) => ({ ...n, hora: "", cliente: "", local: "", observacao: "" }));
  }

  async function apagar(id: string) {
    if (!id.startsWith("demo")) {
      const r = await enviar("/api/conta/agenda", { id }, "DELETE");
      if (!r.ok) return setErro(r.erro);
    }
    setItens((x) => x.filter((i) => i.id !== id));
  }

  return (
    <Cartao>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 titulo-cartao">
            <CalendarDays aria-hidden="true" className="h-5 w-5 text-verde" /> Minha agenda
          </h2>
          <p className="text-sm text-grafite/60">
            Anote seus serviços para não esquecer.{lembrete ? " Na véspera, a gente te lembra." : ""} Só você vê.
          </p>
        </div>
        <button type="button" onClick={() => setAberta(true)} className="toque inline-flex shrink-0 items-center gap-1 rounded-full bg-limao px-4 py-2 text-sm font-bold">
          <Plus aria-hidden="true" className="h-4 w-4" /> Anotar
        </button>
      </div>

      {/* Os próximos 7 dias, com bolinhas para cada turno ocupado. */}
      <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Próximos 7 dias">
        {proximos7.map((d) => {
          const doDia = itens.filter((i) => i.dia === d);
          const data = new Date(`${d}T12:00:00Z`);
          return (
            <div key={d} className={`flex flex-col items-center rounded-2xl py-2 ${d === hojeStr ? "bg-grafite text-white" : "bg-nevoa"}`}>
              <span className={`text-[11px] font-semibold ${d === hojeStr ? "text-white/70" : "text-grafite/60"}`}>{semana[data.getUTCDay()]}</span>
              <span className="font-titulo text-lg font-extrabold leading-tight">{data.getUTCDate()}</span>
              <span className="mt-1 flex h-2 gap-0.5" role="img" aria-label={doDia.length === 1 ? "1 compromisso" : `${doDia.length} compromissos`}>
                {(["manha", "tarde", "noite"] as Turno[]).map((t) =>
                  doDia.some((i) => i.turno === t) ? <span key={t} className={`h-1.5 w-1.5 rounded-full ${d === hojeStr ? "bg-limao" : "bg-verde"}`} /> : null,
                )}
              </span>
            </div>
          );
        })}
      </div>

      {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}

      {porDia.length ? (
        <ol className="mt-4 space-y-4">
          {porDia.map(([dia, lista]) => (
            <li key={dia}>
              <p className="text-xs font-bold uppercase tracking-wider text-grafite/60">{rotuloDia(dia, hojeStr)}</p>
              <ul className="mt-2 space-y-2">
                {lista.map((i) => {
                  const Icone = iconeTurno[i.turno];
                  return (
                    <li key={i.id} className="flex items-start gap-3 rounded-2xl bg-nevoa p-3">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${corTurno[i.turno]}`}>
                        <Icone aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">
                          {nomeTurno[i.turno]}
                          {i.hora && <span className="font-semibold text-grafite/60"> · {i.hora}</span>}
                        </span>
                        {(i.cliente || i.local) && (
                          <span className="block truncate text-sm text-grafite/70">{[i.cliente, i.local].filter(Boolean).join(" · ")}</span>
                        )}
                        {i.observacao && <span className="block text-sm text-grafite/60">{i.observacao}</span>}
                      </span>
                      <button type="button" onClick={() => apagar(i.id)} aria-label="Apagar compromisso" className="rounded-full p-2 text-grafite/40 hover:bg-white hover:text-red-700">
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 rounded-2xl bg-nevoa p-4 text-center text-sm text-grafite/60">Nenhum compromisso anotado. Toque em Anotar quando fechar um serviço.</p>
      )}
      {demonstracao && <p className="mt-3 text-xs text-grafite/60">Demonstração: o que você anotar aqui não fica salvo.</p>}

      <Gaveta aberta={aberta} fechar={() => setAberta(false)} titulo="Anotar compromisso">
        <form onSubmit={salvar} className="grid gap-4">
          <label className="text-sm font-semibold">
            Dia
            <input type="date" required min={hojeStr} value={novo.dia} onChange={(e) => setNovo({ ...novo, dia: e.target.value })} className={`${estiloCampo} mt-1`} />
          </label>
          <fieldset>
            <legend className="text-sm font-semibold">Turno</legend>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {(["manha", "tarde", "noite"] as Turno[]).map((t) => {
                const Icone = iconeTurno[t];
                const ativo = novo.turno === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => setNovo({ ...novo, turno: t })}
                    className={`toque flex flex-col items-center gap-1 rounded-2xl py-3 text-sm font-bold ${ativo ? "bg-grafite text-limao" : "bg-nevoa"}`}
                  >
                    <Icone aria-hidden="true" className="h-5 w-5" />
                    {nomeTurno[t]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="text-sm font-semibold">
            Horário <span className="font-normal text-grafite/60">(se souber)</span>
            <input type="time" value={novo.hora} onChange={(e) => setNovo({ ...novo, hora: e.target.value })} className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Cliente
            <input maxLength={60} value={novo.cliente} onChange={(e) => setNovo({ ...novo, cliente: e.target.value })} placeholder="Ex.: Dona Maria" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Local
            <input maxLength={80} value={novo.local} onChange={(e) => setNovo({ ...novo, local: e.target.value })} placeholder="Ex.: Águas Claras, Rua 12" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Observação
            <textarea maxLength={300} rows={2} value={novo.observacao} onChange={(e) => setNovo({ ...novo, observacao: e.target.value })} placeholder="Ex.: levar escada" className={`${estiloCampo} mt-1`} />
          </label>
          {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
          <button disabled={salvando} className={estiloBotao}>{salvando ? "Salvando…" : "Salvar na agenda"}</button>
        </form>
      </Gaveta>
    </Cartao>
  );
}
