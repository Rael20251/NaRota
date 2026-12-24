import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartazA4, PASSOS_CLIENTE, PASSOS_PROFISSIONAL } from "@/components/CartazA4";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { ehExemplo, etiquetaDaLoja, ramos } from "@/lib/lojas";
import { lojaPorToken } from "@/lib/lojasBanco";

export const metadata: Metadata = { title: "Cartaz da loja · NaRota", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** Quem faz o serviço, para caber na frase "Precisa de …?". */
const QUEM: Record<string, string> = {
  reparos: "marido de aluguel", "ar-condicionado": "técnico de ar-condicionado", jardinagem: "jardineiro", eventos: "garçom",
  beleza: "manicure", costura: "costureira", pets: "passeador de cães", motorista: "motorista",
};
const quemFaz = (p: string) => QUEM[p] ?? nomeCategoria(p).split(/ e | \(/)[0].toLowerCase();

/** "pintor, pedreiro ou eletricista" */
const lista = (nomes: string[], fim: string) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} ${fim} ${nomes.at(-1)}` : (nomes[0] ?? ""));

export default async function CartazDaLoja({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ para?: string }> }) {
  const l = await lojaPorToken((await params).token);
  if (!l) notFound();
  const profissionais = (await searchParams).para === "profissionais";
  const profissoes = (ramos.find((r) => r.slug === l.ramo)?.profissoes ?? []).slice(0, 3).map(quemFaz);
  const caminho = profissionais ? "/profissionais" : `/buscar?categoria=${ramos.find((r) => r.slug === l.ramo)?.profissoes[0] ?? ""}&regiao=${l.regioes[0]}`;
  return (
    <CartazA4
      voltar={{ href: `/parceiro/${l.token}`, t: "Voltar ao painel" }}
      rodape={{ rotulo: "Loja parceira", nome: l.nome }}
      caminho={ehExemplo(l) ? caminho : `${caminho}${caminho.includes("?") ? "&" : "?"}o=${etiquetaDaLoja(l.slug)}`}
      titulo={profissionais ? "Pegue mais serviço na sua região." : `Precisa de ${lista(profissoes, "ou")}?`}
      texto={
        profissionais
          ? `Para ${lista(profissoes, "e")}. Anunciar é grátis e ninguém fica com parte do seu serviço.`
          : `Veja quem atende em ${lista(l.regioes.map(nomeRegiao), "e")} e fale direto, sem taxa.`
      }
      passos={profissionais ? PASSOS_PROFISSIONAL : PASSOS_CLIENTE}
    />
  );
}
