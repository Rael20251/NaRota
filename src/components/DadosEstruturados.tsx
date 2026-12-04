import { nomeCategoria, nomeRegiao, type Perfil } from "@/lib/dados";
import { SITE_URL } from "@/lib/site";

/**
 * Dados estruturados (JSON-LD): explicam ao Google o que é a página.
 * Nunca põe o WhatsApp do profissional aqui (o telefone fica fora do HTML de propósito).
 */
export function DadosEstruturados({ dados }: { dados: object }) {
  // "<" vira < para nenhum texto digitado por alguém fechar a tag <script>.
  const json = JSON.stringify(dados).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export const dadosDoSite = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: "NaRota",
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      areaServed: { "@type": "AdministrativeArea", name: "Distrito Federal e Entorno" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#site`,
      name: "NaRota",
      url: SITE_URL,
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE_URL}/#org` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/buscar?q={busca}` },
        "query-input": "required name=busca",
      },
    },
  ],
};

export function dadosDoPerfil(p: Perfil, media: number | null) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `${nomeCategoria(p.categoria)} · ${p.nome}`,
    serviceType: nomeCategoria(p.categoria),
    description: p.descricao,
    url: `${SITE_URL}/profissional/${p.id}`,
    ...(p.fotos?.[0] ? { image: p.fotos[0] } : {}),
    provider: { "@type": "Person", name: p.nome },
    areaServed: p.regioes.map((r) => ({ "@type": "Place", name: nomeRegiao(r) })),
    ...(media && p.avaliacoes.length
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: media.toFixed(1), reviewCount: p.avaliacoes.length, bestRating: 5, worstRating: 1 } }
      : {}),
  };
}
