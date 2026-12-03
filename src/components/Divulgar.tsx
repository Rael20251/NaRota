"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OpcoesCategoria, OpcoesRegiao } from "./OpcoesCatalogo";

/** Números do QR para a conta (só do dono). */
export type NumerosQr = { hoje: number; semana: number; contas: number; total: number; serie: number[] };

export type DadosDivulgar = {
  /** QR do carro (motorista parceiro com código ativo). */
  qr: { codigo: string; link: string; svg: string; numeros: NumerosQr } | null;
  /** Link de convite para profissionais (toda conta tem). */
  convite: { link: string; svg: string; indicados: number } | null;
};

/** Conta de 0 até `valor` em ~0,8 s (sem animação para quem pediu menos movimento). */
export function useContagem(valor: number) {
  const [v, setV] = useState(valor);
  const feito = useRef(false);
  useEffect(() => {
    // Depois da primeira animação (ou sem animação), o número só acompanha o valor novo.
    if (feito.current || valor === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(valor);
      return;
    }
    feito.current = true;
    const inicio = performance.now();
    let id = 0;
    const passo = (t: number) => {
      const p = Math.min(1, (t - inicio) / 800);
      setV(Math.round(valor * (1 - Math.pow(1 - p, 3))));
      if (p < 1) id = requestAnimationFrame(passo);
    };
    setV(0);
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  return v;
}

function Numero({ valor, rotulo, destaque = false }: { valor: number; rotulo: string; destaque?: boolean }) {
  const v = useContagem(valor);
  return (
    <div className={`rounded-2xl p-3 ${destaque ? "bg-limao text-grafite" : "bg-white/10"}`}>
      <p className="font-titulo text-2xl font-extrabold tabular-nums sm:text-3xl">{v.toLocaleString("pt-BR")}</p>
      <p className={`text-xs ${destaque ? "text-grafite/70" : "text-white/60"}`}>{rotulo}</p>
    </div>
  );
}

/** Barrinhas dos últimos 14 dias. */
function Serie({ serie }: { serie: number[] }) {
  const maior = Math.max(1, ...serie);
  return (
    <div className="flex h-12 items-end gap-[3px]" role="img" aria-label={`Pessoas novas nos últimos 14 dias: ${serie.join(", ")}`}>
      {serie.map((n, i) => (
        <span
          key={i}
          className={`flex-1 origin-bottom rounded-t-sm motion-safe:animate-[crescer_.6s_ease-out_both] ${i === serie.length - 1 ? "bg-limao" : "bg-white/30"}`}
          style={{ height: `${Math.max(n ? 10 : 4, (n / maior) * 100)}%`, animationDelay: `${i * 30}ms` }}
        />
      ))}
    </div>
  );
}

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

async function enviarLink(link: string, texto: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title: "NaRota", text: texto, url: link });
    } catch {
      // Cancelado.
    }
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texto} ${link}`)}`, "_blank", "noopener");
}

/** Baixa um SVG já pronto como PNG (para o QR do convite, que não tem rota própria). */
function baixarPng(svg: string, nome: string) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 1200;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1200, 1200);
    g.drawImage(img, 0, 0, 1200, 1200);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = nome;
    a.click();
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Cadastro assistido: o link do convite já abre o anúncio com a profissão, a cidade e o nome preenchidos.
 * Bom para mandar a um profissional que você conheceu (na corrida, na loja de material, por indicação).
 */
function ConviteAssistido({ link }: { link: string }) {
  const [f, setF] = useState({ categoria: "", regiao: "", nome: "" });
  const [copiado, setCopiado] = useState(false);
  const params = new URLSearchParams(Object.entries(f).filter(([, v]) => v.trim()) as [string, string][]);
  const pronto = `${link}${params.size ? `&${params}` : ""}`;
  const primeiro = f.nome.trim().split(" ")[0];
  const texto = `Oi${primeiro ? `, ${primeiro}` : ""}! Separei para você o anúncio no NaRota, o site que liga o cliente da sua região direto ao seu WhatsApp. É grátis e já está meio preenchido, leva 5 minutos:`;
  const campo = "w-full rounded-xl bg-white/10 px-3 py-2 text-sm text-white ring-1 ring-white/15 [&>option]:text-grafite [&>optgroup]:text-grafite";
  return (
    <details className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
      <summary className="cursor-pointer text-sm font-bold text-limao">Convite pronto para um profissional</summary>
      <p className="mt-2 text-xs text-white/60">Escolha a profissão e a cidade: o anúncio abre já preenchido para a pessoa.</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <select aria-label="Profissão" value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })} className={campo}>
          <option value="">Profissão</option>
          <OpcoesCategoria />
        </select>
        <select aria-label="Cidade" value={f.regiao} onChange={(e) => setF({ ...f, regiao: e.target.value })} className={campo}>
          <option value="">Cidade</option>
          <OpcoesRegiao />
        </select>
        <input aria-label="Nome do profissional" placeholder="Nome (opcional)" maxLength={60} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} className={campo} />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => enviarLink(pronto, texto)} className="toque rounded-xl bg-limao px-3 py-2 text-sm font-bold text-grafite">
          Mandar no WhatsApp
        </button>
        <button type="button" onClick={async () => setCopiado(await copiar(pronto))} className="toque rounded-xl bg-white/10 px-3 py-2 text-sm font-bold">
          {copiado ? "Copiado ✓" : "Copiar link"}
        </button>
      </div>
    </details>
  );
}

/**
 * "Divulgar": o QR e o link da pessoa num lugar só, com os números de quem entrou.
 * Duas abas: QR do carro (motorista parceiro) e convite para profissionais.
 */
