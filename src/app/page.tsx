import Link from "next/link";
import { ChevronRight, MapPin, MessageCircle, Search, Star } from "lucide-react";
import { OpcoesRegiao } from "@/components/OpcoesCatalogo";
import { AvisoDemo, Cabecalho, Rodape, estaLogado } from "@/components/Pagina";
import { BarraInferior } from "@/components/BarraInferior";
import { IconeProfissao, visual, visualTodas } from "@/components/Profissao";
import { CartaoPerfil } from "@/components/ui";
import { nomeCategoria } from "@/lib/catalogo";
import { mediaNotas } from "@/lib/dados";
import { listarPerfis } from "@/lib/repo";

// Os outros caminhos, em atalhos discretos. A busca fica no topo.
const atalhos = [
  { href: "/pedir", titulo: "Pedir orçamentos", sub: "Conte uma vez, até 3 profissionais te chamam", tag: "Novo" },
  { href: "/ofereco", titulo: "Ofereço meus serviços", sub: "Divulgue seu trabalho", tag: "Grátis" },
  { href: "/procuro-trabalho", titulo: "Procuro trabalho", sub: "Diárias, freelas e vagas", tag: "Grátis" },
  { href: "/contratar", titulo: "Preciso contratar", sub: "Publique uma diária ou vaga", tag: "Grátis" },
];

const passos = [
  { Icone: Search, t: "Escolha o serviço e a cidade", d: "Veja quem atende perto de você." },
  { Icone: Star, t: "Compare os perfis", d: "Notas de quem já contratou e selos que dizem o que foi conferido." },
  { Icone: MessageCircle, t: "Chame no WhatsApp", d: "Combine direto com o profissional. Sem taxa por contato." },
];

// Profissões da grade: as mais buscadas maiores. A última leva a todas.
const grade = [
  { slug: "diarista", forma: "row-span-2 sm:col-span-2" },
  { slug: "reparos", forma: "row-span-2" },
  { slug: "eletricista", forma: "" },
  { slug: "encanador", forma: "" },
  { slug: "cuidados", forma: "" },
  { slug: "pintor", forma: "" },
];

