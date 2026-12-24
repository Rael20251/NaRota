import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, MessageCircle, Tag } from "lucide-react";
import { Pagina } from "@/components/Pagina";
import { Avatar, Cartao, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { nomeRamo, ramos, urlLogoLoja } from "@/lib/lojas";
import { contarDepois, lojaPorSlug } from "@/lib/lojasBanco";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await lojaPorSlug((await params).slug);
  if (!l) return { title: "Loja · NaRota" };
  return { title: `${l.nome} · NaRota`, description: `${nomeRamo(l.ramo)} em ${l.regioes.map(nomeRegiao).join(", ")}. ${l.descricao ?? ""}`.trim() };
}

export default async function PaginaDaLoja({ params }: Props) {
  const l = await lojaPorSlug((await params).slug);
  if (!l) notFound();
  await contarDepois([l.id], "abertura");
  const profissoes = ramos.find((r) => r.slug === l.ramo)?.profissoes ?? [];
  return (
    <Pagina coluna="estreita">
      <p className="text-xs font-semibold text-grafite/60">Loja parceira · publicidade</p>
      <Cartao className="mt-2">
        <div className="flex items-center gap-4">
          <Avatar nome={l.nome} foto={urlLogoLoja(l.logo) ?? undefined} grande />
          <div className="min-w-0">
            <h1 className="titulo-destaque break-words">{l.nome}</h1>
            <p className="text-sm text-grafite/60">{nomeRamo(l.ramo)}</p>
          </div>
        </div>
        {l.descricao && <p className="mt-4">{l.descricao}</p>}
        {l.oferta && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-limao-claro p-3 font-semibold text-verde">
            <Tag aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" /> <span className="min-w-0">{l.oferta}</span>
          </p>
        )}
        <a href={`/lojas/${l.slug}/whatsapp`} target="_blank" rel="nofollow noopener" className={`${estiloBotao} mt-5 w-full`}>
          <MessageCircle aria-hidden="true" className="h-5 w-5" /> Chamar no WhatsApp
        </a>
        {l.endereco && (
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.nome}, ${l.endereco}`)}`} target="_blank" rel="noopener noreferrer" className={`${estiloBotaoClaro} mt-3 w-full`}>
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0" /> <span className="min-w-0">{l.endereco}</span>
          </a>
        )}
        <p className="mt-4 text-sm text-grafite/60">Atende {l.regioes.map(nomeRegiao).join(", ")}</p>
      </Cartao>

      <Cartao className="mt-4">
        <h2 className="titulo-cartao">Precisa de quem faça o serviço?</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {profissoes.map((p) => (
            <Link key={p} href={`/buscar?categoria=${p}&regiao=${l.regioes[0]}`} className="toque rounded-full bg-nevoa px-3.5 py-2 text-sm font-semibold hover:bg-limao-claro">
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
