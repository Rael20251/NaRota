"use client";

import { useState } from "react";
import { MAIS_PROCURADAS, nomeRegiao, regioesComPiloto, semAcento } from "@/lib/catalogo";
import { estiloCampo } from "./ui";

/** Escolha de várias cidades: as marcadas ficam no topo, com busca por nome e lista agrupada. */
export function EscolherRegioes({ valor, mudar, maximo = 15 }: { valor: string[]; mudar: (v: string[]) => void; maximo?: number }) {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(valor.length === 0);
  const termo = semAcento(busca.trim());
  const alternar = (slug: string) =>
    mudar(valor.includes(slug) ? valor.filter((s) => s !== slug) : valor.length >= maximo ? valor : [...valor, slug]);

  return (
    <div>
      {valor.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {valor.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => alternar(s)}
              className="rounded-full bg-grafite px-3 py-1.5 text-sm font-bold text-limao"
              aria-label={`Tirar ${nomeRegiao(s)}`}
            >
              {nomeRegiao(s)} ✕
            </button>
          ))}
        </div>
      )}
      {!aberto ? (
        <button type="button" onClick={() => setAberto(true)} className="mt-2 text-sm font-semibold underline underline-offset-4">
          Adicionar outra cidade
        </button>
      ) : (
        <div className="mt-2 rounded-xl ring-1 ring-linha">
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar cidade (ex.: Ceilândia, Valparaíso)"
            className={`${estiloCampo} rounded-b-none ring-0`}
            aria-label="Buscar cidade"
          />
          <div className="max-h-64 overflow-y-auto p-2">
            {regioesComPiloto.map((g) => {
              // Ao procurar pelo nome, "Mais procuradas" sairia repetido.
              if (termo && g.grupo === MAIS_PROCURADAS) return null;
              const lista = g.regioes
                .filter((r) => !termo || semAcento(r.nome).includes(termo) || r.apelidos?.some((a) => a.includes(termo)))
                .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
              if (!lista.length) return null;
              return (
                <fieldset key={g.grupo} className="mb-2">
                  <legend className="px-1 text-xs font-bold uppercase tracking-wider text-grafite/50">{g.grupo}</legend>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {lista.map((r) => {
                      const ativo = valor.includes(r.slug);
                      return (
                        <button
                          key={r.slug}
                          type="button"
                          aria-pressed={ativo}
                          onClick={() => alternar(r.slug)}
                          className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${
                            ativo ? "bg-grafite text-limao ring-grafite" : "bg-white ring-linha hover:ring-grafite"
                          }`}
                        >
                          {r.nome}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
          {valor.length > 0 && (
            <button type="button" onClick={() => setAberto(false)} className="w-full border-t border-black/5 py-2 text-sm font-semibold">
              Pronto
            </button>
          )}
        </div>
      )}
      {valor.length >= maximo && <p className="mt-1 text-xs text-grafite/50">Máximo de {maximo} cidades.</p>}
    </div>
  );
}