export default async function Home() {
  const [logado, perfis] = await Promise.all([estaLogado(), listarPerfis({})]);
  const porCategoria = perfis.reduce<Record<string, number>>((m, p) => ({ ...m, [p.categoria]: (m[p.categoria] ?? 0) + 1 }), {});
  const bemAvaliados = perfis
    .filter((p) => !p.pausado && (mediaNotas(p) ?? 0) >= 4)
    .sort((a, b) => (mediaNotas(b) ?? 0) - (mediaNotas(a) ?? 0))
    .slice(0, 4);

  return (
    <>
      <Cabecalho logado={logado} />
      <AvisoDemo />
      <section className="bg-gradient-to-b from-limao-claro via-white to-white">
        <div className="mx-auto max-w-5xl px-4 pb-6 pt-8 sm:pb-10 sm:pt-14">
          <h1 className="max-w-xl text-[2.1rem] font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
            <span className="inline-block animate-entra">Quem faz,</span>{" "}
            <span className="inline-block animate-entra bg-[linear-gradient(transparent_62%,#C6F432_62%)] [animation-delay:90ms]">perto de você</span>
          </h1>
          <p className="mt-3 max-w-lg text-grafite/60 sm:text-lg">
            Profissionais do DF e do Entorno. Compare e chame no WhatsApp, sem taxa.
          </p>
          <form action="/buscar" method="get" role="search" className="mt-6 max-w-2xl rounded-3xl bg-white p-2 shadow-flutua">
            <div className="flex items-center gap-2">
              <Search aria-hidden="true" className="ml-3 h-5 w-5 shrink-0 text-grafite/40" />
              <label className="sr-only" htmlFor="busca-q">Profissão ou serviço</label>
              <input
                id="busca-q"
                name="q"
                placeholder="Diarista, chuveiro, pintor…"
                className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-grafite/40"
              />
              <button className="toque rounded-2xl bg-grafite px-5 py-3 font-bold text-white">Buscar</button>
            </div>
            <div className="mt-1 flex items-center gap-2 border-t border-linha px-3 pt-2">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-grafite/40" />
              <label className="sr-only" htmlFor="busca-regiao">Cidade</label>
              <select id="busca-regiao" name="regiao" defaultValue="" className="w-full bg-transparent py-1.5 text-sm font-medium text-grafite/70 outline-none">
                <option value="">Todas as cidades</option>
                <OpcoesRegiao />
              </select>
            </div>
          </form>
        </div>
      </section>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        <section aria-labelledby="t-profissoes">
          <h2 id="t-profissoes" className="text-xl font-bold">O que você precisa?</h2>
          <div className="cascata mt-4 grid auto-rows-[84px] grid-cols-2 gap-3 sm:grid-cols-4">
            {grade.map(({ slug, forma }, i) => {
              const { Icone, tom } = visual(slug);
              const n = porCategoria[slug] ?? 0;
              const grande = i < 2;
              return (
                <Link
                  key={slug}
                  href={`/buscar?categoria=${slug}`}
                  className={`toque flex flex-col justify-between rounded-[26px] p-4 shadow-leve transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-flutua ${forma}`}
                  style={{ background: tom, "--i": i } as React.CSSProperties}
                >
                  <Icone aria-hidden="true" className={`${grande ? "h-9 w-9" : "h-6 w-6"} text-grafite/80`} strokeWidth={1.8} />
                  <span>
                    <span className={`block font-titulo font-bold leading-tight ${grande ? "text-lg" : "text-sm"}`}>{nomeCategoria(slug).split(/ e | \(/)[0]}</span>
                    {n > 0 && <span className="text-xs text-grafite/60">{n} {n === 1 ? "profissional" : "profissionais"}</span>}
                  </span>
                </Link>
              );
            })}
            <Link
              href="/buscar"
              className="toque col-span-2 flex items-center justify-between rounded-[26px] p-4 shadow-leve transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-flutua sm:col-span-2"
              style={{ background: visualTodas.tom, "--i": grade.length } as React.CSSProperties}
            >
              <span className="flex items-center gap-3">
                <visualTodas.Icone aria-hidden="true" className="h-6 w-6 text-grafite/80" strokeWidth={1.8} />
                <span className="font-titulo text-sm font-bold">Ver todas as 24 profissões</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-5 w-5 text-grafite/50" />
            </Link>
          </div>
        </section>

        {bemAvaliados.length > 0 && (
          <section aria-labelledby="t-avaliados" className="mt-12">
            <div className="flex items-baseline justify-between">
              <h2 id="t-avaliados" className="text-xl font-bold">Bem avaliados</h2>
              <Link href="/buscar" className="text-sm font-semibold text-verde">Ver todos</Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {bemAvaliados.map((p) => (
                <CartaoPerfil key={p.id} p={p} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="t-fazer" className="mt-12">
          <h2 id="t-fazer" className="text-xl font-bold">O que você quer fazer?</h2>
          <nav className="mt-4 grid gap-2 sm:grid-cols-2">
            {atalhos.map((e) => (
              <Link key={e.href} href={e.href} className="toque group flex items-center justify-between gap-4 rounded-2xl bg-nevoa px-4 py-4 transition-colors hover:bg-linha">
                <span>
                  <span className="flex items-center gap-2 font-semibold">
                    {e.titulo}
                    <span className="rounded-full bg-limao-claro px-2 py-0.5 text-[11px] font-bold text-verde">{e.tag}</span>
                  </span>
                  <span className="block text-sm text-grafite/60">{e.sub}</span>
                </span>
                <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-grafite/40 transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </nav>
        </section>

        <section aria-labelledby="t-como" className="mt-12">
          <h2 id="t-como" className="text-xl font-bold">Como funciona</h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            {passos.map(({ Icone, t, d }) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-limao">
                  <Icone aria-hidden="true" className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{t}</span>
                  <span className="block text-sm text-grafite/60">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 flex flex-col gap-4 rounded-[28px] bg-limao-claro p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <IconeProfissao slug="diarista" tamanho="lg" />
            <div>
              <h2 className="text-xl font-bold">Faz algum serviço?</h2>
              <p className="mt-1 max-w-md text-grafite/70">Toque na sua profissão, marque o que faz e onde atende. Em 2 minutos seu anúncio fica pronto, de graça.</p>
            </div>
          </div>
          <Link href="/ofereco" className="toque inline-flex shrink-0 items-center justify-center rounded-2xl bg-grafite px-5 py-3 font-bold text-white">
            Divulgar meu trabalho
          </Link>
        </section>
      </main>

      <Rodape />
      <BarraInferior logado={logado} />
    </>
  );
}
