import type { LucideIcon } from "lucide-react";

/** Tela sem nada ainda: dois cartões-fantasma mostram o que vai aparecer ali, e o texto diz como começar. */
export function Vazio({ Icone, titulo, texto, children }: { Icone: LucideIcon; titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[28px] px-5 pb-8 pt-7 text-center ring-1 ring-linha" style={{ background: "radial-gradient(80% 60% at 50% 0%, #F1FBD3 0%, #FFFFFF 75%)" }}>
      <div className="relative mx-auto h-32 w-full max-w-[16rem]" aria-hidden="true">
        {["left-0 top-3 -rotate-6", "right-0 top-3 rotate-6"].map((c) => (
          <div key={c} className={`absolute flex w-36 items-center gap-2.5 rounded-2xl bg-white p-3 shadow-leve ${c}`}>
            <span className="h-9 w-9 shrink-0 rounded-xl bg-nevoa" />
            <span className="grid flex-1 gap-1.5"><span className="h-2 rounded bg-linha" /><span className="h-2 w-2/3 rounded bg-nevoa" /></span>
          </div>
        ))}
        <span className="absolute inset-x-0 bottom-0 mx-auto grid h-20 w-20 place-items-center rounded-[26px] bg-limao shadow-flutua"><Icone className="h-9 w-9" strokeWidth={1.8} /></span>
      </div>
      <p className="mt-5 titulo-cartao">{titulo}</p>
      <p className="mx-auto mt-1 max-w-sm text-grafite/70">{texto}</p>
      {children && <div className="mt-5 grid justify-items-center gap-3">{children}</div>}
    </div>
  );
}
