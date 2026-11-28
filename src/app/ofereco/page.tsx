import { CadastroProfissional } from "@/components/CadastroProfissional";
import { Pagina } from "@/components/Pagina";

export const metadata = { title: "Divulgar meu trabalho · NaRota" };

export default async function Ofereco({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  return (
    <Pagina titulo="Divulgue seu trabalho de graça" sub="Conte o que você faz em texto ou áudio. A gente monta o perfil, você confere e publica.">
      <CadastroProfissional tipoInicial={tipo === "trabalho" ? "trabalho" : tipo === "servicos" ? "servicos" : undefined} />
    </Pagina>
  );
}
