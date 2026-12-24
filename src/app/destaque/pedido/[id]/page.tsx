import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusPix } from "@/components/PagarPix";
import { Pagina } from "@/components/Pagina";
import { Cartao } from "@/components/ui";
import { planos, situacaoDestaque, sincronizarDestaque } from "@/lib/pagamentos";

export const metadata: Metadata = { title: "Pagamento do destaque · NaRota", robots: { index: false } };

export default async function PedidoDestaque({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await sincronizarDestaque(id);
  } catch (e) {
    console.error("[pedido destaque]", e);
  }
  const d = await situacaoDestaque(id);
  if (!d) notFound();
  const plano = planos[d.produto];
  const link = d.alvo ? `/${d.alvo.tipo === "perfil" ? "profissional" : "oportunidade"}/${d.alvo.id}` : "/";
  return (
    <Pagina coluna="estreita" titulo={plano.nome} sub={(d.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}>
      <Cartao>
        <StatusPix
          consulta={`/api/destaques/${d.id}`}
          inicial={{ pagamento: d.pagamento, inicio: d.inicio, fim: d.fim }}
          copiaCola={d.pixCopiaCola}
          qrBase64={d.pixQrBase64}
          expiraEm={d.pixExpiraEm}
        />
        <p className="mt-6 text-center text-xs text-grafite/50">
          Guarde esta página para acompanhar o pedido. <Link href={link} className="underline">Ver o anúncio</Link> ·{" "}
          <Link href="/ajuda#pagamento" className="underline">Ajuda com pagamento</Link>
        </p>
      </Cartao>
    </Pagina>
  );
}
