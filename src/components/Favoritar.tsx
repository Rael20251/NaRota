"use client";

import { useEffect, useState } from "react";
import { alternarFavorito, ehFavorito } from "@/lib/meus";

/** Salva o profissional em "Meus profissionais" (no próprio celular). */
export function Favoritar({ perfilId }: { perfilId: string }) {
  const [salvo, setSalvo] = useState(false);
  useEffect(() => setSalvo(ehFavorito(perfilId)), [perfilId]);
  return (
    <button
      type="button"
      aria-pressed={salvo}
      onClick={() => setSalvo(alternarFavorito(perfilId))}
      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold ring-1 ring-black/10 hover:bg-black/5"
    >
      <span aria-hidden="true" className={salvo ? "text-red-600" : ""}>{salvo ? "♥" : "♡"}</span>
      {salvo ? "Salvo" : "Salvar"}
    </button>
  );
}
