import { Denunciar } from "@/components/Denunciar";
import { Pagina } from "@/components/Pagina";
import { obterOportunidade, obterPerfil } from "@/lib/repo";

export const metadata = { title: "Denunciar · NaRota" };

export default async function DenunciarPage({ searchParams }: { searchParams: Promise<{ perfil?: string; oportunidade?: string }> }) {
  const s = await searchParams;
  const perfil = s.perfil ? await obterPerfil(s.perfil) : null;
  const vaga = s.oportunidade ? await obterOportunidade(s.oportunidade) : null;
  const alvo = perfil ? `o perfil de ${perfil.nome}` : vaga ? `a vaga “${vaga.titulo}”` : "um problema";
  return (
    <Pagina>
      <Denunciar alvo={alvo} alvoTipo={perfil ? "perfil" : vaga ? "oportunidade" : "outro"} alvoId={perfil?.id ?? vaga?.id} />
    </Pagina>
  );
}
