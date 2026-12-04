import { redirect } from "next/navigation";
import { Entrar } from "@/components/Entrar";
import { Pagina } from "@/components/Pagina";
import { authAtiva, caminhoSeguro, provedoresAtivos, sessaoAtual } from "@/lib/auth";

export const metadata = { title: "Entrar · NaRota", robots: { index: false } };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ proximo?: string; erro?: string }> }) {
  const p = await searchParams;
  const proximo = caminhoSeguro(p.proximo);
  if (await sessaoAtual()) redirect(proximo);
  const provedores = await provedoresAtivos();
  return (
    <Pagina coluna="estreita" titulo="Entrar" sub="Para anunciar, publicar vagas, ser motorista parceiro e acompanhar tudo num lugar só.">
      <Entrar ativo={authAtiva()} google={provedores.google} email={provedores.email} proximo={proximo} erro={p.erro} />
    </Pagina>
  );
}
