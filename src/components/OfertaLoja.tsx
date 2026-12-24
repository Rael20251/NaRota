import { Tag } from "lucide-react";

/** A oferta da loja em forma de cupom, com o picote. */
export function OfertaLoja({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-stretch ${className}`}>
      <span className="grid w-14 shrink-0 place-items-center rounded-l-2xl bg-limao text-grafite" aria-hidden="true"><Tag className="h-6 w-6" /></span>
      <p className="min-w-0 flex-1 rounded-r-2xl border-l-2 border-dashed border-white bg-limao-claro px-4 py-3.5 font-semibold leading-snug text-verde">
        <span className="block text-xs font-bold text-grafite/60">Oferta da loja</span>
        {children}
      </p>
    </div>
  );
}
