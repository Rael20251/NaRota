"use client";

import { useState } from "react";

/** Compartilha o link pelo menu do celular; sem ele, abre o WhatsApp com o texto pronto. */
export function Compartilhar({ titulo, texto, caminho, rotulo = "Indicar para um vizinho" }: { titulo: string; texto: string; caminho: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);
  async function compartilhar() {
    const url = new URL(caminho, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: titulo, text: texto, url });
        return;
      } catch {
        // Cancelado: não faz nada.
        return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`, "_blank", "noopener");
    setCopiado(true);
  }
  return (
    <button type="button" onClick={compartilhar} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-bold ring-1 ring-black/10 hover:bg-black/5">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {copiado ? "Abrimos o WhatsApp" : rotulo}
    </button>
  );
}
