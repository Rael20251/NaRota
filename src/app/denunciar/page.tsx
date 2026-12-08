import { Denunciar } from "@/components/Denunciar";
import { Pagina } from "@/components/Pagina";
import { obterOportunidade, obterPerfil } from "@/lib/repo";

export const metadata = { title: "Denunciar · NaRota", robots: { index: false } };

export default async function DenunciarPage({ searchParams }: { searchParams: Promise<{ perfil?: string; oportunidade?: string; avaliacao?: string }> }) {
  const s = await searchParams;
  const perfil = s.perfil ? await obterPerfil(s.perfil) : null;
  const vaga = s.oportunidade ? await obterOportunidade(s.oportunidade) : null;
  const avaliacao = !perfil && !vaga && s.avaliacao && /^[0-9a-f-]{36}$/i.test(s.avaliacao) ? s.avaliacao : null;
  const alvo = perfil ? `o perfil de ${perfil.nome}` : vaga ? `a vaga “${vaga.titulo}”` : avaliacao ? "uma avaliação (contestação)" : "um problema";
  return (
    <Pagina coluna="estreita">
      <Denunciar alvo={alvo} alvoTipo={perfil ? "perfil" : vaga ? "oportunidade" : avaliacao ? "avaliacao" : "outro"} alvoId={perfil?.id ?? vaga?.id ?? avaliacao ?? undefined} />
    </Pagina>
  );
}
