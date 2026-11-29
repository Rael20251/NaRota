"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { enviar } from "@/lib/enviar";
import { OpcoesRegiao } from "./OpcoesCatalogo";
import { CampoIsca, Cartao, estiloBotaoEscuro, estiloCampo } from "./ui";

/** "Quero ser motorista parceiro": pedido que entra na fila do /admin. */
export function PedidoMotorista() {
  const [f, setF] = useState({ nome: "", telefone: "", aplicativo: "Uber", carro: "", regiao: "", aceite: false });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState<{ codigo: string; status: string } | null>(null);
  const isca = useRef<HTMLInputElement>(null);
  const valido = f.nome.trim().length >= 2 && f.telefone.replace(/\D/g, "").length >= 10 && f.carro.trim().length >= 2 && f.aceite;

  if (pronto) {
    return (
      <Cartao>
        <p className="text-4xl" aria-hidden="true">🚗</p>
        <h2 className="mt-2 text-xl font-extrabold">{pronto.status === "ativo" ? "Você já é parceiro" : "Pedido recebido"}</h2>
        <p className="mt-2 text-sm text-grafite/70">
          {pronto.status === "ativo"
            ? `Seu código é ${pronto.codigo}.`
            : pronto.status === "recusado"
              ? "Já existe um pedido com este WhatsApp que não foi aprovado. Fale com a equipe pela página de ajuda."
              : `Vamos conferir e falar com você pelo WhatsApp. Depois da aprovação, seu código ${pronto.codigo} passa a valer e você baixa o QR aqui.`}
        </p>
        {pronto.status === "ativo" && (
          <Link href={`/motorista?codigo=${pronto.codigo}`} className={`${estiloBotaoEscuro} mt-4`}>Abrir meu painel</Link>
        )}
      </Cartao>
    );
  }

  return (
    <Cartao className="relative">
      <CampoIsca ref={isca} />
      <h2 className="text-xl font-extrabold">Quero ser motorista parceiro</h2>
      <p className="mt-1 text-sm text-grafite/60">
        Você coloca o adesivo com o QR no encosto do banco. A equipe aprova o pedido e você recebe um código só seu.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valido) return;
          setEnviando(true);
          setErro("");
          const r = await enviar<{ codigo: string; status: string }>("/api/motoristas", { ...f, regiao: f.regiao || null, site: isca.current?.value });
          setEnviando(false);
          if (!r.ok) return setErro(r.erro);
          setPronto(r.dados);
        }}
        className="mt-4 grid gap-3"
      >
        <label className="text-sm font-semibold">
          Seu nome
          <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} autoComplete="name" className={`${estiloCampo} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          WhatsApp
          <input
            inputMode="tel"
            autoComplete="tel"
            value={f.telefone}
            onChange={(e) => setF({ ...f, telefone: e.target.value })}
            placeholder="(61) 9 0000-0000"
            className={`${estiloCampo} mt-1`}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">
            Aplicativo
            <select value={f.aplicativo} onChange={(e) => setF({ ...f, aplicativo: e.target.value })} className={`${estiloCampo} mt-1`}>
              {["Uber", "99", "inDrive", "Mais de um", "Outro"].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">
            Carro
            <input value={f.carro} onChange={(e) => setF({ ...f, carro: e.target.value })} placeholder="Ex.: Onix prata" className={`${estiloCampo} mt-1`} />
          </label>
        </div>
        <label className="text-sm font-semibold">
          Onde mais roda
          <select value={f.regiao} onChange={(e) => setF({ ...f, regiao: e.target.value })} className={`${estiloCampo} mt-1`}>
            <option value="">Vários lugares</option>
            <OpcoesRegiao />
          </select>
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={f.aceite} onChange={(e) => setF({ ...f, aceite: e.target.checked })} className="mt-1 h-4 w-4 accent-grafite" />
          <span>
            Aceito os <Link href="/termos" className="underline" target="_blank">Termos</Link> e que a equipe me chame no WhatsApp sobre o
            programa.
          </span>
        </label>
        <button disabled={!valido || enviando} className={estiloBotaoEscuro}>{enviando ? "Enviando…" : "Enviar pedido"}</button>
        {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
      </form>
    </Cartao>
  );
}
