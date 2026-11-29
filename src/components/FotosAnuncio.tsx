"use client";

import { useRef, useState } from "react";
import type { FotoDaConta } from "@/lib/contas";
import { enviar } from "@/lib/enviar";
import { MAX_FOTOS } from "@/lib/fotos";

/** Reduz a foto no próprio celular (até 1280 px, JPEG) antes de enviar: sobe rápido e gasta pouco dado. */
async function reduzir(arquivo: File): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
  for (const q of [0.82, 0.7, 0.55]) {
    const b = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", q));
    if (b && b.size < 900 * 1024) return b;
  }
  throw new Error("grande");
}

const rotulo = { pendente: "Em revisão", aprovada: "No ar", recusada: "Recusada" } as const;

/** Fotos dos trabalhos do anúncio, dentro de "Minha conta". */
export function FotosAnuncio({ fotos, aoMudar }: { fotos: FotoDaConta[]; aoMudar: () => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const lista = Array.from(e.target.files ?? []).slice(0, MAX_FOTOS - fotos.length);
    e.target.value = "";
    if (!lista.length) return;
    setEnviando(true);
    setErro("");
    for (const arquivo of lista) {
      try {
        const corpo = new FormData();
        corpo.append("foto", await reduzir(arquivo), "foto.jpg");
        const r = await fetch("/api/conta/fotos", { method: "POST", body: corpo });
        if (!r.ok) {
          setErro(((await r.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não deu para enviar a foto.");
          break;
        }
      } catch {
        setErro("Não deu para usar esta foto. Tente outra.");
        break;
      }
    }
    setEnviando(false);
    aoMudar();
  }

  async function apagar(id: string) {
    const r = await enviar("/api/conta/fotos", { id }, "DELETE");
    if (!r.ok) setErro(r.erro);
    aoMudar();
  }

  return (
    <div className="mt-4 rounded-xl bg-nevoa p-4">
      <p className="font-bold">Fotos dos seus trabalhos</p>
      <p className="text-sm text-grafite/60">
        Até {MAX_FOTOS} fotos de serviços que você fez. Perfil com foto passa mais confiança. Cada foto passa por uma revisão rápida.
      </p>
      {fotos.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {fotos.map((f) => (
            <li key={f.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
              <span className="absolute left-1 top-1 rounded-full bg-white/90 px-1.5 text-[10px] font-bold">{rotulo[f.status]}</span>
              <button
                type="button"
                onClick={() => apagar(f.id)}
                aria-label="Apagar foto"
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-grafite text-xs font-bold text-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {fotos.length < MAX_FOTOS && (
        <>
          <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={escolher} />
          <button
            type="button"
            disabled={enviando}
            onClick={() => entrada.current?.click()}
            className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-black/10 disabled:opacity-60"
          >
            {enviando ? "Enviando…" : "+ Adicionar fotos"}
          </button>
        </>
      )}
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
    </div>
  );
}
