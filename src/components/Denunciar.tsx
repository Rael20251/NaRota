"use client";

import Link from "next/link";
import { useState } from "react";
import { Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

const motivos = [
  "Perfil ou vaga falsa",
  "Golpe ou pedido de dinheiro adiantado",
  "Discriminação ou assédio",
  "Serviço ilegal",
  "Informação enganosa",
  "Outro",
];

export function Denunciar({ alvo }: { alvo: string }) {
  const [motivo, setMotivo] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [enviado, setEnviado] = useState(false);
  if (enviado)
    return (
      <Cartao className="mx-auto max-w-lg text-center">
        <h2 className="text-2xl font-extrabold">Denúncia recebida</h2>
        <p className="mt-2 text-sm text-grafite/60">A equipe revisa em até 2 dias úteis. Em caso de risco imediato, procure a polícia (190).</p>
        <Link href="/" className={`${estiloBotaoClaro} mt-5`}>Voltar ao início</Link>
      </Cartao>
    );
  return (
    <Cartao className="mx-auto max-w-lg">
      <h2 className="text-xl font-extrabold">Denunciar {alvo}</h2>
      <fieldset className="mt-4 grid gap-2">
        <legend className="sr-only">Motivo</legend>
        {motivos.map((m) => (
          <label key={m} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-black/10 has-[:checked]:bg-limao/30 has-[:checked]:ring-grafite">
            <input type="radio" name="motivo" value={m} checked={motivo === m} onChange={() => setMotivo(m)} className="accent-grafite" />
            {m}
          </label>
        ))}
      </fieldset>
      <label className="mt-4 block text-sm font-semibold">
        O que aconteceu? <span className="font-normal text-grafite/50">(opcional)</span>
        <textarea value={detalhe} onChange={(e) => setDetalhe(e.target.value)} rows={3} className={`${estiloCampo} mt-1`} />
      </label>
      <button disabled={!motivo} onClick={() => setEnviado(true)} className={`${estiloBotao} mt-5 w-full`}>Enviar denúncia</button>
    </Cartao>
  );
}
