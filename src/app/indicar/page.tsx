import { IndicarProfissional } from "@/components/IndicarProfissional";
import { Pagina } from "@/components/Pagina";
import { categorias } from "@/lib/catalogo";

export const metadata = {
  title: "Indicar um profissional · NaRota",
  description: "Conhece uma diarista, um eletricista ou outro profissional de confiança? Indique no NaRota: anunciar é grátis para ele.",
};

export default async function Indicar({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const q = await searchParams;
  const categoria = categorias.some((c) => c.slug === q.categoria) ? q.categoria : "";
  return (
    <Pagina coluna="estreita" titulo="Indique um profissional de confiança" sub="Quem faz um bom trabalho merece ser achado. Você indica, a gente convida, e anunciar é grátis para ele.">
      <IndicarProfissional categoriaInicial={categoria} />
    </Pagina>
  );
}
