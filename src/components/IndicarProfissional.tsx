"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { OpcoesCategoria, OpcoesRegiao } from "./OpcoesCatalogo";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

/** Texto do convite que o próprio cliente pode mandar para o profissional. */
function convite(nomeProfissional: string, quem: string) {
  const primeiro = nomeProfissional.trim().split(" ")[0];
  const de = quem.trim() ? `${quem.trim().split(" ")[0]} aqui! ` : "";
  return `Oi${primeiro ? `, ${primeiro}` : ""}! ${de}Indiquei você no NaRota, um site de profissionais do DF. Anunciar é grátis, o cliente te chama direto no WhatsApp e ninguém fica com parte do seu serviço. Leva 5 minutos: ${location.origin}/ofereco`;
}

/** Abre o WhatsApp com o convite: no número do profissional, ou para a pessoa escolher o contato. */
function abrirWhatsapp(texto: string, telefone?: string) {
  const numero = telefone?.replace(/\D/g, "") ?? "";
  const para = numero.length >= 10 ? (numero.startsWith("55") ? numero : `55${numero}`) : "";
  window.open(`https://wa.me/${para}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
}

/** "Indicar um profissional": o cliente indica quem ele confia, e a equipe (ou ele mesmo) convida. */
export function IndicarProfissional({ categoriaInicial = "" }: { categoriaInicial?: string }) {
  const [f, setF] = useState({ nome: "", telefone: "", categoria: categoriaInicial, regiao: "", motivo: "", quemIndicou: "" });
  const [publicar, setPublicar] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState<null | { situacao: "nova" | "no_site" | "repetida"; perfilId: string | null }>(null);
  const isca = useRef<HTMLInputElement>(null);
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function mandar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    const r = await enviar<{ ok: boolean; situacao: "nova" | "no_site" | "repetida"; perfilId: string | null }>("/api/indicar", { ...f, publicar, site: isca.current?.value });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    setPronto({ situacao: r.dados.situacao, perfilId: r.dados.perfilId });
    window.scrollTo({ top: 0 });
  }

  if (pronto)
    return (
      <Cartao className="mx-auto max-w-lg text-center">
        <p className="text-4xl" aria-hidden="true">🙌</p>
        <h2 className="mt-2 text-2xl font-extrabold">Obrigado pela indicação!</h2>
        <p className="mt-2 text-sm text-grafite/60">
          {pronto.situacao === "repetida"
            ? `Você já tinha indicado ${f.nome.split(" ")[0]}. Obrigado de novo!`
            : pronto.situacao === "no_site"
              ? `${f.nome.split(" ")[0]} já anuncia no NaRota, e a sua indicação já conta no perfil.`
              : `A equipe do NaRota vai chamar ${f.nome.split(" ")[0]} no WhatsApp e contar que foi você quem indicou. Quer avisar agora? Um recado seu dá mais confiança.`}
        </p>
        {pronto.situacao === "no_site" && pronto.perfilId ? (
          <Link href={`/profissional/${pronto.perfilId}`} className={`${estiloBotao} mt-5 w-full`}>Ver o perfil</Link>
        ) : (
          <button type="button" onClick={() => abrirWhatsapp(convite(f.nome, f.quemIndicou), f.telefone)} className={`${estiloBotao} mt-5 w-full`}>
            Mandar o convite pelo WhatsApp
          </button>
        )}
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setF({ ...f, nome: "", telefone: "", motivo: "" });
              setPronto(null);
            }}
            className={estiloBotaoClaro}
          >
            Indicar outro profissional
          </button>
          <Link href="/buscar" className={estiloBotaoClaro}>Ver profissionais</Link>
        </div>
      </Cartao>
    );

  return (
    <Cartao className="mx-auto max-w-lg">
      <form onSubmit={mandar} className="relative space-y-4">
        <CampoIsca ref={isca} />
        <div>
          <label htmlFor="i-cat" className="font-semibold">O que ele ou ela faz?</label>
          <select id="i-cat" required value={f.categoria} onChange={muda("categoria")} className={`${estiloCampo} mt-1`}>
            <option value="">Escolha</option>
            <OpcoesCategoria />
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="i-nome" className="font-semibold">Nome do profissional</label>
            <input id="i-nome" required minLength={2} maxLength={60} value={f.nome} onChange={muda("nome")} placeholder="Ex.: Dona Maria" className={`${estiloCampo} mt-1`} />
          </div>
          <div>
            <label htmlFor="i-tel" className="font-semibold">WhatsApp dele</label>
            <input id="i-tel" required inputMode="tel" value={f.telefone} onChange={muda("telefone")} placeholder="(61) 99999-0000" className={`${estiloCampo} mt-1`} />
          </div>
        </div>
        <div>
          <label htmlFor="i-reg" className="font-semibold">Onde atende? (opcional)</label>
          <select id="i-reg" value={f.regiao} onChange={muda("regiao")} className={`${estiloCampo} mt-1`}>
            <option value="">Não sei</option>
            <OpcoesRegiao />
          </select>
        </div>
        <div>
          <label htmlFor="i-motivo" className="font-semibold">Por que você indica? (opcional)</label>
          <textarea id="i-motivo" maxLength={300} rows={2} value={f.motivo} onChange={muda("motivo")} placeholder="Ex.: faz faxina lá em casa há 3 anos, muito caprichosa." className={`${estiloCampo} mt-1`} />
        </div>
        <div>
          <label htmlFor="i-quem" className="font-semibold">Seu nome</label>
          <input id="i-quem" required minLength={2} maxLength={60} autoComplete="given-name" value={f.quemIndicou} onChange={muda("quemIndicou")} className={`${estiloCampo} mt-1`} />
          <p className="mt-1 text-xs text-grafite/50">Contamos ao profissional quem indicou. Usamos o WhatsApp dele só para mandar o convite.</p>
        </div>
        <label className="flex items-start gap-2 text-sm text-grafite/70">
          <input type="checkbox" checked={publicar} onChange={(e) => setPublicar(e.target.checked)} className="mt-1" />
          Pode mostrar no perfil do profissional o meu primeiro nome e o motivo da indicação.
        </label>
        <p className="text-xs text-grafite/50">
          Ao indicar, você declara que conhece o profissional e aceita os <Link href="/termos" className="underline" target="_blank">Termos</Link> e a{" "}
          <Link href="/privacidade" className="underline" target="_blank">Política de Privacidade</Link>.
        </p>
        {erro && <p role="alert" className="font-semibold text-red-700">{erro}</p>}
        <button disabled={enviando} className={`${estiloBotao} w-full disabled:opacity-50`}>{enviando ? "Enviando…" : "Indicar profissional"}</button>
        <button
          type="button"
          onClick={() => abrirWhatsapp(convite(f.nome, f.quemIndicou), f.telefone)}
          className="w-full text-center text-sm font-semibold underline underline-offset-4"
        >
          Prefiro mandar o convite eu mesmo pelo WhatsApp
        </button>
      </form>
    </Cartao>
  );
}
