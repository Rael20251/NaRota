import { BadgeCheck, CheckCheck, MapPin, Search, Star } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { IconeProfissao } from "./Profissao";
import { Avatar, Etiqueta } from "./ui";

/**
 * Pedaços do site desenhados em miniatura, para mostrar em vez de explicar. Só CSS (globals.css, .cena-*):
 * tudo aparece pronto no HTML e o movimento roda uma vez, quando a cena entra na tela (data-cena).
 * Os nomes e números são inventados, por isso cada cena leva "Exemplo" escrito.
 */
const i = (n: number) => ({ "--i": n }) as CSSProperties;

/** Palco claro onde a cena acontece. */
export function Palco({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-cena
      aria-hidden="true"
      className={`relative flex flex-col justify-center overflow-hidden rounded-[22px] px-4 pb-9 pt-6 ring-1 ring-linha ${className}`}
      style={{ background: "radial-gradient(90% 80% at 50% 0%, #EEFAC9 0%, #F6F8F1 60%)" }}
    >
      {children}
      <span className="absolute bottom-2.5 right-3.5 text-[10px] font-semibold text-grafite/60">Exemplo</span>
    </div>
  );
}

/** 1. A pessoa escreve do jeito dela e o site acha a profissão. */
export function CenaBusca() {
  return (
    <>
      <div className="flex items-center gap-2 rounded-full bg-white py-2 pl-4 pr-2 shadow-flutua ring-1 ring-linha">
        <Search className="h-4 w-4 shrink-0 text-grafite/50" />
        <span className="min-w-0 flex-1 text-[15px] font-medium"><span className="cena-digita">chuveiro queimou</span></span>
        <span className="rounded-full bg-grafite px-3 py-1.5 text-xs font-bold text-limao">Buscar</span>
      </div>
      <div className="mt-3 grid gap-2">
        <div className="cena-surge flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-leve" style={i(5)}>
          <IconeProfissao slug="eletricista" tamanho="sm" />
          <span className="text-sm font-bold">Eletricista</span>
          <span className="ml-auto text-xs font-semibold text-verde">Instalar chuveiro</span>
        </div>
        <div className="cena-surge flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-leve" style={i(6)}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-limao-claro text-verde"><MapPin className="h-[18px] w-[18px]" /></span>
          <span className="text-sm font-bold">Atendem na Asa Sul</span>
          <span className="ml-auto text-xs font-semibold text-verde">3 perfis</span>
        </div>
      </div>
    </>
  );
}

/** 2. O perfil com o que importa para decidir: nota, selo e preço. */
export function CenaPerfil({ fundador = false }: { fundador?: boolean }) {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-flutua ring-1 ring-linha">
      <div className="flex gap-3">
        <Avatar nome="Seu Antônio" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-titulo font-bold">Seu Antônio {fundador && <span className="cena-carimbo" style={i(7)}><Etiqueta escura>Fundador</Etiqueta></span>}</p>
          <p className="text-sm text-grafite/60">Eletricista · Asa Sul</p>
          <p className="mt-1.5 flex gap-0.5 text-amber-500">
            {[0, 1, 2, 3, 4].map((n) => <Star key={n} className="cena-estrela h-4 w-4 fill-current" strokeWidth={0} style={i(n)} />)}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-linha pt-3">
        <span className="cena-carimbo inline-flex items-center gap-1 text-xs font-semibold text-verde" style={i(6)}>
          <BadgeCheck className="h-4 w-4" strokeWidth={2.2} /> Identidade conferida
        </span>
        <span className="text-sm font-bold">R$ 80 a R$ 150</span>
      </div>
    </div>
  );
}

/** 3. A conversa: a pessoa chama e o profissional responde. */
export function CenaConversa() {
  return (
    <div className="grid gap-2 text-[14px] leading-snug">
      <p className="cena-surge ml-8 justify-self-end rounded-2xl rounded-br-md bg-[#DCF8C6] px-3 py-2 shadow-leve" style={i(1)}>
        Oi! Te achei no NaRota. Consegue ver um chuveiro hoje?
        <span className="ml-1.5 inline-flex translate-y-0.5 items-center gap-0.5 text-[10px] text-grafite/60">9:12 <CheckCheck className="h-3.5 w-3.5 text-sky-600" /></span>
      </p>
      <div className="mr-8 grid justify-self-start">
        {/* Os três pontinhos de "digitando" saem quando a resposta chega, no mesmo lugar. */}
        <span className="cena-digitando [grid-area:1/1]"><i /><i /><i /></span>
        <p className="cena-surge rounded-2xl rounded-bl-md bg-white px-3 py-2 shadow-leve [grid-area:1/1]" style={i(12)}>
          Consigo sim! Passo aí às 15h. A visita fica R$ 80.
          <span className="ml-1.5 text-[10px] text-grafite/60">9:13</span>
        </p>
      </div>
      <p className="cena-surge ml-8 justify-self-end rounded-2xl rounded-br-md bg-[#DCF8C6] px-3 py-2 shadow-leve" style={i(17)}>Fechado 👍</p>
    </div>
  );
}
