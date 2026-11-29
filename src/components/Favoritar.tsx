"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { alternarFavorito, ehFavorito } from "@/lib/meus";

/** Salva o profissional em "Meus profissionais" (no próprio celular). */
export function Favoritar({ perfilId }: { perfilId: string }) {
  const [salvo, setSalvo] = useState(false);
  const [pulo, setPulo] = useState(0);
  useEffect(() => setSalvo(ehFavorito(perfilId)), [perfilId]);
  return (
    <button
      type="button"
      aria-pressed={salvo}
      onClick={() => {
        const agora = alternarFavorito(perfilId);
        setSalvo(agora);
        if (agora) setPulo((n) => n + 1);
      }}
      className="toque inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-bold shadow-leve ring-1 ring-linha hover:bg-nevoa"
    >
      <Heart key={pulo} aria-hidden="true" className={`h-4 w-4 ${salvo ? "animate-pulo fill-current text-[#E0445A]" : ""}`} />
      {salvo ? "Salvo" : "Salvar"}
    </button>
  );
}
