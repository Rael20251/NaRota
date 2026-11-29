"use client";

import { useState } from "react";

/**
 * Registra o pedido de contato antes de abrir o WhatsApp.
 * É esse registro que permite perguntar "Fechou?" dois dias depois.
 */
export function BotaoWhatsApp({
  perfilId,
  oportunidadeId,
  numero,
  mensagem,
  rotulo = "Chamar no WhatsApp",
}: {
  perfilId?: string;
  oportunidadeId?: string;
  numero: string;
  mensagem: string;
  rotulo?: string;
}) {
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState<string | null>(null);

  async function chamar() {
    setEnviando(true);
    const janela = window.open("", "_blank");
    try {
      const r = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ perfilId, oportunidadeId }),
      });
      const dados = (await r.json()) as { id?: string };
      if (dados.id) setPedido(dados.id);
    } catch {
      // Sem registro o contato ainda acontece; só não haverá a pergunta "Fechou?".
    }
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
    if (janela) janela.location.href = url;
    else window.location.href = url;
    setEnviando(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={chamar}
        disabled={enviando}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-lg font-bold text-white transition hover:brightness-95 disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z" />
        </svg>
        {enviando ? "Abrindo…" : rotulo}
      </button>
      {pedido && (
        <p className="mt-3 rounded-xl bg-black/5 p-3 text-sm">
          Contato registrado. Depois de combinar, conte se o serviço fechou para poder avaliar.{" "}
          <a href={`/fechou/${pedido}`} className="font-semibold underline">
            Guardar este link
          </a>
        </p>
      )}
    </div>
  );
}
