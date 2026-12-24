import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, MessageCircle } from "lucide-react";
import { PlacaLoja, Toldo } from "@/components/Fachada";
import { OfertaLoja } from "@/components/OfertaLoja";
import { IconeProfissao } from "@/components/Profissao";
import { Pagina } from "@/components/Pagina";
import { Avatar, Cartao, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { ehExemplo, nomeRamo, ramos, urlLogoLoja } from "@/lib/lojas";
import { contarDepois, lojaPorSlug } from "@/lib/lojasBanco";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await lojaPorSlug((await params).slug);
  if (!l) return { title: "Loja · NaRota" };
  if (ehExemplo(l)) return { title: "Exemplo de página de loja · NaRota", robots: { index: false } };
  return { title: `${l.nome} · NaRota`, description: `${nomeRamo(l.ramo)} em ${l.regioes.map(nomeRegiao).join(", ")}. ${l.descricao ?? ""}`.trim() };
}

export default async function PaginaDaLoja({ params }: Props) {
  const l = await lojaPorSlug((await params).slug);
  if (!l) notFound();
  const exemplo = ehExemplo(l);
  if (!exemplo) await contarDepois([l.id], "abertura");
  const profissoes = ramos.find((r) => r.slug === l.ramo)?.profissoes ?? [];
  return (
    <Pagina coluna="estreita">
      {exemplo && <p className="mb-4 rounded-2xl bg-limao-claro px-4 py-3 text-center text-sm font-semibold text-verde">Esta é uma página de exemplo. <Link href="/lojas#quero" className="underline underline-offset-4">Quero a da minha loja</Link></p>}
      <p className="text-center text-xs font-semibold text-grafite/60">Loja parceira · publicidade</p>
      {/* A página é a própria loja: placa acesa, toldo e, embaixo, o que ela oferece. */}
      <div data-cena className="relative z-10 mx-auto mt-3 w-[86%]"><PlacaLoja nome={l.nome} className="block h-auto w-full drop-shadow-lg" /></div>
      <Toldo faixas={13} className="relative mt-2 block h-12 w-full drop-shadow-md sm:h-14" />
      <Cartao className="mx-2 -mt-8 !rounded-t-none pt-14 sm:pt-16">
        <div className="flex items-center gap-4">
          <Avatar nome={l.nome} foto={urlLogoLoja(l.logo) ?? undefined} />
          <div className="min-w-0">
            <h1 className="titulo-destaque break-words">{l.nome}</h1>
            <p className="text-sm text-grafite/60">{nomeRamo(l.ramo)} · atende {l.regioes.map(nomeRegiao).join(", ")}</p>
          </div>
        </div>
        {l.descricao && <p className="mt-4 text-lg leading-snug">{l.descricao}</p>}
        {l.oferta && <OfertaLoja className="mt-5">{l.oferta}</OfertaLoja>}
        {exemplo ? (
          <p className={`${estiloBotao} mt-5 w-full`}><MessageCircle aria-hidden="true" className="h-5 w-5" /> Seu WhatsApp aqui</p>
        ) : (
          <a href={`/lojas/${l.slug}/whatsapp`} target="_blank" rel="nofollow noopener" className={`${estiloBotao} mt-5 w-full`}>
            <MessageCircle aria-hidden="true" className="h-5 w-5" /> Chamar no WhatsApp
          </a>
        )}
        {l.endereco && !exemplo && (
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.nome}, ${l.endereco}`)}`} target="_blank" rel="noopener noreferrer" className={`${estiloBotaoClaro} mt-3 w-full`}>
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0" /> <span className="min-w-0">{l.endereco}</span>
          </a>
        )}
        {exemplo && <p className={`${estiloBotaoClaro} mt-3 w-full`}><MapPin aria-hidden="true" className="h-5 w-5 shrink-0" /> Mapa até a loja aqui</p>}
      </Cartao>

      <Cartao className="mx-2 mt-4">
        <h2 className="titulo-cartao">Precisa de quem faça o serviço?</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {profissoes.map((p) => (
            <Link key={p} href={`/buscar?categoria=${p}&regiao=${l.regioes[0]}`} className="toque inline-flex items-center gap-2 rounded-full bg-nevoa py-1.5 pl-1.5 pr-3.5 text-sm font-semibold hover:bg-limao-claro [&_.icone-profissao]:rounded-full">
              <IconeProfissao slug={p} tamanho="sm" />
              {nomeCategoria(p).split(/ e | \(/)[0]}
            </Link>
          ))}
        </div>
      </Cartao>
      <p className="mt-4 text-center text-xs text-grafite/60">
        A compra e a oferta são tratadas direto com a loja. O NaRota só divulga. <Link href="/lojas" className="underline">Tem uma loja?</Link>
      </p>
    </Pagina>
  );
}
