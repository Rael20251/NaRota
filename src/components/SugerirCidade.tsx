"use client";

import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { CampoIsca, estiloBotao, estiloCampo } from "./ui";

const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

/** "Sugira sua cidade": vai para a lista da próxima expansão no /admin. */
export function SugerirCidade({ cidadeInicial = "", ufInicial = "" }: { cidadeInicial?: string; ufInicial?: string }) {
  const [f, setF] = useState({ cidade: cidadeInicial, uf: UFS.includes(ufInicial) ? ufInicial : "", nome: "", contato: "", recado: "" });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState(false);
  const isca = useRef<HTMLInputElement>(null);
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function mandar(e: React.FormEvent) {
    e.preventDefault();
    if (!f.uf) return setErro("Escolha o estado.");
    setEnviando(true);
    setErro("");
    const r = await enviar("/api/sugestao-cidade", { ...f, site: isca.current?.value });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    setPronto(true);
  }

  if (pronto)
    return (
      <div className="mt-6 rounded-2xl bg-limao-claro p-4 text-center">
        <p className="font-bold">Recebemos! Obrigado 💚</p>
        <p className="mt-1 text-sm text-grafite/70">
          {f.cidade} entrou na nossa lista para a próxima expansão.{f.contato ? " Avisamos você quando chegar." : ""}
        </p>
      </div>
    );

  return (
    <form onSubmit={mandar} className="relative mt-6 space-y-3 rounded-2xl bg-nevoa p-4 text-left">
      <div>
        <h3 className="titulo-cartao">Quer o NaRota na sua cidade?</h3>
        <p className="text-sm text-grafite/60">Conte de onde você fala. As cidades mais pedidas entram primeiro na próxima expansão.</p>
      </div>
      <div className="grid grid-cols-[1fr_6rem] gap-2">
        <label className="block text-sm font-semibold">
          Cidade
          <input required minLength={2} maxLength={60} value={f.cidade} onChange={muda("cidade")} className={`${estiloCampo} mt-1`} placeholder="Ex.: Goiânia" />
        </label>
        <label className="block text-sm font-semibold">
          Estado
          <select required value={f.uf} onChange={muda("uf")} className={`${estiloCampo} mt-1 px-3`}>
            <option value="">UF</option>
            {UFS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Seu nome <span className="font-normal text-grafite/50">(opcional)</span>
        <input maxLength={60} value={f.nome} onChange={muda("nome")} className={`${estiloCampo} mt-1`} />
      </label>
      <label className="block text-sm font-semibold">
        WhatsApp ou e-mail para avisarmos <span className="font-normal text-grafite/50">(opcional)</span>
        <input maxLength={80} value={f.contato} onChange={muda("contato")} className={`${estiloCampo} mt-1`} />
      </label>
      <label className="block text-sm font-semibold">
        Recado <span className="font-normal text-grafite/50">(opcional)</span>
        <textarea maxLength={400} rows={2} value={f.recado} onChange={muda("recado")} className={`${estiloCampo} mt-1`} placeholder="Ex.: aqui falta diarista de confiança" />
      </label>
      <CampoIsca ref={isca} />
      {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
      <button type="submit" disabled={enviando} className={`${estiloBotao} w-full`}>{enviando ? "Enviando…" : "Sugerir minha cidade"}</button>
      <p className="text-xs text-grafite/50">Usamos o contato só para avisar quando o NaRota chegar aí. A sugestão é apagada depois de 1 ano.</p>
    </form>
  );
}
