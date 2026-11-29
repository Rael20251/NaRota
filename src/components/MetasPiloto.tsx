import type { Metas } from "@/lib/metas";
import { PERFIS_POR_CELULA } from "@/lib/metas";
import { Cartao } from "./ui";

function Barra({ valor, meta }: { valor: number; meta: number }) {
  const pct = Math.min(100, Math.round((valor / meta) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-black/5" role="presentation">
      <div className={`h-full rounded-full ${valor >= meta ? "bg-limao" : "bg-grafite/70"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Painel das metas do piloto (ROADMAP.md). Fica no topo do /admin. */
export function MetasPiloto({ metas, demonstracao }: { metas: Metas; demonstracao?: boolean }) {
  return (
    <Cartao className="space-y-5">
      <div>
        <h2 className="text-lg font-extrabold">Metas do piloto</h2>
        <p className="text-sm text-grafite/60">
          Metas para a decisão de 14/02. {demonstracao ? "Demonstração: números de exemplo." : "Números desde o início do site."}
        </p>
      </div>

      <div
        className={`rounded-xl p-4 text-sm font-semibold ${metas.prontoParaQr ? "bg-limao/40" : "bg-amber-50 ring-1 ring-amber-200"}`}
        role="status"
      >
        {metas.prontoParaQr
          ? "Pronto para colar os QR: todas as combinações do recorte têm 5 perfis ou mais."
          : `Ainda não cole os QR: faltam ${metas.faltamPerfis} ${metas.faltamPerfis === 1 ? "perfil" : "perfis"} no recorte do piloto.`}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-grafite/50">
          Perfis por categoria e região (mínimo {PERFIS_POR_CELULA})
        </h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {metas.celulas.map((c) => (
            <li key={`${c.categoria}-${c.regiao}`} className="space-y-1.5 rounded-xl p-3 ring-1 ring-black/5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-bold">
                  {c.nomeCategoria} <span className="font-normal text-grafite/60">· {c.nomeRegiao}</span>
                </p>
                <p className="shrink-0 text-sm font-bold">
                  {c.perfis} / {PERFIS_POR_CELULA}
                </p>
              </div>
              <Barra valor={c.perfis} meta={PERFIS_POR_CELULA} />
              <p className="text-xs text-grafite/60">{c.falta ? `Faltam ${c.falta}` : "Meta batida ✓"}</p>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-grafite/50">Números do piloto</h3>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metas.indicadores.map((i) => (
            <li key={i.chave} className="space-y-1.5 rounded-xl p-3 ring-1 ring-black/5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-bold">{i.nome}</p>
                <p className="shrink-0 text-sm font-bold">
                  {i.valor} / {i.meta}
                </p>
              </div>
              <Barra valor={i.valor} meta={i.meta} />
              <p className="text-xs text-grafite/60">{i.ajuda}</p>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-grafite/50">As entrevistas (5 profissionais e 5 contratantes) ficam fora do site.</p>
      </div>
    </Cartao>
  );
}
