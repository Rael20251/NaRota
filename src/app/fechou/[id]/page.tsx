import { Fechou } from "@/components/Fechou";
import { Pagina } from "@/components/Pagina";
import { notFound } from "next/navigation";
import { obterPedido } from "@/lib/repo";

export const metadata = { title: "Fechou o serviço? · NaRota" };

export default async function FechouPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ papel?: string }>;
}) {
  const { id } = await params;
  const { papel } = await searchParams;
  const pedido = await obterPedido(id);
  if (!pedido) notFound();
  return (
    <Pagina>
      <Fechou id={id} nome={pedido.nomeProfissional ?? pedido.tituloVaga ?? "o profissional"} papel={papel === "profissional" ? "profissional" : "contratante"} />
      <p className="mx-auto mt-6 max-w-md text-center text-xs text-grafite/50">
        Esta página chega por WhatsApp 2 dias depois de um contato feito pelo NaRota.
      </p>
    </Pagina>
  );
}
