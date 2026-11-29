"use client";

import { useEffect, useState } from "react";
import { enviar } from "@/lib/enviar";

/**
 * Confirma o WhatsApp com um código de 6 dígitos. Quem confirma ganha o selo "Telefone confirmado".
 * Se o número mudar, a confirmação volta a ser pedida.
 */
export function ConfirmarTelefone({ telefone, confirmado, onConfirmado }: { telefone: string; confirmado: boolean; onConfirmado: (ok: boolean) => void }) {
  const [etapa, setEtapa] = useState<"pedir" | "digitar">("pedir");
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const digitos = telefone.replace(/\D/g, "");

  useEffect(() => {
    setEtapa("pedir");
    setCodigo("");
    setErro("");
    onConfirmado(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digitos]);

  async function pedirCodigo() {
    setOcupado(true);
    setErro("");
    const r = await enviar<{ confirmado?: boolean }>("/api/telefone/codigo", { telefone });
    setOcupado(false);
    if (!r.ok) return setErro(r.erro);
    if (r.dados.confirmado) return onConfirmado(true);
    setEtapa("digitar");
  }

  async function conferir() {
    setOcupado(true);
    setErro("");
    const r = await enviar("/api/telefone/confirmar", { telefone, codigo });
    setOcupado(false);
    if (!r.ok) return setErro(r.erro);
    onConfirmado(true);
  }

  if (digitos.length < 10) return null;
  if (confirmado) return <p className="mt-2 text-sm font-semibold text-green-800">✓ WhatsApp confirmado</p>;
  return (
    <div className="mt-3 rounded-2xl bg-limao/20 p-3 text-sm">
      {etapa === "pedir" ? (
        <>
          <p>Para publicar, confirme que o número é seu. Mandamos um código de 6 dígitos para esse WhatsApp.</p>
          <button type="button" onClick={pedirCodigo} disabled={ocupado} className="mt-2 rounded-full bg-grafite px-4 py-2 font-bold text-white disabled:opacity-50">
            {ocupado ? "Enviando…" : "Receber código no WhatsApp"}
          </button>
        </>
      ) : (
        <>
          <label htmlFor="codigo-zap" className="font-semibold">Digite o código que chegou no WhatsApp</label>
          <div className="mt-2 flex gap-2">
            <input
              id="codigo-zap"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              className="w-32 rounded-xl border border-black/15 bg-white px-3 py-2 text-center text-lg tracking-widest"
            />
            <button type="button" onClick={conferir} disabled={ocupado || codigo.length !== 6} className="rounded-full bg-grafite px-4 py-2 font-bold text-white disabled:opacity-50">
              Confirmar
            </button>
          </div>
          <button type="button" onClick={pedirCodigo} disabled={ocupado} className="mt-2 text-xs underline">
            Não chegou? Mandar de novo
          </button>
        </>
      )}
      {erro && <p role="alert" className="mt-2 font-semibold text-red-700">{erro}</p>}
    </div>
  );
}
