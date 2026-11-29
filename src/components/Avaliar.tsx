"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

const criterios = {
  profissional: ["Pontualidade", "Respondeu rápido", "Qualidade do serviço", "Comunicação", "Organização", "Profissionalismo"],
  contratante: ["Respeito", "Combinado claro", "Boas condições de trabalho", "Pagou o combinado"],
};

export function Avaliar({ id, papel, nome, token }: { id: string; papel: "profissional" | "contratante"; nome: string; token?: string | null }) {
  const [nota, setNota] = useState(0);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const isca = useRef<HTMLInputElement>(null);

  async function enviarAvaliacao() {
    setEnviando(true);
    setErro("");
    const r = await enviar("/api/avaliacoes", { pedidoId: id, ...(token ? { token } : {}), nota, criterios: marcados, comentario, site: isca.current?.value });
    setEnviando(false);
    if (r.ok) setEnviado(true);
    else setErro(r.erro);
  }

  if (enviado) {
    return (
      <Cartao className="mx-auto max-w-lg text-center">
        <p className="text-4xl" aria-hidden="true">⭐</p>
        <h2 className="mt-2 text-2xl font-extrabold">Avaliação enviada</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-grafite/60">
          Ela fica guardada até {papel === "profissional" ? nome : "o cliente"} também avaliar, ou até 14 dias. Assim ninguém avalia
          depois de ver a nota do outro.
        </p>
        <Link href="/" className={`${estiloBotaoClaro} mt-5`}>Voltar ao início</Link>
      </Cartao>
    );
  }

  return (
    <Cartao className="relative mx-auto max-w-lg">
      <CampoIsca ref={isca} />
      <p className="text-sm font-semibold text-grafite/60">Serviço concluído</p>
      <h2 className="mt-1 text-2xl font-extrabold">Como foi com {papel === "profissional" ? nome : "o cliente"}?</h2>
      <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Nota de 1 a 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={nota === n}
            aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
            onClick={() => setNota(n)}
            className={`text-4xl transition ${n <= nota ? "text-amber-500" : "text-grafite/15 hover:text-amber-300"}`}
          >
            ★
          </button>
        ))}
      </div>
      <p className="mt-5 text-sm font-semibold">O que foi bom? <span className="font-normal text-grafite/50">(marque quantos quiser)</span></p>
      <div className="mt-2 flex flex-wrap gap-2">
        {criterios[papel].map((c) => {
          const ativo = marcados.includes(c);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={ativo}
              onClick={() => setMarcados(ativo ? marcados.filter((x) => x !== c) : [...marcados, c])}
              className={`rounded-full px-3 py-1.5 text-sm font-bold ring-1 ${
                ativo ? "bg-grafite text-limao ring-grafite" : "bg-white ring-black/10 hover:ring-grafite"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>
      <label className="mt-5 block text-sm font-semibold">
        Comentário <span className="font-normal text-grafite/50">(opcional)</span>
        <textarea
          value={comentario}
          onChange={(e) => setComentario(e.target.value.slice(0, 1000))}
          rows={3}
          placeholder="Conte o que aconteceu no serviço. Evite dados pessoais e acusações."
          className={`${estiloCampo} mt-1`}
        />
      </label>
      <button disabled={!nota || enviando} onClick={enviarAvaliacao} className={`${estiloBotao} mt-5 w-full`}>
        {enviando ? "Enviando…" : "Enviar avaliação"}
      </button>
      {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
      <p className="mt-3 text-xs text-grafite/50">
        A outra pessoa pode responder publicamente. Avaliações com ofensas ou dados pessoais são removidas.
      </p>
    </Cartao>
  );
}
