import Link from "next/link";
import { ChevronRight, Tag } from "lucide-react";
import { nomeRamo, urlLogoLoja, type LojaPublica } from "@/lib/lojas";
import { nomeRegiao } from "@/lib/catalogo";
import { Avatar } from "./ui";

/** Cartão de uma loja parceira. Sem link (`parado`) vira só o exemplo da página /lojas. */
export function CartaoLoja({ loja, parado }: { loja: LojaPublica; parado?: boolean }) {
  const logo = urlLogoLoja(loja.logo);
  const dentro = (
    <>
      <Avatar nome={loja.nome} foto={logo ?? undefined} />
      <span className="min-w-0 flex-1">
        <span className="block font-titulo text-base font-bold">{loja.nome}</span>
        <span className="line-clamp-2 text-sm text-grafite/60">{nomeRamo(loja.ramo)} · {loja.regioes.map(nomeRegiao).join(", ")}</span>
        {loja.oferta && (
          <span className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-verde">
            <Tag aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> <span className="min-w-0">{loja.oferta}</span>
          </span>
        )}
      </span>
      {!parado && <ChevronRight aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-grafite/30" />}
    </>
  );
  const estilo = "flex w-full min-w-0 items-start gap-4 rounded-3xl bg-white p-4 ring-1 ring-linha";
  if (parado) return <div className={estilo}>{dentro}</div>;
  return (
    // Sem prefetch: abrir a página da loja conta como visita, então ela só pode ser pedida num toque de verdade.
    <Link href={`/lojas/${loja.slug}`} prefetch={false} rel="sponsored" className={`${estilo} toque transition-shadow hover:shadow-flutua`}>
      {dentro}
    </Link>
  );
}

/** Publicidade de lojas da região, depois do conteúdo e sempre identificada. Sem loja, não ocupa espaço. */
export function ApoioLojas({ lojas, className = "" }: { lojas: LojaPublica[]; className?: string }) {
  if (!lojas.length) return null;
  return (
    <aside aria-label="Publicidade" className={className}>
      <p className="mb-2 text-xs font-semibold text-grafite/60">Apoio · publicidade</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {lojas.map((l) => <CartaoLoja key={l.id} loja={l} />)}
      </div>
    </aside>
  );
}
