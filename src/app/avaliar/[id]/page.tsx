import { Avaliar } from "@/components/Avaliar";
import { Pagina } from "@/components/Pagina";
import { notFound } from "next/navigation";
import { obterPedido } from "@/lib/repo";

export const metadata = { title: "Avaliar · NaRota" };

export default async function AvaliarPage({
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
      <Avaliar papel={papel === "contratante" ? "contratante" : "profissional"} id={id} nome={pedido.nomeProfissional ?? pedido.tituloVaga ?? "o profissional"} />
    </Pagina>
  );
}
