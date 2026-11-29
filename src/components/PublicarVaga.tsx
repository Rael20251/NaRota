"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { OpcoesCategoria, OpcoesRegiao } from "./OpcoesCatalogo";
import { enviar } from "@/lib/enviar";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

export function PublicarVaga({ inicial }: { inicial?: { quem: string; zap: string } }) {
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvoDeVerdade, setSalvoDeVerdade] = useState(false);
  const isca = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    quem: inicial?.quem ?? "",
    titulo: "",
    categoria: "",
    regiao: "",
    quando: "",
    valor: "",
    unidade: "por diária",
    descricao: "",
    requisitos: "",
    zap: inicial?.zap ?? "",
    aceite: false,
  });
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const valido = f.quem && f.categoria && f.regiao && f.titulo && f.quando && f.descricao && f.zap.replace(/\D/g, "").length >= 10 && f.aceite;

  async function publicar() {
    setEnviando(true);
    setErro("");
    const valor = f.valor.trim() ? Math.round(Number(f.valor.replace(/[^\d,.]/g, "").replace(",", "."))) : null;
    const { zap, valor: _v, ...resto } = f;
    const r = await enviar<{ id: string }>("/api/vagas", { ...resto, telefone: zap, valor: Number.isFinite(valor) ? valor : null, site: isca.current?.value });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    setSalvoDeVerdade(r.dados.id !== "demo");
    setEnviado(true);
  }

  if (enviado) {
    return (
      <Cartao className="mx-auto max-w-2xl text-center">
        <p className="text-5xl" aria-hidden="true">📣</p>
        <h2 className="mt-2 text-2xl font-extrabold">Oportunidade enviada!</h2>
        <p className="mx-auto mt-2 max-w-md text-grafite/70">
          {salvoDeVerdade
            ? "Ela aparece em “Procuro trabalho” depois de uma revisão rápida, e os interessados te chamam no WhatsApp."
            : "Na versão de demonstração ela não é salva. Na versão real, aparece em “Procuro trabalho” depois de uma revisão rápida."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/destaque#vaga" className={estiloBotao}>Destacar a vaga</Link>
          <Link href="/buscar" className={estiloBotaoClaro}>Buscar profissionais agora</Link>
        </div>
      </Cartao>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valido) publicar();
      }}
      className="relative mx-auto max-w-2xl"
    >
      <CampoIsca ref={isca} />
      <Cartao>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">
            Quem está contratando
            <input value={f.quem} onChange={muda("quem")} placeholder="Ex.: Família na Asa Sul, Buffet Ipê, Condomínio X" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            O que você precisa
            <input value={f.titulo} onChange={muda("titulo")} placeholder="Ex.: Garçom para festa de aniversário" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Área
            <select value={f.categoria} onChange={muda("categoria")} className={`${estiloCampo} mt-1`}>
              <option value="" disabled>Escolha</option>
              <OpcoesCategoria />
            </select>
          </label>
          <label className="text-sm font-semibold">
            Cidade
            <select value={f.regiao} onChange={muda("regiao")} className={`${estiloCampo} mt-1`}>
              <option value="" disabled>Escolha</option>
              <OpcoesRegiao />
            </select>
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Data e horário
            <input value={f.quando} onChange={muda("quando")} placeholder="Ex.: Sábado, 12/12, das 18h às 23h" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Pagamento (R$)
            <input inputMode="numeric" value={f.valor} onChange={muda("valor")} placeholder="Ex.: 150" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Por
            <select value={f.unidade} onChange={muda("unidade")} className={`${estiloCampo} mt-1`}>
              {["por diária", "por hora", "pelo evento", "por plantão", "por mês"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Descrição
            <textarea value={f.descricao} onChange={muda("descricao")} rows={4} placeholder="O que a pessoa vai fazer, o que precisa levar, como chegar…" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Requisitos <span className="font-normal text-grafite/50">(opcional)</span>
            <input value={f.requisitos} onChange={muda("requisitos")} placeholder="Ex.: experiência em eventos" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Seu WhatsApp
            <input inputMode="tel" value={f.zap} onChange={muda("zap")} placeholder="(61) 9 0000-0000" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" checked={f.aceite} onChange={muda("aceite")} className="mt-1 h-4 w-4 accent-grafite" />
            <span>
              Aceito os <Link href="/termos" className="underline" target="_blank">Termos</Link>. A vaga é real, o valor informado é o
              que vou pagar, e não vou cobrar nada de quem se candidatar.
            </span>
          </label>
        </div>
        <button disabled={!valido || enviando} className={`${estiloBotao} mt-6 w-full sm:w-auto`}>
          {enviando ? "Publicando…" : "Publicar de graça"}
        </button>
        {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
      </Cartao>
    </form>
  );
}
