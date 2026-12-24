"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { enviar } from "@/lib/enviar";
import { estiloBotao, estiloBotaoClaro, estiloCampo } from "./ui";

/**
 * Gera a cobrança Pix (o valor vem do servidor) e abre a página do pagamento (`pagina`/<id>).
 * `corpo` diz o que está sendo pago; o e-mail digitado vai junto.
 */
export function GerarPix({ rota, corpo, pagina, emailInicial = "" }: { rota: string; corpo: Record<string, string>; pagina: string; emailInicial?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(emailInicial);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valido) return;
        setEnviando(true);
        setErro("");
        const r = await enviar<{ id: string }>(rota, { ...corpo, email: email.trim() });
        if (!r.ok) {
          setEnviando(false);
          return setErro(r.erro);
        }
        router.push(`${pagina}/${r.dados.id}`);
      }}
      className="mt-5"
    >
      <label className="block text-sm font-semibold">
        Seu e-mail <span className="font-normal text-grafite/60">(para o comprovante do Mercado Pago)</span>
        <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${estiloCampo} mt-1`} />
      </label>
      <button disabled={!valido || enviando} className={`${estiloBotao} mt-4 w-full`}>{enviando ? "Gerando Pix…" : "Gerar Pix"}</button>
      {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
    </form>
  );
}

type Status = { pagamento: string; inicio: string | null; fim: string | null };

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** QR, copia e cola e acompanhamento do pagamento até a confirmação pelo servidor (`consulta` devolve o status em JSON). */
export function StatusPix({
  consulta, inicial, copiaCola, qrBase64, expiraEm, tipo = "destaque",
}: {
  consulta: string; inicial: Status; copiaCola: string | null; qrBase64: string | null; expiraEm: string | null; tipo?: "destaque" | "loja";
}) {
  const [s, setS] = useState(inicial);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (s.pagamento !== "pendente") return;
    let parar = false;
    const t = setInterval(async () => {
      try {
        const r = await fetch(consulta, { cache: "no-store" });
        if (r.ok && !parar) setS(await r.json());
      } catch {
        // Sem conexão: tenta de novo no próximo ciclo.
      }
    }, 5000);
    return () => {
      parar = true;
      clearInterval(t);
    };
  }, [consulta, s.pagamento]);

  if (s.pagamento === "pago") {
    return (
      <div className="text-center">
        <p className="text-5xl" aria-hidden="true">✨</p>
        <h2 className="mt-2 titulo-destaque">Pagamento confirmado</h2>
        <p className="mt-2 text-grafite/70">
          {tipo === "loja" ? (
            <>Obrigado! Sua loja fica no ar até <b>{s.fim ? dataHora(s.fim) : "—"}</b>.</>
          ) : (
            <>
              Destaque {s.inicio && new Date(s.inicio) > new Date() ? `começa em ${dataHora(s.inicio)} e ` : "ativo, "}
              vale até <b>{s.fim ? dataHora(s.fim) : "—"}</b>. Ele aparece marcado como Patrocinado.
            </>
          )}
        </p>
      </div>
    );
  }
  if (s.pagamento === "cancelado" || s.pagamento === "reembolsado") {
    return (
      <div className="text-center">
        <h2 className="titulo-destaque">{s.pagamento === "cancelado" ? "Pix vencido ou cancelado" : "Pagamento devolvido"}</h2>
        <p className="mt-2 text-grafite/70">{s.pagamento === "cancelado" ? "Nada foi cobrado. Gere um Pix novo para tentar de novo." : tipo === "loja" ? "Os dias deste pagamento foram retirados." : "O destaque foi encerrado."}</p>
      </div>
    );
  }
  return (
    <div className="text-center">
      <h2 className="titulo-cartao">Pague com Pix</h2>
      <p className="mt-1 text-sm text-grafite/60">Abra o app do seu banco, escolha Pix e leia o QR ou cole o código.</p>
      {qrBase64 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`data:image/png;base64,${qrBase64}`} alt="QR Code do Pix" width={224} height={224} className="mx-auto mt-4 w-56 rounded-xl ring-1 ring-linha" />
      )}
      {copiaCola && (
        <div className="mt-4">
          <textarea readOnly value={copiaCola} rows={3} className={`${estiloCampo} text-xs`} aria-label="Pix copia e cola" />
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(copiaCola);
                setCopiado(true);
              } catch {
                setCopiado(false);
              }
            }}
            className={`${estiloBotaoClaro} mt-2 w-full`}
          >
            {copiado ? "Copiado ✓" : "Copiar código Pix"}
          </button>
        </div>
      )}
      <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold">
        <span className="h-2 w-2 animate-pulse rounded-full bg-limao-escuro bg-amber-500" aria-hidden="true" />
        Esperando a confirmação do pagamento…
      </p>
      {expiraEm && <p className="mt-1 text-xs text-grafite/60">Este Pix vale até {dataHora(expiraEm)}.</p>}
    </div>
  );
}
