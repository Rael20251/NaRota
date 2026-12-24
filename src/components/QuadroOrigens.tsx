"use client";
import { useState } from "react";
import { Link2, Signpost } from "lucide-react";
import type { LinhaOrigem } from "@/lib/origens";
import { limparEtiqueta } from "@/lib/origem";
import { Cartao, estiloCampo } from "./ui";

const num = (n: number) => n.toLocaleString("pt-BR");
const taxa = (contas: number, pessoas: number) => (pessoas ? `${Math.round((contas / pessoas) * 100)}%` : "–");

/** "De onde vêm": qual divulgação traz gente e cadastros, e um gerador de link com etiqueta. */
export function QuadroOrigens({ linhas, nomes, site, demonstracao }: { linhas: LinhaOrigem[]; nomes: Record<string, string>; site: string; demonstracao?: boolean }) {
  const [etiqueta, setEtiqueta] = useState("");
  const [copiado, setCopiado] = useState(false);
  const limpa = limparEtiqueta(etiqueta);
  const link = limpa ? `${site}/?o=${limpa}` : "";
  return (
    <Cartao>
      <h2 className="flex items-center gap-2 titulo-cartao"><Signpost aria-hidden="true" className="h-5 w-5" /> De onde vêm</h2>
      <p className="mt-1 text-sm text-grafite/60">
        Chegadas, pessoas novas e cadastros por origem. Sem identificar ninguém.{demonstracao && " Demonstração: números fictícios."}
      </p>
      {linhas.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-nevoa p-4 text-sm text-grafite/70">Ainda ninguém chegou por link com etiqueta, outro site ou QR.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-grafite/50">
              <tr>
                <th className="py-2 pr-3 font-bold">Origem</th>
                <th className="py-2 pr-3 text-right font-bold">Pessoas 7 dias</th>
                <th className="py-2 pr-3 text-right font-bold">Pessoas total</th>
                <th className="py-2 pr-3 text-right font-bold">Contas 7 dias</th>
                <th className="py-2 pr-3 text-right font-bold">Contas total</th>
                <th className="py-2 pr-3 text-right font-bold">Viraram conta</th>
                <th className="py-2 text-right font-bold">Anúncios</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.origem} className="border-t border-linha">
                  <td className="py-2 pr-3 font-semibold">{nomes[l.origem] ?? l.origem}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{num(l.pessoas7d)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{num(l.pessoas)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{num(l.contas7d)}</td>
                  <td className="py-2 pr-3 text-right font-bold tabular-nums">{num(l.contas)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{l.origem === "direto" ? "–" : taxa(l.contas, l.pessoas)}</td>
                  <td className="py-2 text-right tabular-nums">{num(l.anuncios)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 rounded-2xl bg-nevoa p-4">
        <h3 className="flex items-center gap-2 titulo-cartao"><Link2 aria-hidden="true" className="h-4 w-4" /> Criar link com etiqueta</h3>
        <p className="mt-1 text-sm text-grafite/60">Um link para cada divulgação (post, grupo, condomínio, cartaz). Use o mesmo nome sempre que repetir.</p>
        <label className="mt-3 block text-sm font-semibold">
          Nome da divulgação
          <input value={etiqueta} onChange={(e) => (setEtiqueta(e.target.value), setCopiado(false))} placeholder="Ex.: instagram-bio, grupo-aguas-claras, condominio-ipe" className={`${estiloCampo} mt-1`} />
        </label>
        {link && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="break-all rounded-xl bg-white px-3 py-2 text-sm">{link}</code>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(link).then(() => setCopiado(true)).catch(() => {})}
              className="rounded-xl bg-grafite px-3 py-2 text-sm font-bold text-white"
            >
              {copiado ? "Copiado!" : "Copiar"}
            </button>
            {/* Cartaz A4 com este QR: um por condomínio ou comércio mostra qual lugar traz gente. */}
            <a href={`/admin/cartaz?o=${limpa}`} target="_blank" className="rounded-xl bg-white px-3 py-2 text-sm font-bold ring-1 ring-linha">Cartaz para clientes</a>
            <a href={`/admin/cartaz?o=${limpa}&para=profissionais`} target="_blank" className="rounded-xl bg-white px-3 py-2 text-sm font-bold ring-1 ring-linha">Cartaz para profissionais</a>
          </div>
        )}
      </div>
    </Cartao>
  );
}
