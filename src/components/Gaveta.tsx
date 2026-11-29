"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Painel que sobe do pé da tela (no computador, aparece no centro). Fecha com Esc, no X ou tocando fora. */
export function Gaveta({ aberta, fechar, titulo, children }: { aberta: boolean; fechar: () => void; titulo: string; children: React.ReactNode }) {
  const painel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberta) return;
    const antes = document.activeElement as HTMLElement | null;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    painel.current?.focus();
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
      antes?.focus();
    };
  }, [aberta, fechar]);
  if (!aberta) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 animate-esmaece bg-grafite/40" />
      <div
        ref={painel}
        role="dialog"
        data-lenis-prevent
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className="relative max-h-[85vh] w-full animate-sobe overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-flutua outline-none sm:max-w-lg sm:rounded-[28px] sm:pb-5"
      >
        <span aria-hidden="true" className="mx-auto mb-3 block h-1 w-10 rounded-full bg-linha sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{titulo}</h2>
          <button type="button" onClick={fechar} aria-label="Fechar" className="toque grid h-9 w-9 place-items-center rounded-full bg-nevoa">
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
