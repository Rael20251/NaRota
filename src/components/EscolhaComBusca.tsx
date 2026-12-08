"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { IconeProfissao } from "./Profissao";
import { estiloCampo } from "./ui";
import { filtrarProfissoes, categoriasOrdenadas } from "@/lib/servicos";
import { MAIS_PROCURADAS, REGIOES_PILOTO, regioes, regioesComPiloto, semAcento } from "@/lib/catalogo";

type Opcao = { slug: string; nome: string; grupo?: string };

/** Regiões que combinam com o texto: primeiro as que começam com ele, depois as que o contêm (nome ou apelido). */
function filtrarRegioes(texto: string): Opcao[] {
  const t = semAcento(texto).trim();
  if (!t) {
    // Sem texto: as mais procuradas no topo, depois cada grupo em ordem alfabética.
    return regioesComPiloto.flatMap((g) =>
      (g.grupo === MAIS_PROCURADAS ? g.regioes : [...g.regioes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))).map((r) => ({
        slug: r.slug,
        nome: r.nome,
        grupo: g.grupo,
      })),
    ).filter((o, i, l) => l.findIndex((x) => x.slug === o.slug) === i);
  }
  const pontos = (r: (typeof regioes)[number]) => {
    const nomes = [r.nome, ...(r.apelidos ?? [])].map(semAcento);
    if (nomes.some((n) => n.startsWith(t))) return 3;
    if (nomes.some((n) => n.split(/[^a-z0-9]+/).some((w) => w.startsWith(t)))) return 2;
    if (nomes.some((n) => n.includes(t))) return 1;
    return 0;
  };
  return regioes
    .map((r) => ({ r, p: pontos(r) + (REGIOES_PILOTO.includes(r.slug) ? 0.5 : 0) }))
    .filter((x) => x.p >= 1)
    .sort((a, b) => b.p - a.p || a.r.nome.localeCompare(b.r.nome, "pt-BR"))
    .map(({ r }) => ({ slug: r.slug, nome: r.nome, grupo: r.grupo }));
}

/**
 * Campo de escolha com busca: a pessoa começa a escrever ("c") e já aparecem as opções ("Contador MEI"…).
 * Também dá para tocar e escolher na lista, sem escrever nada. Funciona com teclado (setas, Enter, Esc).
 */
export function EscolhaComBusca({
  tipo,
  id,
  valor,
  aoEscolher,
  placeholder,
}: {
  tipo: "profissao" | "regiao";
  id: string;
  valor: string;
  aoEscolher: (slug: string) => void;
  placeholder: string;
}) {
  const nomeDe = (slug: string) =>
    (tipo === "profissao" ? categoriasOrdenadas.find((c) => c.slug === slug)?.nome : regioes.find((r) => r.slug === slug)?.nome) ?? "";
  const [texto, setTexto] = useState(() => nomeDe(valor));
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useId();

  // Com uma opção já escolhida e o texto igual ao nome dela, a lista mostra tudo (para trocar fácil).
  const busca = valor && texto === nomeDe(valor) ? "" : texto;
  const opcoes: Opcao[] = useMemo(
    () => {
      if (tipo === "regiao") return filtrarRegioes(busca);
      // Quem escreve "c" espera ver primeiro o que COMEÇA com "c" (Contador, Costura…).
      const t = semAcento(busca).trim();
      const lista = filtrarProfissoes(busca).map((c) => ({ slug: c.slug, nome: c.nome }));
      return t ? [...lista].sort((a, b) => Number(semAcento(b.nome).startsWith(t)) - Number(semAcento(a.nome).startsWith(t))) : lista;
    },
    [tipo, busca],
  );

  function escolher(o: Opcao) {
    aoEscolher(o.slug);
    setTexto(o.nome);
    setAberta(false);
    campo.current?.setCustomValidity("");
  }

  function digitou(v: string) {
    setTexto(v);
    setAberta(true);
    setAtiva(0);
    // Se o que foi escrito é exatamente o nome de uma opção, já vale como escolhida.
    const igual = (tipo === "profissao" ? categoriasOrdenadas : regioes).find((o) => semAcento(o.nome) === semAcento(v.trim()));
    aoEscolher(igual?.slug ?? "");
    campo.current?.setCustomValidity(igual || !v.trim() ? "" : "Escolha uma opção da lista");
  }

  function teclas(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setAberta(true); setAtiva((a) => Math.min(a + 1, opcoes.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAtiva((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && aberta && opcoes[ativa]) { e.preventDefault(); escolher(opcoes[ativa]); }
    else if (e.key === "Escape") setAberta(false);
  }

  return (
    <div className="relative mt-1">
      <input
        ref={campo}
        id={id}
        role="combobox"
        aria-expanded={aberta}
        aria-controls={lista}
        aria-autocomplete="list"
        aria-activedescendant={aberta && opcoes[ativa] ? `${lista}-${opcoes[ativa].slug}` : undefined}
        autoComplete="off"
        required
        value={texto}
        placeholder={placeholder}
        onChange={(e) => digitou(e.target.value)}
        onFocus={(e) => { setAberta(true); e.target.select(); }}
        onClick={() => setAberta(true)}
        onBlur={() => {
          setAberta(false);
          // Saiu sem escolher, mas só sobrou uma opção que combina: escolhe ela.
          if (!valor && texto.trim() && opcoes.length >= 1 && (tipo === "regiao" ? opcoes.length === 1 : opcoes.length === 2)) escolher(opcoes[0]);
        }}
        onKeyDown={teclas}
        className={`${estiloCampo} pr-10 ${valor ? "!border-limao-escuro !bg-limao-claro/60" : ""}`}
      />
      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-grafite/50">
        {valor ? <Check className="h-5 w-5 text-verde" /> : <ChevronDown className="h-5 w-5" />}
      </span>
      {aberta && (
        <ul
          id={lista}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-72 overflow-y-auto overscroll-contain rounded-2xl bg-white p-1.5 shadow-flutua ring-1 ring-linha animate-esmaece"
        >
          {opcoes.length === 0 && <li className="px-3 py-3 text-sm text-grafite/60">Nada encontrado. Tente outro nome.</li>}
          {opcoes.map((o, i) => {
            const novoGrupo = tipo === "regiao" && !busca && o.grupo && opcoes[i - 1]?.grupo !== o.grupo;
            return (
              <li key={o.slug} role="presentation">
                {novoGrupo && <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-grafite/45">{o.grupo}</p>}
                <button
                  type="button"
                  id={`${lista}-${o.slug}`}
                  role="option"
                  aria-selected={o.slug === valor}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setAtiva(i)}
                  onClick={() => escolher(o)}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-semibold ${
                    o.slug === valor ? "bg-limao-claro text-grafite" : i === ativa ? "bg-nevoa" : ""
                  }`}
                >
                  {tipo === "profissao" ? <IconeProfissao slug={o.slug} tamanho="sm" /> : <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-grafite/40" />}
                  <span className="min-w-0 flex-1"><Destaque texto={o.nome} busca={busca} /></span>
                  {o.slug === valor && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-verde" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Deixa em negrito limão o pedaço do nome que combina com o que foi escrito. */
function Destaque({ texto, busca }: { texto: string; busca: string }) {
  const t = semAcento(busca).trim();
  const i = t ? semAcento(texto).indexOf(t) : -1;
  if (i < 0) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, i)}
      <mark className="rounded-sm bg-limao/60 text-grafite">{texto.slice(i, i + t.length)}</mark>
      {texto.slice(i + t.length)}
    </>
  );
}
