"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { guardarContato } from "@/lib/meus";
import { nomeCategoria } from "@/lib/catalogo";
import { EscolhaComBusca } from "./EscolhaComBusca";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloCampo, Falta } from "./ui";

type Escolhido = { perfilId: string; nome: string; pedidoId: string | null };

/** Formulário "Pedir orçamento para vários". */
export function PedirOrcamento({ categoriaInicial = "", regiaoInicial = "", descricaoInicial = "" }: { categoriaInicial?: string; regiaoInicial?: string; descricaoInicial?: string }) {
  const [f, setF] = useState({ categoria: categoriaInicial, regiao: regiaoInicial, descricao: descricaoInicial, quando: "", nome: "", telefone: "" });
  const [aceite, setAceite] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [escolhidos, setEscolhidos] = useState<Escolhido[] | null>(null);
  const isca = useRef<HTMLInputElement>(null);
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function mandar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    const r = await enviar<{ escolhidos: Escolhido[] }>("/api/orcamentos", { ...f, aceite, site: isca.current?.value });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    for (const p of r.dados.escolhidos)
      if (p.pedidoId) guardarContato({ pedidoId: p.pedidoId, perfilId: p.perfilId, titulo: `${p.nome} · ${nomeCategoria(f.categoria)}`, em: new Date().toISOString() });
    setEscolhidos(r.dados.escolhidos);
  }

  if (escolhidos)
    return (
      <Cartao className="text-center">
        {escolhidos.length ? (
          <>
            <p className="text-4xl" aria-hidden="true">📨</p>
            <h2 className="mt-2 titulo-destaque">Pedido enviado para {escolhidos.length} {escolhidos.length === 1 ? "profissional" : "profissionais"}</h2>
            <p className="mt-2 text-sm text-grafite/60">Eles vão te chamar no WhatsApp. Compare e escolha com calma.</p>
            <ul className="mt-4 space-y-2 text-left">
              {escolhidos.map((p) => (
                <li key={p.perfilId} className="flex items-center justify-between gap-3 rounded-xl bg-nevoa px-4 py-3">
                  <span className="font-semibold">{p.nome}</span>
                  <Link href={`/profissional/${p.perfilId}`} className="text-sm underline">Ver perfil</Link>
                </li>
              ))}
            </ul>
            <Link href="/meus" className={`${estiloBotaoClaro} mt-5`}>Acompanhar em Meus profissionais</Link>
          </>
        ) : (
          <>
            <p className="text-4xl" aria-hidden="true">🤝</p>
            <h2 className="mt-2 titulo-destaque">Recebemos seu pedido!</h2>
            <p className="mt-2 text-sm text-grafite/60">
              Ainda não há {nomeCategoria(f.categoria).toLowerCase()} publicado nessa região. A equipe do NaRota vai procurar alguém de confiança perto de você e te chamar no WhatsApp {f.telefone && <b className="text-grafite">{f.telefone}</b>}.
            </p>
            <Link href={`/buscar?categoria=${f.categoria}`} className={`${estiloBotaoClaro} mt-5`}>Ver outros profissionais</Link>
          </>
        )}
      </Cartao>
    );

  return (
    <Cartao>
      <form onSubmit={mandar} className="relative space-y-4">
        <CampoIsca ref={isca} />
        <div>
          <label htmlFor="o-cat" className="font-semibold">Que serviço você precisa?</label>
          <EscolhaComBusca tipo="profissao" id="o-cat" valor={f.categoria} aoEscolher={(categoria) => setF((x) => ({ ...x, categoria }))} placeholder="Comece a escrever: diarista, contador…" />
        </div>
        <div>
          <label htmlFor="o-reg" className="font-semibold">Onde?</label>
          <EscolhaComBusca tipo="regiao" id="o-reg" valor={f.regiao} aoEscolher={(regiao) => setF((x) => ({ ...x, regiao }))} placeholder="Comece a escrever: Águas Claras, Gama…" />
        </div>
        <div>
          <label htmlFor="o-desc" className="font-semibold">Conte o que precisa</label>
          <textarea id="o-desc" required minLength={10} maxLength={800} rows={4} value={f.descricao} onChange={muda("descricao")} placeholder="Ex.: faxina completa num apartamento de 2 quartos, com janelas." className={`${estiloCampo} mt-1`} />
        </div>
        <div>
          <label htmlFor="o-quando" className="font-semibold">Para quando? (opcional)</label>
          <input id="o-quando" maxLength={80} value={f.quando} onChange={muda("quando")} placeholder="Ex.: sábado de manhã" className={`${estiloCampo} mt-1`} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="o-nome" className="font-semibold">Seu nome</label>
            <input id="o-nome" required minLength={2} maxLength={60} autoComplete="given-name" value={f.nome} onChange={muda("nome")} className={`${estiloCampo} mt-1`} />
          </div>
          <div>
            <label htmlFor="o-tel" className="font-semibold">Seu WhatsApp</label>
            <input id="o-tel" required inputMode="tel" autoComplete="tel" placeholder="(61) 99999-0000" value={f.telefone} onChange={muda("telefone")} className={`${estiloCampo} mt-1`} />
          </div>
        </div>
        <label className="flex items-start gap-3 text-sm text-grafite/70">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-grafite" />
          <span>
          Aceito que meu nome, meu WhatsApp e este pedido sejam enviados para até 3 profissionais da região (ou, se ainda não houver ninguém, para a equipe do NaRota procurar alguém), que vão me chamar. O NaRota não cobra nada. Li e aceito os{" "}
          <Link href="/termos" className="underline" target="_blank">Termos</Link> e a{" "}
          <Link href="/privacidade" className="underline" target="_blank">Política de Privacidade</Link>.
          </span>
        </label>
        {erro && <p role="alert" className="font-semibold text-red-700">{erro}</p>}
        <button disabled={!aceite || enviando} className={`${estiloBotao} w-full disabled:opacity-50`}>{enviando ? "Enviando…" : "Pedir orçamentos"}</button>
        <Falta itens={[!f.categoria && "serviço", !f.regiao && "cidade", f.descricao.trim().length < 10 && "contar o que precisa", !f.nome.trim() && "seu nome", f.telefone.replace(/\D/g, "").length < 10 && "WhatsApp com DDD", !aceite && "marcar o aceite"]} />
      </form>
    </Cartao>
  );
}
