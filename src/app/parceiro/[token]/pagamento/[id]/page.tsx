import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusPix } from "@/components/PagarPix";
import { Pagina } from "@/components/Pagina";
import { Cartao } from "@/components/ui";
import { reaisLoja } from "@/lib/lojas";
import { conferirPagamentoLoja, pagamentoDaLoja } from "@/lib/lojasPagamento";

export const metadata: Metadata = { title: "Pagamento da loja · NaRota", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function PagamentoDaLoja({ params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  const p = await conferirPagamentoLoja(token, id).catch((e) => (console.error("[pagamento loja]", e), pagamentoDaLoja(token, id)));
  if (!p) notFound();
  return (
    <Pagina coluna="estreita" titulo="Loja parceira" sub={`${reaisLoja(p.valorCentavos)} · 30 dias`}>
      <Cartao>
        <StatusPix
          tipo="loja"
          consulta={`/api/lojas/pagamento/${id}?token=${token}`}
          inicial={{ pagamento: p.pagamento, inicio: p.inicio, fim: p.fim }}
          copiaCola={p.pixCopiaCola}
          qrBase64={p.pixQrBase64}
          expiraEm={p.pixExpiraEm}
        />
        <Link href={`/parceiro/${token}`} className="mt-6 block text-center text-sm font-semibold underline underline-offset-4">Voltar ao painel da loja</Link>
      </Cartao>
    </Pagina>
  );
}
