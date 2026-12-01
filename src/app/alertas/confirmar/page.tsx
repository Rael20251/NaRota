import type { Metadata } from "next";
import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoClaro, estiloBotaoEscuro } from "@/components/ui";
import { alertaPorToken, descreverAlerta } from "@/lib/alertas";

export const metadata: Metadata = { title: "Confirmar alerta · NaRota", robots: { index: false } };

export default async function ConfirmarAlerta({ searchParams }: { searchParams: Promise<{ token?: string; ok?: string }> }) {
  const p = await searchParams;
  const alerta = p.token && /^[A-Za-z0-9_-]{20,64}$/.test(p.token) ? await alertaPorToken(p.token) : null;
  const pendente = alerta && !alerta.ativo && !alerta.cancelado_em;
  return (
    <Pagina titulo="Alerta de busca">
      <Cartao className="mx-auto max-w-md text-center">
        {p.ok ? (
          <>
            <h2 className="text-xl font-extrabold">Alerta confirmado</h2>
            <p className="mt-2 text-sm text-grafite/60">Avisamos por e-mail quando aparecer algo. Cada e-mail traz um link para cancelar.</p>
          </>
        ) : pendente ? (
          <form action="/api/alertas/confirmar" method="post">
            <h2 className="text-xl font-extrabold">Confirmar este alerta?</h2>
            <p className="mt-2 text-sm text-grafite/60">{descreverAlerta({ ...alerta, tipo: alerta.tipo })}</p>
            <input type="hidden" name="token" value={p.token} />
            <button className={`${estiloBotaoEscuro} mt-5 w-full`}>Confirmar</button>
          </form>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">{alerta?.ativo ? "Este alerta já está confirmado" : alerta ? "Este alerta foi cancelado" : "Link inválido"}</h2>
            <p className="mt-2 text-sm text-grafite/60">Use o link que veio no e-mail do NaRota.</p>
          </>
        )}
        <Link href="/" className={`${estiloBotaoClaro} mt-3 w-full`}>Ir para o início</Link>
      </Cartao>
    </Pagina>
  );
}
