"use client";

import { useState } from "react";
import type { PedidoIdentidade } from "@/lib/identidade";
import { enviar } from "@/lib/enviar";
import { formatarTelefone } from "@/lib/telefone";
import { Cartao, estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

const MOTIVOS = ["Foto do documento ilegível", "Rosto não aparece na selfie", "Documento não confere com a selfie", "Nome diferente do cadastro", "CPF ou CNPJ não confere com o documento"];

/** Fila da verificação nível 2 no /admin. Os links das imagens valem 10 minutos (recarregue a página se expirar). */
export function IdentidadeAdmin({ fila }: { fila: PedidoIdentidade[] }) {
  const [feitos, setFeitos] = useState<Record<string, string>>({});
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");

  async function decidir(id: string, aprovar: boolean) {
    setErro("");
    const r = await enviar("/api/admin/identidade", { id, aprovar, motivo: aprovar ? undefined : motivo[id] || undefined });
    if (!r.ok) return setErro(r.erro);
    setFeitos((f) => ({ ...f, [id]: aprovar ? "Aprovado: selo nível 2 dado e fotos apagadas." : "Recusado: fotos apagadas e pessoa avisada." }));
  }

  return (
    <Cartao>
      <h2 className="font-extrabold">Identidade para conferir (nível 2)</h2>
      <p className="mt-1 text-sm text-grafite/60">
        Confira se o rosto da selfie é o do documento e se o nome bate com o cadastro. Depois da decisão, as fotos são apagadas.
      </p>
      {erro && <p className="mt-2 text-sm text-red-700">{erro}</p>}
      {fila.length === 0 ? (
        <p className="mt-4 text-sm text-grafite/60">Nenhum pedido esperando.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {fila.map((p) => (
            <li key={p.id} className="rounded-2xl border border-linha p-3">
              <p className="font-bold">{p.nome}</p>
              <p className="text-xs text-grafite/60">
                {p.telefone ? formatarTelefone(p.telefone) : "sem telefone"} · {p.email ?? "sem e-mail"} · enviado em {new Date(p.criadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
              </p>
              {p.documento && <p className="mt-1 text-sm font-semibold">Informou: {p.documento}. Confira se bate com o documento.</p>}
              {feitos[p.id] ? (
                <p className="mt-2 text-sm font-semibold text-verde">{feitos[p.id]}</p>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {[["Documento", p.docUrl], ["Selfie", p.selfieUrl]].map(([rotulo, url]) => (
                      <a key={rotulo} href={url ?? undefined} target="_blank" rel="noreferrer noopener" className="block overflow-hidden rounded-xl bg-nevoa">
                        {/* eslint-disable-next-line @next/next/no-img-element -- link assinado e temporário, fora do otimizador de imagens */}
                        {url ? <img src={url} alt={rotulo!} className="aspect-[4/3] w-full object-contain" referrerPolicy="no-referrer" /> : <span className="block p-4 text-xs">Imagem indisponível</span>}
                        <span className="block px-2 py-1 text-xs text-grafite/60">{rotulo}</span>
                      </a>
                    ))}
                  </div>
                  <select className={`${estiloCampo} mt-3`} value={motivo[p.id] ?? ""} onChange={(e) => setMotivo((m) => ({ ...m, [p.id]: e.target.value }))}>
                    <option value="">Motivo, se for recusar</option>
                    {MOTIVOS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" className={estiloBotao} onClick={() => decidir(p.id, true)}>Aprovar</button>
                    <button type="button" className={estiloBotaoClaro} onClick={() => decidir(p.id, false)}>Recusar</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  );
}
