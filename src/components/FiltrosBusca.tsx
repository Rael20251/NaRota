"use client";

import { useCallback, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, MapPin, Search, X } from "lucide-react";
import { Gaveta } from "./Gaveta";
import { IconeProfissao } from "./Profissao";
import { estiloPilula } from "./ui";
import { MAIS_PROCURADAS } from "@/lib/catalogo";

type Opcao = { slug: string; nome: string };
type Filtros = { categoria?: string; regiao?: string; dia?: string; q?: string };

/** Busca no topo, profissões em ícones e filtros em pílulas que abrem uma gaveta. */
export function FiltrosBusca({
  f,
  categorias,
  grupos,
  dias,
}: {
  f: Filtros;
  categorias: Opcao[];
  grupos: { grupo: string; regioes: Opcao[] }[];
  dias: Opcao[];
}) {
  const router = useRouter();
  const [buscando, comecar] = useTransition();
  const caminho = usePathname();
  const [aberta, setAberta] = useState<"" | "regiao" | "dia" | "categoria">("");
  const [busca, setBusca] = useState(f.q ?? "");
  const [filtroCidade, setFiltroCidade] = useState("");
  const fechar = useCallback(() => setAberta(""), []);

  function ir(mudar: Filtros) {
    const novo = { ...f, ...mudar };
    const qs = new URLSearchParams(Object.entries(novo).filter(([, v]) => v) as [string, string][]).toString();
    setAberta("");
    comecar(() => router.push(`${caminho}${qs ? `?${qs}` : ""}`, { scroll: false }));
  }

  const nomeCidade = grupos.flatMap((g) => g.regioes).find((r) => r.slug === f.regiao)?.nome;
  const nomeDia = dias.find((d) => d.slug === f.dia)?.nome;
  const nomeProf = categorias.find((c) => c.slug === f.categoria)?.nome;
  const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3" data-pendente={buscando ? "sim" : undefined} aria-busy={buscando}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          ir({ q: busca.trim() || undefined });
        }}
        className="flex items-center gap-2 rounded-3xl bg-white p-2 shadow-leve ring-1 ring-linha"
      >
        <Search aria-hidden="true" className="ml-2 h-5 w-5 shrink-0 text-grafite/40" />
        <label htmlFor="busca-palavra" className="sr-only">Profissão ou serviço</label>
        <input
          id="busca-palavra"
          list="sugestoes-busca"
          enterKeyHint="search"
          autoComplete="off"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Chuveiro, passar roupa, montagem…"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-grafite/40"
        />
        {busca && (
          <button type="button" aria-label="Apagar o que foi escrito" onClick={() => setBusca("")} className="toque relative grid h-8 w-8 shrink-0 animate-esmaece place-items-center rounded-full bg-nevoa text-grafite/60 before:absolute before:-inset-2 before:content-['']">
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
        <button className="toque rounded-2xl bg-grafite px-4 py-2.5 font-bold text-white">{buscando ? "Buscando…" : "Buscar"}</button>
      </form>

      <div className="-mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]">
        <button type="button" onClick={() => setAberta("regiao")} className={estiloPilula(!!f.regiao)} aria-haspopup="dialog">
          <MapPin aria-hidden="true" className="h-4 w-4" />
          {nomeCidade ?? "Cidade"}
          <ChevronDown aria-hidden="true" className="h-4 w-4 opacity-60" />
        </button>
        <button type="button" onClick={() => setAberta("categoria")} className={estiloPilula(!!f.categoria)} aria-haspopup="dialog">
          {f.categoria ? <IconeProfissao slug={f.categoria} tamanho="sm" /> : null}
          <span className="max-w-[11rem] truncate">{nomeProf ?? "Profissão"}</span>
          <ChevronDown aria-hidden="true" className="h-4 w-4 opacity-60" />
        </button>
        <button type="button" onClick={() => setAberta("dia")} className={estiloPilula(!!f.dia)} aria-haspopup="dialog">
          <CalendarDays aria-hidden="true" className="h-4 w-4" />
          {nomeDia ?? "Qualquer dia"}
          <ChevronDown aria-hidden="true" className="h-4 w-4 opacity-60" />
        </button>
        {(f.categoria || f.regiao || f.dia || f.q) && (
          <button type="button" onClick={() => { setBusca(""); comecar(() => router.push(caminho, { scroll: false })); }} className="toque inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-grafite/60 hover:text-grafite">
            <X aria-hidden="true" className="h-4 w-4" />
            Limpar
          </button>
        )}
      </div>

      {!f.categoria && (
        <div data-holofote className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-3 pt-1.5 [scrollbar-width:none]">
          {categorias.map((c) => (
            <button key={c.slug} type="button" onClick={() => ir({ categoria: c.slug })} className="cartao-profissao toque relative flex w-[5.25rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl bg-white px-1.5 pb-2.5 pt-3 text-center text-[11px] font-semibold leading-tight shadow-leve ring-1 ring-linha transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-flutua">
              <IconeProfissao slug={c.slug} />
              {c.nome.split(/ e | \(/)[0]}
            </button>
          ))}
        </div>
      )}

      <Gaveta aberta={aberta === "regiao"} fechar={fechar} titulo="Escolha a cidade">
        <label htmlFor="filtro-cidade" className="sr-only">Procurar cidade</label>
        <input id="filtro-cidade" value={filtroCidade} onChange={(e) => setFiltroCidade(e.target.value)} placeholder="Procurar cidade…" className="mb-4 w-full rounded-2xl border border-linha px-4 py-3 outline-none focus:border-grafite" />
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => ir({ regiao: undefined })} className={estiloPilula(!f.regiao)}>Todas as cidades</button>
          </div>
          {grupos.map((g) => {
            // "Mais procuradas" repete cidades: some quando a pessoa procura pelo nome.
            if (g.grupo === MAIS_PROCURADAS && filtroCidade.trim()) return null;
            const lista = g.regioes.filter((r) => semAcento(r.nome).includes(semAcento(filtroCidade.trim())));
            if (!lista.length) return null;
            return (
              <div key={g.grupo}>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-grafite/60">{g.grupo}</p>
                <div className="flex flex-wrap gap-2">
                  {lista.map((r) => (
                    <button key={r.slug} type="button" onClick={() => ir({ regiao: r.slug })} className={estiloPilula(f.regiao === r.slug)}>{r.nome}</button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Gaveta>

      <Gaveta aberta={aberta === "categoria"} fechar={fechar} titulo="Escolha a profissão">
        <div data-holofote className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => ir({ categoria: undefined })} className={`${estiloPilula(!f.categoria)} justify-start`}>Todas as profissões</button>
          {categorias.map((c) => (
            <button key={c.slug} type="button" onClick={() => ir({ categoria: c.slug })} className={`cartao-profissao toque relative flex items-center gap-3 rounded-2xl p-2 text-left text-sm font-semibold ring-1 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-flutua ${f.categoria === c.slug ? "bg-limao-claro text-grafite ring-2 ring-limao-escuro" : "bg-white ring-linha"}`}>
              <IconeProfissao slug={c.slug} tamanho="sm" />
              {c.nome}
            </button>
          ))}
        </div>
      </Gaveta>

      <Gaveta aberta={aberta === "dia"} fechar={fechar} titulo="Qual dia?">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => ir({ dia: undefined })} className={estiloPilula(!f.dia)}>Qualquer dia</button>
          {dias.map((d) => (
            <button key={d.slug} type="button" onClick={() => ir({ dia: d.slug })} className={estiloPilula(f.dia === d.slug)}>{d.nome}</button>
          ))}
        </div>
      </Gaveta>
    </div>
  );
}
