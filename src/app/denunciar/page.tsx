import { Denunciar } from "@/components/Denunciar";
import { Pagina } from "@/components/Pagina";
import { oportunidadePorId, perfilPorId } from "@/lib/dados";

export const metadata = { title: "Denunciar · NaRota" };

export default async function DenunciarPage({ searchParams }: { searchParams: Promise<{ perfil?: string; oportunidade?: string }> }) {
  const s = await searchParams;
  const perfil = s.perfil ? perfilPorId(s.perfil) : null;
  const vaga = s.oportunidade ? oportunidadePorId(s.oportunidade) : null;
  const alvo = perfil ? `o perfil de ${perfil.nome}` : vaga ? `a vaga “${vaga.titulo}”` : "um problema";
  return (
    <Pagina>
      <Denunciar alvo={alvo} />
    </Pagina>
  );
}
