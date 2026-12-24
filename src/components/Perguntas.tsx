import { Plus } from "lucide-react";

/** Perguntas que abrem ao toque. É <details> puro: funciona sem JavaScript e o buscador lê tudo. */
export function Perguntas({ itens, abrirPrimeira = false }: { itens: readonly (readonly [string, string])[]; abrirPrimeira?: boolean }) {
  return (
    <div className="divide-y divide-linha">
      {itens.map(([p, r], i) => (
        <details key={p} open={abrirPrimeira && i === 0} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-semibold [&::-webkit-details-marker]:hidden">
            {p}
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-nevoa transition-[transform,background-color] duration-300 ease-mola group-open:rotate-45 group-open:bg-limao" aria-hidden="true">
              <Plus className="h-4 w-4" />
            </span>
          </summary>
          <p className="-mt-1 animate-entra pb-4 pr-10 text-sm leading-relaxed text-grafite/70">{r}</p>
        </details>
      ))}
    </div>
  );
}
