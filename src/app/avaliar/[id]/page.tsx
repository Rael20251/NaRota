import { Avaliar } from "@/components/Avaliar";
import { Pagina } from "@/components/Pagina";
import { notFound } from "next/navigation";
import { obterPedido, papelAvaliado } from "@/lib/repo";

export const metadata = { title: "Avaliar · NaRota", robots: { index: false } };

export default async function AvaliarPage({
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
      <Avaliar papel={papelAvaliado(pedido)} id={id} token={pedido.token} nome={pedido.nomeProfissional ?? pedido.tituloVaga ?? "o profissional"} />
    </Pagina>
  );
}
