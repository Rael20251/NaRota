import { Fechou } from "@/components/Fechou";
import { Pagina } from "@/components/Pagina";
import { notFound } from "next/navigation";
import { pedidoPorToken } from "@/lib/repo";

export const metadata = { title: "Fechou o serviço? · NaRota", robots: { index: false } };

/** Link curto que chega no "Fechou?" pelo WhatsApp. O token diz qual das duas partes está respondendo. */
export default async function LinkFechou({ params }: { params: Promise<{ token: string }> }) {
  const pedido = await pedidoPorToken((await params).token);
  if (!pedido) notFound();
  return (
    <Pagina coluna="estreita">
      <Fechou id={pedido.id} token={pedido.token} nome={pedido.nomeProfissional ?? pedido.tituloVaga ?? "o profissional"} papel={pedido.papel} />
    </Pagina>
  );
}
