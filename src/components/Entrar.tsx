"use client";

import Link from "next/link";
import { useState } from "react";
import { KeyRound, MailCheck } from "lucide-react";
import { enviar } from "@/lib/enviar";
import { Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

type Props = {
  /** Login ligado no servidor (chave pública do Supabase configurada). */
  ativo: boolean;
  google: boolean;
  email: boolean;
  proximo: string;
  erro?: string;
};

const mensagensErro: Record<string, string> = {
  link: "O link venceu ou já foi usado. Peça um código novo.",
  google: "Não deu para entrar com o Google agora. Tente pelo e-mail.",
};

export function Entrar({ ativo, google, email: comEmail, proximo, erro: erroInicial }: Props) {
  const [etapa, setEtapa] = useState<"email" | "codigo">("email");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(erroInicial ? (mensagensErro[erroInicial] ?? "Não deu certo. Tente de novo.") : "");
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  if (!ativo) {
    return (
      <Cartao className="mx-auto max-w-md text-center">
        <h2 className="text-xl font-extrabold">Login em breve</h2>
        <p className="mt-2 text-sm text-grafite/60">
          Por enquanto dá para anunciar e publicar vagas sem conta. Tudo passa por uma revisão rápida antes de aparecer.
        </p>
        <div className="mt-5 grid gap-2">
          <Link href="/ofereco" className={estiloBotao}>Anunciar meu trabalho</Link>
          <Link href="/contratar" className={estiloBotaoClaro}>Publicar uma vaga</Link>
        </div>
      </Cartao>
    );
  }

  async function pedirCodigo() {
    setEnviando(true);
    setErro("");
    const r = await enviar("/api/entrar/codigo", { email: email.trim(), proximo });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    setCodigo("");
    setEtapa("codigo");
  }

  async function conferir() {
    setEnviando(true);
    setErro("");
    const r = await enviar("/api/entrar/verificar", { email: email.trim(), codigo });
    if (!r.ok) {
      setEnviando(false);
      return setErro(r.erro);
    }
    window.location.assign(proximo);
  }

  return (
    <Cartao className="mx-auto max-w-md">
      {etapa === "email" && (
        <>
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-[20px] bg-limao-claro">
            <KeyRound aria-hidden="true" className="h-7 w-7 text-verde" />
          </span>
          <h2 className="text-xl font-extrabold">Entre ou crie sua conta</h2>
          <p className="mt-1 text-sm text-grafite/60">É grátis e sem senha. A conta serve para anunciar, publicar vagas e ser motorista parceiro.</p>
          {google && (
            <a href={`/auth/google?proximo=${encodeURIComponent(proximo)}`} className={`${estiloBotaoClaro} mt-5 w-full bg-white ring-1 ring-linha hover:bg-nevoa`}>
              <LogoGoogle />
              Continuar com Google
            </a>
          )}
          {google && comEmail && (
            <p className="my-4 flex items-center gap-3 text-xs font-semibold text-grafite/40">
              <span className="h-px flex-1 bg-linha" />
              ou
              <span className="h-px flex-1 bg-linha" />
            </p>
          )}
          {comEmail && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (emailValido) pedirCodigo();
              }}
              className={google ? "" : "mt-5"}
            >
              <label className="block text-sm font-semibold">
                Seu e-mail
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                  className={`${estiloCampo} mt-1`}
                />
              </label>
              <button disabled={!emailValido || enviando} className={`${estiloBotao} mt-4 w-full`}>
                {enviando ? "Enviando…" : "Receber código por e-mail"}
              </button>
            </form>
          )}
          <p className="mt-4 text-xs text-grafite/50">Entrar pelo WhatsApp chega em breve.</p>
        </>
      )}
      {etapa === "codigo" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (codigo.length >= 6) conferir();
          }}
        >
          <span className="mb-4 grid h-14 w-14 animate-entra place-items-center rounded-[20px] bg-limao-claro">
            <MailCheck aria-hidden="true" className="h-7 w-7 text-verde" />
          </span>
          <h2 className="text-xl font-extrabold">Digite o código</h2>
          <p className="mt-1 text-sm text-grafite/60">
            Mandamos um código para <b>{email.trim()}</b>. Se não chegar em 1 minuto, olhe o spam. Tocar no link do e-mail também funciona.
          </p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
            className={`${estiloCampo} mt-4 text-center text-2xl font-bold tracking-[0.4em]`}
            aria-label="Código do e-mail"
          />
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => setEtapa("email")} className={estiloBotaoClaro}>Trocar e-mail</button>
            <button disabled={codigo.length < 6 || enviando} className={`${estiloBotao} flex-1`}>
              {enviando ? "Entrando…" : "Entrar"}
            </button>
          </div>
          <button type="button" onClick={pedirCodigo} disabled={enviando} className="mt-4 text-sm font-semibold underline">
            Mandar outro código
          </button>
        </form>
      )}
      {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
      <p className="mt-5 text-xs text-grafite/50">
        Ao entrar, você aceita os <Link href="/termos" className="underline">Termos</Link> e a{" "}
        <Link href="/privacidade" className="underline">Política de Privacidade</Link>.
      </p>
    </Cartao>
  );
}

function LogoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6.1C12.3 13.7 17.6 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z" />
      <path fill="#FBBC05" d="M10.4 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.2-13.6-10l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}
