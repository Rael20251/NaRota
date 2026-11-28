"use client";

import Link from "next/link";
import { useState } from "react";
import { Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

export function Entrar() {
  const [etapa, setEtapa] = useState<"numero" | "codigo" | "ok">("numero");
  const [numero, setNumero] = useState("");
  const [codigo, setCodigo] = useState("");
  const digitos = numero.replace(/\D/g, "");

  return (
    <Cartao className="mx-auto max-w-md">
      {etapa === "numero" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (digitos.length >= 10) setEtapa("codigo");
          }}
        >
          <h2 className="text-xl font-extrabold">Entre com seu WhatsApp</h2>
          <p className="mt-1 text-sm text-grafite/60">Sem senha. Mandamos um código de 6 números para o seu WhatsApp.</p>
          <label className="mt-4 block text-sm font-semibold">
            Número com DDD
            <input inputMode="tel" autoComplete="tel" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="(61) 9 0000-0000" className={`${estiloCampo} mt-1`} />
          </label>
          <button disabled={digitos.length < 10} className={`${estiloBotao} mt-5 w-full`}>Receber código</button>
        </form>
      )}
      {etapa === "codigo" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (codigo.length === 6) setEtapa("ok");
          }}
        >
          <h2 className="text-xl font-extrabold">Digite o código</h2>
          <p className="mt-1 text-sm text-grafite/60">Enviamos para {numero}. Na demonstração, qualquer código de 6 números funciona.</p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
            className={`${estiloCampo} mt-4 text-center text-2xl font-bold tracking-[0.5em]`}
            aria-label="Código de 6 números"
          />
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => setEtapa("numero")} className={estiloBotaoClaro}>Trocar número</button>
            <button disabled={codigo.length !== 6} className={`${estiloBotao} flex-1`}>Entrar</button>
          </div>
        </form>
      )}
      {etapa === "ok" && (
        <div className="text-center">
          <p className="text-4xl" aria-hidden="true">👋</p>
          <h2 className="mt-2 text-xl font-extrabold">Você entrou</h2>
          <p className="mt-1 text-sm text-grafite/60">O que quer fazer agora?</p>
          <div className="mt-5 grid gap-2">
            <Link href="/ofereco" className={estiloBotao}>Criar ou editar meu perfil</Link>
            <Link href="/contratar" className={estiloBotaoClaro}>Publicar uma vaga</Link>
            <Link href="/buscar" className={estiloBotaoClaro}>Buscar profissional</Link>
          </div>
        </div>
      )}
    </Cartao>
  );
}
