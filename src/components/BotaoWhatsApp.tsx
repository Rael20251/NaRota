"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { guardarContato } from "@/lib/meus";

/**
 * Registra o pedido de contato e só então recebe o número e abre o WhatsApp.
 * O número não vai escrito na página (ninguém consegue copiar os números em massa),
 * e é esse registro que permite perguntar "Fechou?" dois dias depois.
 */
export function BotaoWhatsApp({
  perfilId,
  oportunidadeId,
  mensagem,
  rotulo = "Chamar no WhatsApp",
  lembrete = false,
  titulo,
  compacto = false,
}: {
  perfilId?: string;
  oportunidadeId?: string;
  mensagem: string;
  rotulo?: string;
  /** Oferece receber o "Fechou?" pelo WhatsApp (só quando o envio automático está ligado). */
  lembrete?: boolean;
  /** Nome que aparece em "Meus profissionais" (ex.: "Maria S. · Diarista"). */
  titulo?: string;
  /** Versão menor, para a barra fixa no pé da tela. */
  compacto?: boolean;
}) {
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  async function chamar() {
    setEnviando(true);
    setErro("");
    const janela = window.open("", "_blank");
    let numero: string | null = null;
    try {
      const r = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ perfilId, oportunidadeId }),
      });
      const dados = (await r.json()) as { id?: string; whatsapp?: string; erro?: string };
      if (dados.id && dados.whatsapp) {
        numero = dados.whatsapp;
        setPedido(dados.id);
        guardarContato({ pedidoId: dados.id, perfilId, oportunidadeId, titulo: titulo ?? rotulo, em: new Date().toISOString() });
      } else {
        setErro(dados.erro ?? "Não deu para abrir o contato agora. Tente de novo.");
      }
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
    }
    setEnviando(false);
    if (!numero) {
      janela?.close();
      return;
    }
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
    if (janela) janela.location.href = url;
    else window.location.href = url;
  }

  return (
    <div>
      <button
        type="button"
        onClick={chamar}
        disabled={enviando}
        className={`toque inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-zap font-bold text-white shadow-leve transition hover:brightness-95 disabled:opacity-60 ${
          compacto ? "whitespace-nowrap px-4 py-3 text-[15px]" : "px-5 py-3.5 text-lg"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z" />
        </svg>
        {enviando ? "Abrindo…" : rotulo}
      </button>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
      {pedido && (
        <div className="mt-3 rounded-2xl bg-nevoa p-3 text-sm">
          <p>
            Contato registrado. Depois de combinar, conte se o serviço fechou para poder avaliar.{" "}
            <a href={`/fechou/${pedido}`} className="font-semibold underline">
              Guardar este link
            </a>
          </p>
          {lembrete && <Lembrete pedido={pedido} />}
        </div>
      )}
    </div>
  );
}

/** Quem clicou pode pedir para receber o "Fechou?" no WhatsApp em 2 dias. */
function Lembrete({ pedido }: { pedido: string }) {
  const [telefone, setTelefone] = useState("");
  const [aceite, setAceite] = useState(false);
  const [estado, setEstado] = useState<"aberto" | "enviando" | "ok">("aberto");
  const [erro, setErro] = useState("");

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    setErro("");
    const r = await enviar(`/api/pedidos/${pedido}/telefone`, { telefone, aceite: true });
    if (r.ok) setEstado("ok");
    else {
      setEstado("aberto");
      setErro(r.erro);
    }
  }

  if (estado === "ok") return <p className="mt-2 font-semibold">Combinado: em 2 dias perguntamos pelo WhatsApp se deu certo.</p>;
  return (
    <form onSubmit={salvar} className="mt-3 border-t border-black/10 pt-3">
      <label htmlFor={`lembrete-${pedido}`} className="font-semibold">Prefere que a gente pergunte pelo WhatsApp?</label>
      <div className="mt-2 flex gap-2">
        <input
          id={`lembrete-${pedido}`}
          inputMode="tel"
          autoComplete="tel"
          placeholder="(61) 99999-0000"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-3 py-2"
        />
        <button type="submit" disabled={!aceite || !telefone || estado === "enviando"} className="rounded-xl bg-grafite px-4 py-2 font-bold text-white disabled:opacity-50">
          Quero
        </button>
      </div>
      <label className="mt-2 flex items-start gap-2 text-xs text-grafite/70">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-grafite" />
        Aceito receber do NaRota mensagens sobre este contato (se fechou, lembrete do dia). O número não aparece para ninguém.
      </label>
      {erro && <p role="alert" className="mt-2 font-semibold text-red-700">{erro}</p>}
    </form>
  );
}
