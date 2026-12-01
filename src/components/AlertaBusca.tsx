"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { CampoIsca, estiloBotaoEscuro, estiloCampo } from "./ui";

type Criterios = { tipo: "perfil" | "vaga"; categoria?: string; regiao?: string; dia?: string; tipoVaga?: string; termo?: string };

/** "Me avise quando aparecer": salva os filtros da busca e manda e-mail quando surgir algo compatível. */
export function AlertaBusca({ criterios, descricao }: { criterios: Criterios; descricao: string }) {
  const [email, setEmail] = useState("");
  const [aceite, setAceite] = useState(false);
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | "confirmar">("");
  const [erro, setErro] = useState("");
  const isca = useRef<HTMLInputElement>(null);
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && aceite;

  if (estado === "confirmar") {
    return (
      <p className="mt-4 rounded-xl bg-limao-claro p-3 text-sm font-semibold">
        Quase lá: mandamos um e-mail para {email.trim()}. Abra o link dele para confirmar o alerta “{descricao}”.
      </p>
    );
  }
  if (estado === "ok") {
    return (
      <p className="mt-4 rounded-xl bg-limao-claro p-3 text-sm font-semibold">
        Pronto. Avisamos por e-mail quando aparecer algo para “{descricao}”. Cada e-mail traz um link para cancelar.
      </p>
    );
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valido) return;
        setEstado("enviando");
        setErro("");
        const limpo = Object.fromEntries(Object.entries(criterios).map(([k, v]) => [k, v || null]));
        const r = await enviar<{ confirmar?: boolean }>("/api/alertas", { ...limpo, tipo: criterios.tipo, email: email.trim(), consentimento: true, site: isca.current?.value });
        if (!r.ok) {
          setEstado("");
          return setErro(r.erro);
        }
        setEstado(r.dados?.confirmar ? "confirmar" : "ok");
      }}
      className="relative mx-auto mt-6 max-w-md border-t border-black/5 pt-5 text-left"
    >
      <CampoIsca ref={isca} />
      <p className="font-bold">Me avise quando aparecer</p>
      <p className="text-sm text-grafite/60">Alerta para: {descricao}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="alerta-email">Seu e-mail</label>
        <input
          id="alerta-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
          className={estiloCampo}
        />
        <button disabled={!valido || estado === "enviando"} className={`${estiloBotaoEscuro} shrink-0`}>
          {estado === "enviando" ? "Salvando…" : "Criar alerta"}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs text-grafite/70">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 h-4 w-4 accent-grafite" />
        <span>
          Quero receber e-mails do NaRota sobre esta busca. Posso cancelar quando quiser pelo link do e-mail. Veja a{" "}
          <Link href="/privacidade" className="underline" target="_blank">Política de Privacidade</Link>.
        </span>
      </label>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
    </form>
  );
}