export function Divulgar({ dados, motoristaPendente }: { dados: DadosDivulgar; motoristaPendente?: string | null }) {
  const [aba, setAba] = useState<"qr" | "convite">(dados.qr ? "qr" : "convite");
  const [copiado, setCopiado] = useState(false);
  const item = aba === "qr" ? dados.qr : dados.convite;
  if (!dados.qr && !dados.convite) return null;
  const texto =
    aba === "qr"
      ? "Precisa de diarista ou alguém de reparos perto de casa? No NaRota você fala direto com o profissional, sem taxa:"
      : "Anuncie seu trabalho de graça no NaRota, o site de serviços da sua região:";

  return (
    <section id="divulgar" className="scroll-mt-28 overflow-hidden rounded-3xl bg-grafite text-white shadow-leve">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-limao">Divulgar</p>
          <h2 className="font-titulo text-2xl font-extrabold">{aba === "qr" ? "Seu QR do carro" : "Seu convite para profissionais"}</h2>
        </div>
        {dados.qr && dados.convite && (
          <div role="tablist" aria-label="O que divulgar" className="flex rounded-full bg-white/10 p-1 text-sm font-semibold">
            {(
              [
                ["qr", "QR do carro"],
                ["convite", "Convite"],
              ] as const
            ).map(([v, r]) => (
              <button
                key={v}
                role="tab"
                type="button"
                aria-selected={aba === v}
                onClick={() => {
                  setAba(v);
                  setCopiado(false);
                }}
                className={`toque rounded-full px-3.5 py-1.5 transition-colors ${aba === v ? "bg-limao text-grafite" : "text-white/70 hover:text-white"}`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      {item && (
        <div key={aba} className="grid gap-5 p-5 motion-safe:animate-[surgir_.35s_ease-out_both] sm:grid-cols-[minmax(0,220px)_1fr] sm:p-6">
          <div className="mx-auto w-full max-w-[240px]">
            <div className="rounded-3xl bg-white p-3 shadow-[0_0_0_6px_rgba(198,244,50,.25)]" dangerouslySetInnerHTML={{ __html: item.svg }} />
            {aba === "qr" && dados.qr && <p className="mt-2 text-center text-xs tracking-widest text-white/50">PARCEIRO {dados.qr.codigo}</p>}
          </div>

          <div className="min-w-0 space-y-4">
            {aba === "qr" && dados.qr ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <Numero valor={dados.qr.numeros.hoje} rotulo="pessoas hoje" destaque />
                  <Numero valor={dados.qr.numeros.semana} rotulo="em 7 dias" />
                  <Numero valor={dados.qr.numeros.contas} rotulo="contas criadas" />
                </div>
                <div>
                  <Serie serie={dados.qr.numeros.serie} />
                  <p className="mt-1 text-xs text-white/50">Pessoas novas por dia, últimos 14 dias · {dados.qr.numeros.total.toLocaleString("pt-BR")} no total</p>
                </div>
              </>
            ) : (
              dados.convite && (
                <div className="grid grid-cols-2 gap-2">
                  <Numero valor={dados.convite.indicados} rotulo={dados.convite.indicados === 1 ? "colega entrou" : "colegas entraram"} destaque />
                  <div className="rounded-2xl bg-white/10 p-3 text-xs text-white/70">Mande para quem faz diária, reparos ou outro serviço. Anunciar é grátis.</div>
                </div>
              )
            )}

            <button
              type="button"
              onClick={async () => setCopiado(await copiar(item.link))}
              className="toque flex w-full items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 text-left text-sm hover:bg-white/15"
              title="Copiar o link"
            >
              <span className="min-w-0 flex-1 truncate font-mono text-white/80">{item.link.replace(/^https?:\/\//, "")}</span>
              <span className="shrink-0 font-bold text-limao">{copiado ? "Copiado ✓" : "Copiar"}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => enviarLink(item.link, texto)}
                className="toque col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-limao px-4 py-3 font-bold text-grafite hover:brightness-95"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Enviar pelo WhatsApp
              </button>
              {aba === "qr" && dados.qr ? (
                <>
                  <a href={`/motorista/qr?codigo=${dados.qr.codigo}&formato=png`} download className="toque rounded-2xl bg-white/10 px-3 py-2.5 text-center text-sm font-bold hover:bg-white/15">
                    Baixar QR
                  </a>
                  <Link href={`/motorista/adesivo?codigo=${dados.qr.codigo}`} className="toque rounded-2xl bg-white/10 px-3 py-2.5 text-center text-sm font-bold hover:bg-white/15">
                    Imprimir adesivo
                  </Link>
                  <Link href="/indicacoes" className="col-span-2 text-center text-sm font-semibold text-white/70 underline underline-offset-4 hover:text-white">
                    Ver todos os números
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => baixarPng(item.svg, "narota-convite.png")}
                    className="toque col-span-2 rounded-2xl bg-white/10 px-3 py-2.5 text-center text-sm font-bold hover:bg-white/15"
                  >
                    Baixar QR do convite
                  </button>
                  <div className="col-span-2">
                    <ConviteAssistido link={item.link} />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {!dados.qr && (
        <p className="border-t border-white/10 px-5 py-3 text-sm text-white/60 sm:px-6">
          {motoristaPendente
            ? `Seu QR do carro (${motoristaPendente}) aparece aqui assim que o pedido for aprovado.`
            : "É motorista de aplicativo? Peça seu QR do carro em “Motorista parceiro” e veja aqui quantos passageiros chegaram por você."}
        </p>
      )}
    </section>
  );
}
