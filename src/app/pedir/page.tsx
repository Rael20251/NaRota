import { PedirOrcamento } from "@/components/PedirOrcamento";
import { Pagina } from "@/components/Pagina";
import { categorias, regioes } from "@/lib/catalogo";
import { servicosSugeridos } from "@/lib/servicos";
import { ForaDaArea } from "@/components/ForaDaArea";
import { paginaForaDaArea } from "@/lib/area";

export const metadata = { title: "Pedir orçamentos · NaRota", description: "Descreva o serviço uma vez e receba contato de até 3 profissionais da sua região. Grátis." };

export default async function Pedir({ searchParams }: { searchParams: Promise<{ categoria?: string; regiao?: string; servico?: string }> }) {
  const q = await searchParams;
  const categoria = categorias.some((c) => c.slug === q.categoria) ? q.categoria : "";
  const regiao = regioes.some((r) => r.slug === q.regiao) ? q.regiao : "";
  // Só entra no texto um serviço da nossa lista: ninguém monta um link com frase própria.
  const servico = categoria && servicosSugeridos[categoria]?.includes(q.servico ?? "") ? `${q.servico}. ` : "";
  return (
    <Pagina coluna="estreita" titulo="Pedir orçamentos" sub="Conte o que precisa uma vez só. Até 3 profissionais da sua região recebem e te chamam no WhatsApp. Grátis para todo mundo.">
      {(await paginaForaDaArea("orcamento")) ? <ForaDaArea oQue="pedir orçamentos" voltar="/pedir" /> : <PedirOrcamento categoriaInicial={categoria} regiaoInicial={regiao} descricaoInicial={servico} />}
    </Pagina>
  );
}
