import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { ApoioLojas } from "@/components/ApoioLojas";
import { ConviteProfissional } from "@/components/ConviteProfissional";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { Letreiro } from "@/components/Letreiro";
import { Pagina } from "@/components/Pagina";
import { Perguntas } from "@/components/Perguntas";
import { IconeProfissao } from "@/components/Profissao";
import { Cartao, CartaoPerfil, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { colunasProfissao } from "@/lib/letreiro";
import { nomeCategoria } from "@/lib/catalogo";
import { dicaDaProfissao, nomeCurtoProfissao, perguntasDoServico, profissoesComPagina } from "@/lib/paginaServico";
import { lojasParaPagina } from "@/lib/lojasBanco";
import { listarPerfis } from "@/lib/repo";
import { servicosSugeridos } from "@/lib/servicos";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ profissao: string }> };

const existe = (slug: string) => profissoesComPagina.some((c) => c.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { profissao } = await params;
  if (!existe(profissao)) return {};
  const servicos = (servicosSugeridos[profissao] ?? []).slice(0, 3).join(", ").toLowerCase();
  const title = `${nomeCategoria(profissao)} no DF e Entorno · NaRota`;
  const description = `Precisa de ${servicos}? Peça orçamento de graça e combine direto pelo WhatsApp, sem taxa. Todo o DF e Entorno.`;
  return { title, description, openGraph: { title, description, url: `/servicos/${profissao}` } };
}

export default async function Servico({ params }: Props) {
  const { profissao } = await params;
  if (!existe(profissao)) notFound();
  const [perfis, lojas] = await Promise.all([listarPerfis({ categoria: profissao }), lojasParaPagina({ categoria: profissao })]);
  const nome = nomeCurtoProfissao(profissao);
  return (
    <Pagina
      titulo={`${nome} no DF e Entorno`}
      sub="Peça orçamento de graça e combine direto pelo WhatsApp."
      placa={<Letreiro colunas={colunasProfissao(nome)} acende className="mx-auto block max-h-20 w-full drop-shadow-xl" />}
    >
      <DadosEstruturados
        dados={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Serviços", item: `${SITE_URL}/servicos` },
            { "@type": "ListItem", position: 2, name: nomeCategoria(profissao), item: `${SITE_URL}/servicos/${profissao}` },
          ],
        }}
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="grid min-w-0 gap-4">
          <Cartao>
            <div className="flex items-center gap-3">
              <IconeProfissao slug={profissao} />
              <h2 className="titulo-cartao">Do que você precisa?</h2>
            </div>
            <p className="mt-3 text-sm text-grafite/70">Toque no serviço para começar o pedido.</p>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(servicosSugeridos[profissao] ?? []).map((s) => (
                <li key={s}>
                  <Link href={`/pedir?${new URLSearchParams({ categoria: profissao, servico: s })}`} className="toque group flex items-center justify-between gap-3 rounded-2xl bg-nevoa px-4 py-3 font-semibold transition-colors hover:bg-limao-claro">
                    {s} <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-grafite/40 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/pedir?categoria=${profissao}`} className={estiloBotao}>Pedir orçamentos</Link>
              {perfis.length > 0 && (
                <Link href={`/buscar?categoria=${profissao}`} className={estiloBotaoClaro}>Buscar por região</Link>
              )}
            </div>
          </Cartao>

          {perfis.length > 0 && (
            <section aria-labelledby="t-quem">
              <h2 id="t-quem" className="titulo-cartao">Quem atende</h2>
              <div data-holofote className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {perfis.slice(0, 6).map((p) => <CartaoPerfil key={p.id} p={p} />)}
              </div>
            </section>
          )}

          <ApoioLojas lojas={lojas} />

          <Cartao>
            <h2 className="titulo-cartao">Dúvidas comuns</h2>
            <div className="mt-2"><Perguntas itens={perguntasDoServico(profissao).map(({ p, r }) => [p, r] as const)} /></div>
          </Cartao>
        </div>

        <div className="grid gap-4">
          <div className="rounded-[28px] bg-limao-claro p-5">
            <p className="flex items-center gap-2 font-titulo font-bold">
              <ShieldCheck aria-hidden="true" className="h-5 w-5 text-verde" /> Antes de contratar
            </p>
            <p className="mt-2 text-sm text-grafite/75">{dicaDaProfissao(profissao)} Não pague tudo adiantado.</p>
            <Link href="/seguranca" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">Mais dicas de segurança</Link>
          </div>
          <ConviteProfissional categoria={profissao} />
          <Link href="/servicos" className="text-center text-sm font-semibold underline underline-offset-4">Ver todos os serviços</Link>
        </div>
      </div>
    </Pagina>
  );
}
