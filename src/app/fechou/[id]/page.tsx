import { Fechou } from "@/components/Fechou";
import { Pagina } from "@/components/Pagina";
import { notFound } from "next/navigation";
import { obterPedido } from "@/lib/repo";

export const metadata = { title: "Fechou o serviço? · NaRota", robots: { index: false } };

export default async function FechouPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;
  const pedido = await obterPedido(id, t);
  if (!pedido) notFound();
  return (
    <Pagina coluna="estreita">
      <Fechou id={id} token={pedido.token} nome={pedido.nomeProfissional ?? pedido.tituloVaga ?? "o profissional"} papel={pedido.papel} />
      <p className="mx-auto mt-6 max-w-md text-center text-xs text-grafite/50">
        Guarde este link: é por ele que você conta se fechou e avalia depois.
      </p>
    </Pagina>
  );
}
