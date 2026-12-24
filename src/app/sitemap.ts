import type { MetadataRoute } from "next";
import { listarOportunidades, listarPerfis } from "@/lib/repo";
import { profissoesComPagina } from "@/lib/paginaServico";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixas = ["", "/buscar", "/servicos", "/ofereco", "/procuro-trabalho", "/contratar", "/destaque", "/pedir", "/profissionais", "/lojas", "/indicar", "/dicas", "/seguranca", "/ajuda", "/termos", "/privacidade"];
  const [perfis, vagas] = await Promise.all([listarPerfis({}), listarOportunidades({})]).catch(() => [[], []] as const);
  return [
    ...fixas.map((c) => ({ url: `${SITE_URL}${c}`, changeFrequency: "weekly" as const, priority: c === "" ? 1 : 0.7 })),
    ...profissoesComPagina.map((c) => ({ url: `${SITE_URL}/servicos/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...perfis.map((p) => ({ url: `${SITE_URL}/profissional/${p.id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...vagas.map((o) => ({ url: `${SITE_URL}/oportunidade/${o.id}`, changeFrequency: "daily" as const, priority: 0.5 })),
  ];
}
