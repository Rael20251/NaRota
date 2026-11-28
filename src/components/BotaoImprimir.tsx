"use client";

export function BotaoImprimir() {
  return (
    <button onClick={() => window.print()} className="rounded-full bg-grafite px-4 py-2 text-sm font-bold text-white">
      Imprimir
    </button>
  );
}
