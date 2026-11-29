import type { Metadata } from "next";
import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoClaro, estiloBotaoEscuro } from "@/components/ui";
import { alertaPorToken, descreverAlerta } from "@/lib/alertas";

export const metadata: Metadata = { title: "Cancelar alerta · NaRota", robots: { index: false } };

export default async function CancelarAlerta({ searchParams }: { searchParams: Promise<{ token?: string; ok?: string; erro?: string }> }) {
  const p = await searchParams;
  const alerta = p.token && /^[A-Za-z0-9_-]{20,64}$/.test(p.token) ? await alertaPorToken(p.token) : null;
  return (
    <Pagina titulo="Alerta de busca">
      <Cartao className="mx-auto max-w-md text-center">
        {p.ok ? (
          <>
            <h2 className="text-xl font-extrabold">Alerta cancelado</h2>
            <p className="mt-2 text-sm text-grafite/60">Você não vai mais receber e-mails deste alerta.</p>
          </>
        ) : alerta?.ativo ? (
          <form action="/api/alertas/cancelar" method="post">
            <h2 className="text-xl font-extrabold">Cancelar este alerta?</h2>
            <p className="mt-2 text-sm text-grafite/60">{descreverAlerta({ ...alerta, tipo: alerta.tipo })}</p>
            <input type="hidden" name="token" value={p.token} />
            <button className={`${estiloBotaoEscuro} mt-5 w-full`}>Cancelar alerta</button>
          </form>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">{alerta ? "Este alerta já foi cancelado" : "Link inválido"}</h2>
            <p className="mt-2 text-sm text-grafite/60">Use o link que veio no e-mail do alerta.</p>
          </>
        )}
        <Link href="/" className={`${estiloBotaoClaro} mt-3 w-full`}>Ir para o início</Link>
      </Cartao>
    </Pagina>
  );
}
