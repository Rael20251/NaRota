import { notFound } from "next/navigation";
import { Pagina } from "@/components/Pagina";
import { Presenca } from "@/components/Presenca";
import { hojeBrasilia } from "@/lib/dias";
import { estadoServico } from "@/lib/presenca";
import { pedidoPorToken } from "@/lib/repo";

export const metadata = { title: "Confirmação do serviço · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Link que chega na véspera e no dia seguinte do serviço. O token diz qual parte está respondendo. */
export default async function PresencaPage({ params }: { params: Promise<{ token: string }> }) {
  const pedido = await pedidoPorToken((await params).token);
  if (!pedido) notFound();
  const e = await estadoServico(pedido.id);
  const nome = pedido.papel === "contratante" ? (pedido.nomeProfissional?.split(" ")[0] ?? "O profissional") : "o cliente";
  return (
    <Pagina coluna="estreita">
      <Presenca
        id={pedido.id}
        token={pedido.token}
        papel={pedido.papel}
        nome={nome}
        dataServico={e.dataServico}
        presenca={e.presenca}
        compareceu={e.compareceu}
        perfilId={e.perfilId}
        jaChegou={!!e.dataServico && e.dataServico <= hojeBrasilia()}
      />
    </Pagina>
  );
}
