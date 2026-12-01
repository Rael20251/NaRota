"use client";

import { useState } from "react";
import { reduzirImagem } from "@/lib/reduzirImagem";
import { Cartao, Selo, estiloBotao } from "./ui";

export type EstadoIdentidadeConta = { status: "nenhuma" | "pendente" | "aprovada" | "recusada"; motivo: string | null };

/** Selo nível 2 dentro de "Minha conta": foto do documento + selfie, conferidas pela equipe. */
export function VerificarIdentidade({ estado, aoEnviar }: { estado: EstadoIdentidadeConta; aoEnviar: () => void }) {
  const [doc, setDoc] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function mandar() {
    if (!doc || !selfie) return;
    setEnviando(true);
    setErro("");
    try {
      const corpo = new FormData();
      // Documento com mais resolução, para dar para ler.
      corpo.append("documento", await reduzirImagem(doc, 1800, 1800 * 1024), "documento.jpg");
      corpo.append("selfie", await reduzirImagem(selfie, 1280, 1800 * 1024), "selfie.jpg");
      const r = await fetch("/api/conta/identidade", { method: "POST", body: corpo });
      if (!r.ok) setErro(((await r.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não deu para enviar. Tente de novo.");
      else aoEnviar();
    } catch {
      setErro("Não deu para usar estas fotos. Tente outras.");
    }
    setEnviando(false);
  }

  return (
    <Cartao>
      <div id="identidade" className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-extrabold">Selo de identidade</h2>
          <p className="mt-1 text-sm text-grafite/60">Quem tem o selo passa mais confiança e aparece antes na busca.</p>
        </div>
        {estado.status === "aprovada" && <Selo nivel={2} />}
      </div>

      {estado.status === "aprovada" && <p className="mt-3 text-sm text-grafite/70">Sua identidade foi conferida. As fotos já foram apagadas.</p>}
      {estado.status === "pendente" && (
        <p className="mt-3 rounded-2xl bg-nevoa p-3 text-sm text-grafite/70">Recebemos suas fotos. A equipe confere em até 2 dias úteis e te avisa.</p>
      )}

      {(estado.status === "nenhuma" || estado.status === "recusada") && (
        <div className="mt-3 space-y-3">
          {estado.status === "recusada" && (
            <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">
              Não deu para conferir da última vez{estado.motivo ? `: ${estado.motivo}` : ""}. Pode mandar de novo.
            </p>
          )}
          <ol className="space-y-2 text-sm">
            <li>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-linha p-3">
                <span>
                  <b>1. Foto do documento</b>
                  <span className="block text-grafite/60">RG ou CNH, frente, sem reflexo.</span>
                </span>
                <span className="shrink-0 text-xs font-bold underline">{doc ? "✓ Trocar" : "Escolher"}</span>
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setDoc(e.target.files?.[0] ?? null)} />
              </label>
            </li>
            <li>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-linha p-3">
                <span>
                  <b>2. Selfie segurando o documento</b>
                  <span className="block text-grafite/60">Rosto e documento aparecendo.</span>
                </span>
                <span className="shrink-0 text-xs font-bold underline">{selfie ? "✓ Trocar" : "Tirar"}</span>
                <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => setSelfie(e.target.files?.[0] ?? null)} />
              </label>
            </li>
          </ol>
          <p className="text-xs text-grafite/50">
            Só a equipe do NaRota vê as fotos, por poucos minutos, e elas são apagadas logo depois da conferência. Fica guardado só se foi aprovado.
          </p>
          {erro && <p className="text-sm text-red-700">{erro}</p>}
          <button type="button" onClick={mandar} disabled={!doc || !selfie || enviando} className={`${estiloBotao} w-full disabled:opacity-50`}>
            {enviando ? "Enviando…" : "Enviar para conferir"}
          </button>
        </div>
      )}
    </Cartao>
  );
}
