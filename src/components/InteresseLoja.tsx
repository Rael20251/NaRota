"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { OFERTA_LOJA, ramos } from "@/lib/lojas";
import { EscolherRegioes } from "./EscolherRegioes";
import { CampoIsca, Cartao, estiloBotao, estiloCampo } from "./ui";

/** Formulário de interesse da loja: a equipe recebe e chama no WhatsApp. */
export function InteresseLoja() {
  const [f, setF] = useState({ nome: "", responsavel: "", telefone: "", ramo: "" });
  const [regioes, setRegioes] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState(false);
  const isca = useRef<HTMLInputElement>(null);
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function mandar(e: React.FormEvent) {
    e.preventDefault();
    if (!regioes.length) return setErro("Escolha pelo menos uma região.");
    setEnviando(true);
    setErro("");
    const r = await enviar("/api/lojas", { ...f, regioes, site: isca.current?.value });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    setPronto(true);
  }

  if (pronto)
    return (
      <Cartao className="text-center">
        <div role="status">
          <h3 className="titulo-cartao">Recebemos, {f.responsavel.trim().split(" ")[0]}!</h3>
          <p className="mt-2 text-sm text-grafite/70">A equipe do NaRota vai chamar você no WhatsApp para montar a página da {f.nome.trim()}. Nada é cobrado agora.</p>
        </div>
      </Cartao>
    );

  return (
    <Cartao>
      <form onSubmit={mandar} className="relative space-y-4">
        <CampoIsca ref={isca} />
        <div>
          <label htmlFor="l-nome" className="font-semibold">Nome da loja</label>
          <input id="l-nome" required minLength={2} maxLength={60} autoComplete="organization" value={f.nome} onChange={muda("nome")} className={`${estiloCampo} mt-1`} />
        </div>
        <div>
          <label htmlFor="l-ramo" className="font-semibold">O que a loja vende?</label>
          <select id="l-ramo" required value={f.ramo} onChange={muda("ramo")} className={`${estiloCampo} mt-1`}>
            <option value="">Escolha</option>
            {ramos.map((r) => <option key={r.slug} value={r.slug}>{r.nome}</option>)}
          </select>
        </div>
        <fieldset>
          <legend className="font-semibold">Onde quer aparecer? <span className="font-normal text-grafite/60">(até {OFERTA_LOJA.maxRegioes} regiões)</span></legend>
          <EscolherRegioes valor={regioes} mudar={setRegioes} maximo={OFERTA_LOJA.maxRegioes} />
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="l-resp" className="font-semibold">Seu nome</label>
            <input id="l-resp" required minLength={2} maxLength={60} autoComplete="name" value={f.responsavel} onChange={muda("responsavel")} className={`${estiloCampo} mt-1`} />
          </div>
          <div>
            <label htmlFor="l-tel" className="font-semibold">WhatsApp</label>
            <input id="l-tel" required inputMode="tel" autoComplete="tel" value={f.telefone} onChange={muda("telefone")} placeholder="(61) 99999-0000" className={`${estiloCampo} mt-1`} />
          </div>
        </div>
        <p className="text-xs text-grafite/60">
          Usamos estes dados só para falar da parceria. Veja a <Link href="/privacidade" className="underline" target="_blank">Política de Privacidade</Link>.
        </p>
        {erro && <p role="alert" className="font-semibold text-red-700">{erro}</p>}
        <button disabled={enviando} className={`${estiloBotao} w-full`}>{enviando ? "Enviando…" : "Quero o mês grátis"}</button>
      </form>
    </Cartao>
  );
}
