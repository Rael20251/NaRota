"use client";

/** Abre a impressão do navegador (no celular, dá para "Salvar como PDF"). */
export function Imprimir() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full bg-nevoa px-4 py-2 text-sm font-semibold text-grafite">
      Imprimir ou PDF
    </button>
  );
}
