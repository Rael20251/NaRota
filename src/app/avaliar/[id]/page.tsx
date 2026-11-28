import { Avaliar } from "@/components/Avaliar";
import { Pagina } from "@/components/Pagina";
import { perfilPorId } from "@/lib/dados";
import { pedidoPorId } from "@/lib/pedidos";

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
  const perfil = perfilPorId(pedidoPorId(id)?.perfilId ?? "p1");
  return (
    <Pagina>
      <Avaliar papel={papel === "contratante" ? "contratante" : "profissional"} nome={perfil?.nome ?? "o profissional"} />
    </Pagina>
  );
}
