import { Pagina } from "@/components/Pagina";
import { ContaSuspensa, LimiteGratis } from "@/components/PrecisaEntrar";
import { PublicarVaga, type SugestaoVaga } from "@/components/PublicarVaga";
import { categorias, regioes } from "@/lib/catalogo";
import { proximaData } from "@/lib/quando";
import { situacaoParaPublicar } from "@/lib/publicar";
import { formatarTelefone } from "@/lib/telefone";
import { whatsappAtivo } from "@/lib/whatsapp";
import { ForaDaArea } from "@/components/ForaDaArea";
import { paginaForaDaArea } from "@/lib/area";

export const metadata = { title: "Publicar diária ou vaga · NaRota", description: "Publique de graça uma diária, freela ou vaga no DF e no Entorno e receba contato de quem faz." };

type Busca = { categoria?: string; regiao?: string; dia?: string; q?: string };

/** Transforma os filtros da busca em sugestões para o formulário (a pessoa pode mudar tudo). */
function sugestaoDaBusca(b: Busca): SugestaoVaga | undefined {
  const s: SugestaoVaga = {
    categoria: categorias.some((c) => c.slug === b.categoria) ? b.categoria : undefined,
    regiao: regioes.some((r) => r.slug === b.regiao) ? b.regiao : undefined,
    dataInicio: (b.dia && proximaData(b.dia)) || undefined,
    titulo: b.q?.trim() ? (b.q.trim().charAt(0).toUpperCase() + b.q.trim().slice(1)).slice(0, 80) : undefined,
  };
  return Object.values(s).some(Boolean) ? s : undefined;
}

export default async function Contratar({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams;
  const sugestao = sugestaoDaBusca(busca);
  const s = await situacaoParaPublicar();
  let conteudo: React.ReactNode = <PublicarVaga exigirCodigo={whatsappAtivo()} sugestao={sugestao} />;
  if (s.tipo === "entrar") {
    const qs = new URLSearchParams(Object.entries(busca).filter(([, v]) => typeof v === "string" && v) as [string, string][]).toString();
    // Mostra o formulário primeiro; o login só é pedido no fim, e o rascunho volta preenchido.
    conteudo = <PublicarVaga sugestao={sugestao} entrarAntes={`/contratar${qs ? `?${qs}` : ""}`} />;
  }
  if (s.tipo === "bloqueada") conteudo = <ContaSuspensa />;
  if (s.tipo === "conta") {
    const abertas = s.vagas.filter((v) => v.status === "em_revisao" || v.status === "aberta").length;
    conteudo =
      abertas >= (s.conta.plano === "pro" ? 10 : 1) ? (
        <LimiteGratis texto="No plano grátis cabe 1 vaga aberta por vez. Encerre a atual em “Minha conta” para publicar outra." />
      ) : (
        <PublicarVaga exigirCodigo={whatsappAtivo()} sugestao={sugestao} inicial={{ quem: s.conta.contratanteNome ?? "", zap: formatarTelefone(s.conta.telefone) }} />
      );
  }
  if (await paginaForaDaArea("vaga")) conteudo = <ForaDaArea oQue="publicar uma vaga" voltar="/contratar" />;
  return (
    <Pagina coluna="media" titulo="Publique uma diária ou vaga" sub="Grátis. Os interessados te chamam direto no WhatsApp.">
      {sugestao && (
        <p className="mb-4 rounded-xl bg-limao-claro p-3 text-sm font-semibold">
          Trouxemos o que você buscou. Confira e mude o que quiser antes de publicar.
        </p>
      )}
      {conteudo}
    </Pagina>
  );
}
