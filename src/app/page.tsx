import Link from "next/link";
import { ArrowUpRight, MapPin, MessageCircle, Search, Star } from "lucide-react";
import { OpcoesRegiao } from "@/components/OpcoesCatalogo";
import { AvisoDemo, Cabecalho, Rodape, estaLogado } from "@/components/Pagina";
import { BarraInferior } from "@/components/BarraInferior";
import { IconeProfissao, visual, visualTodas } from "@/components/Profissao";
import { CartaoPerfil } from "@/components/ui";
import { categorias, nomeCategoria, regioes } from "@/lib/catalogo";
import { Abertura } from "@/components/movimento/Abertura";
import { MovimentoPagina } from "@/components/movimento/MovimentoGlobal";
import { mediaNotas } from "@/lib/dados";
import { listarPerfis } from "@/lib/repo";

// Os outros caminhos, em atalhos discretos. A busca fica no topo.
const atalhos = [
  { href: "/pedir", titulo: "Pedir orçamentos", sub: "Conte uma vez, até 3 profissionais te chamam", tag: "Novo" },
  { href: "/ofereco", titulo: "Ofereço meus serviços", sub: "Divulgue seu trabalho", tag: "Grátis" },
  { href: "/procuro-trabalho", titulo: "Procuro trabalho", sub: "Diárias, freelas e vagas", tag: "Grátis" },
  { href: "/contratar", titulo: "Preciso contratar", sub: "Publique uma diária ou vaga", tag: "Grátis" },
];

// Palavras que trocam no título (6, o tempo do "rolo" no CSS conta com isso).
const rolo = ["diarista", "eletricista", "pintor", "encanador", "jardineiro", "montador"];
// Ícones que flutuam em volta do título: [profissão, posição, força do mouse, paralaxe].
const flutuantes: [string, string, number, number][] = [
  ["diarista", "left-[4%] top-[18%]", 1.2, 0.35],
  ["eletricista", "right-[6%] top-[14%]", 0.8, 0.5],
  ["encanador", "right-[16%] bottom-[18%]", 1.5, 0.25],
  ["pintor", "right-[28%] bottom-[12%]", 0.6, 0.6],
  ["jardinagem", "right-[38%] top-[6%]", 1, 0.4],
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

  const nProfissionais = perfis.filter((p) => !p.pausado).length;
  const cidades = regioes.map((r) => r.nome);
  const profissoes = categorias.map((c) => c.nome.split(/ e | \(/)[0]);

  return (
    <>
      <Abertura />
      <Cabecalho logado={logado} escuro />
      <AvisoDemo />
      <section className="relative isolate overflow-hidden bg-grafite text-white" data-flutua-area>
        <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
        <div className="grade-fina" aria-hidden="true" />
        {flutuantes.map(([slug, pos, forca, paralaxe], i) => {
          const { Icone, tom } = visual(slug);
          return (
            <span key={slug} aria-hidden="true" className={`absolute hidden xl:block ${pos}`}>
              <span data-paralaxe={paralaxe} className="block">
                <span data-flutua={forca} className="block">
                  <span
                    className="grid h-12 w-12 animate-entra place-items-center rounded-2xl shadow-flutua ring-1 ring-white/20 sm:h-16 sm:w-16 sm:rounded-3xl"
                    style={{ background: tom, animationDelay: `${0.9 + i * 0.12}s`, transform: `rotate(${(i % 2 ? 1 : -1) * (6 + i * 2)}deg)` }}
                  >
                    <Icone className="h-6 w-6 text-grafite/80 sm:h-8 sm:w-8" strokeWidth={1.8} />
                  </span>
                </span>
              </span>
            </span>
          );
        })}
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-10 sm:pb-20 sm:pt-24">
          {/* No celular, os ícones viram uma pilha em leque acima do título. */}
          <div className="mb-5 flex xl:hidden" aria-hidden="true">
            {flutuantes.map(([slug], i) => {
              const { Icone, tom } = visual(slug);
              return (
                <span
                  key={slug}
                  className="-ml-2 grid h-11 w-11 animate-entra place-items-center rounded-2xl shadow-flutua ring-2 ring-grafite first:ml-0"
                  style={{ background: tom, animationDelay: `${0.8 + i * 0.08}s`, rotate: `${(i % 2 ? 1 : -1) * 8}deg` }}
                >
                  <Icone className="h-5 w-5 text-grafite/80" strokeWidth={1.8} />
                </span>
              );
            })}
          </div>
          <p data-revela className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 ring-1 ring-white/15 backdrop-blur">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-limao opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-limao" /></span>
            DF e Entorno · grátis para quem procura e para quem anuncia
          </p>
          <h1 data-revela-texto className="mt-5 max-w-3xl text-[2.6rem] font-extrabold leading-[1] tracking-tight sm:text-7xl">
            Quem faz, <span className="text-limao">perto de você.</span>
          </h1>
          <p data-revela data-atraso="0.25" className="mt-5 text-xl font-semibold leading-[1.3] text-white/80 sm:text-2xl sm:leading-[1.3]">
            Hoje eu preciso de{" "}
            <span className="rolo text-limao" style={{ "--total": `${rolo.length * 2}s` } as React.CSSProperties}>
              {rolo.map((r, i) => (
                <span key={r} style={{ "--i": i } as React.CSSProperties}>{r}</span>
              ))}
            </span>
          </p>
          <form data-revela data-atraso="0.35" action="/buscar" method="get" role="search" className="mt-8 max-w-2xl rounded-[28px] bg-white p-2 text-grafite shadow-[0_30px_80px_-20px_rgba(198,244,50,.45)] ring-1 ring-white/20">
            <div className="flex items-center gap-2">
              <Search aria-hidden="true" className="ml-3 h-5 w-5 shrink-0 text-grafite/40" />
              <label className="sr-only" htmlFor="busca-q">Profissão ou serviço</label>
              <input
                id="busca-q"
                name="q"
                placeholder="Diarista, chuveiro, pintor…"
                className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-grafite/40"
              />
              <button data-magnetico="0.4" className="toque rounded-[20px] bg-limao px-5 py-3 font-bold text-grafite transition-colors hover:bg-grafite hover:text-limao">Buscar</button>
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
          <dl data-revela-grupo className="mt-10 grid max-w-2xl grid-cols-3 gap-3 border-t border-white/10 pt-6">
            {[
              // Enquanto não há perfis publicados, mostra "R$ 0 de taxa" no lugar de "0 profissionais".
              nProfissionais > 0
                ? { n: nProfissionais, t: nProfissionais === 1 ? "profissional" : "profissionais" }
                : { n: 0, t: "de taxa por contato", prefixo: "R$ " },
              { n: categorias.length, t: "profissões" },
              { n: regioes.length, t: "cidades" },
            ].map((x: { n: number; t: string; prefixo?: string }) => (
              <div key={x.t}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="font-titulo text-3xl font-extrabold text-white sm:text-5xl">
                  {x.prefixo}
                  <span data-contador={x.n}>{x.n}</span>
                </dd>
                <dd className="text-xs font-medium text-white/50 sm:text-sm">{x.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Duas faixas inclinadas que correm em sentidos opostos e aceleram com a rolagem. */}
      <div className="relative z-10 -mt-3 overflow-hidden py-4" aria-hidden="true">
        <div className="-rotate-2 bg-limao py-3 shadow-flutua">
          <div data-letreiro className="flex w-max gap-8 whitespace-nowrap font-titulo text-xl font-extrabold text-grafite sm:text-2xl">
            {[...cidades, ...cidades].map((c, i) => (
              <span key={i} className="flex items-center gap-8">{c}<span className="text-grafite/30">✦</span></span>
            ))}
          </div>
        </div>
        <div className="-mt-1 rotate-1 bg-grafite py-3">
          <div data-letreiro="volta" className="flex w-max gap-8 whitespace-nowrap font-titulo text-lg font-bold text-white/80 sm:text-xl">
            {[...profissoes, ...profissoes].map((c, i) => (
              <span key={i} className="flex items-center gap-8">{c}<span className="text-limao">●</span></span>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 pb-16 pt-10">
        <section aria-labelledby="t-profissoes">
          <div className="flex items-end justify-between gap-4">
            <h2 id="t-profissoes" data-revela-texto className="text-3xl font-extrabold tracking-tight sm:text-5xl">O que você precisa?</h2>
            <span data-revela className="hidden font-titulo text-sm font-bold text-grafite/40 sm:block">01 — Profissões</span>
          </div>
          <div data-revela-grupo className="mt-6 grid auto-rows-[96px] grid-cols-2 gap-3 sm:auto-rows-[120px] sm:grid-cols-4">
            {grade.map(({ slug, forma }, i) => {
              const { Icone, tom } = visual(slug);
              const n = porCategoria[slug] ?? 0;
              const grande = i < 2;
              return (
                <Link
                  key={slug}
                  href={`/buscar?categoria=${slug}`}
                  data-inclina
                  data-cursor="Ver"
                  className={`toque group relative flex flex-col justify-between overflow-hidden rounded-[28px] p-4 shadow-leve transition-shadow hover:shadow-flutua sm:p-5 ${forma}`}
                  style={{ background: tom }}
                >
                  <Icone aria-hidden="true" className={`${grande ? "h-10 w-10 sm:h-14 sm:w-14" : "h-7 w-7"} text-grafite/80 transition-transform duration-500 ease-mola group-hover:-rotate-6 group-hover:scale-110`} strokeWidth={1.6} />
                  {grande && (
                    <Icone aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 text-grafite/[.06] transition-transform duration-700 group-hover:-rotate-12 group-hover:scale-110" strokeWidth={1.2} />
                  )}
                  <span className="relative">
                    <span className={`block font-titulo font-extrabold leading-tight ${grande ? "text-xl sm:text-3xl" : "text-sm sm:text-base"}`}>{nomeCategoria(slug).split(/ e | \(/)[0]}</span>
                    {n > 0 && <span className="text-xs text-grafite/60">{n} {n === 1 ? "profissional" : "profissionais"}</span>}
                  </span>
                  <ArrowUpRight aria-hidden="true" className="absolute right-4 top-4 h-5 w-5 -translate-x-1 translate-y-1 text-grafite/0 transition-all duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-grafite/70" />
                </Link>
              );
            })}
            <Link
              href="/buscar"
              data-inclina
              className="toque group col-span-2 flex items-center justify-between rounded-[28px] bg-grafite p-4 text-white shadow-leve transition-shadow hover:shadow-flutua sm:col-span-2 sm:p-5"
            >
              <span className="flex items-center gap-3">
                <visualTodas.Icone aria-hidden="true" className="h-6 w-6 text-limao" strokeWidth={1.8} />
                <span className="font-titulo text-sm font-bold sm:text-base">Ver todas as {categorias.length} profissões</span>
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-limao text-grafite transition-transform duration-500 ease-mola group-hover:rotate-45">
                <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
              </span>
            </Link>
          </div>
        </section>

        {bemAvaliados.length > 0 && (
          <section aria-labelledby="t-avaliados" className="mt-20">
            <div className="flex items-end justify-between gap-4">
              <h2 id="t-avaliados" data-revela-texto className="text-3xl font-extrabold tracking-tight sm:text-5xl">Bem avaliados</h2>
              <Link href="/buscar" data-magnetico className="group inline-flex items-center gap-1 text-sm font-bold text-verde">
                Ver todos <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:rotate-45" />
              </Link>
            </div>
            <div data-revela-grupo className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
              {bemAvaliados.map((p) => (
                <CartaoPerfil key={p.id} p={p} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="t-como" className="mt-24 grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.2fr]">
          {/* O título fica parado enquanto os passos passam (no computador). */}
          <div className="md:sticky md:top-28 md:self-start">
            <span data-revela className="font-titulo text-sm font-bold text-grafite/40">02 — Como funciona</span>
            <h2 id="t-como" data-revela-texto className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">Três toques e você está falando com quem resolve.</h2>
          </div>
          <ol className="relative grid gap-10 pl-10 sm:gap-16">
            <span className="absolute bottom-2 left-[15px] top-2 w-[2px] rounded bg-linha" aria-hidden="true" />
            <span data-traco className="absolute bottom-2 left-[15px] top-2 w-[2px] origin-top rounded bg-limao-escuro" aria-hidden="true" />
            {passos.map(({ Icone, t, d }, i) => (
              <li key={t} data-revela className="relative">
                <span className="absolute -left-10 top-0 grid h-8 w-8 place-items-center rounded-full bg-limao font-titulo text-xs font-extrabold ring-4 ring-white">{i + 1}</span>
                <span className="font-titulo text-6xl font-extrabold leading-none text-grafite/[.07] sm:text-8xl" aria-hidden="true">0{i + 1}</span>
                <span className="-mt-6 flex items-center gap-3 sm:-mt-10">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-grafite text-limao shadow-flutua">
                    <Icone aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <span className="font-titulo text-xl font-bold sm:text-2xl">{t}</span>
                </span>
                <span className="mt-2 block max-w-sm text-grafite/60">{d}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="t-fazer" className="mt-24">
          <span data-revela className="font-titulo text-sm font-bold text-grafite/40">03 — Atalhos</span>
          <h2 id="t-fazer" data-revela-texto className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">O que você quer fazer?</h2>
          <nav data-revela-grupo className="mt-6 border-t border-grafite/10">
            {atalhos.map((e, i) => (
              <Link
                key={e.href}
                href={e.href}
                data-cursor="Ir"
                className="varre group flex items-center justify-between gap-4 border-b border-grafite/10 px-2 py-5 sm:px-4 sm:py-7"
              >
                <span className="flex items-baseline gap-4 sm:gap-8">
                  <span className="font-titulo text-xs font-bold text-grafite/30 sm:text-sm">0{i + 1}</span>
                  <span>
                    <span className="flex flex-wrap items-center gap-2 font-titulo text-xl font-extrabold tracking-tight transition-transform duration-500 ease-mola group-hover:translate-x-2 sm:text-4xl">
                      {e.titulo}
                      <span className="rounded-full bg-limao-claro px-2 py-0.5 font-sans text-[11px] font-bold tracking-normal text-verde group-hover:bg-grafite group-hover:text-limao">{e.tag}</span>
                    </span>
                    <span className="block text-sm text-grafite/60 group-hover:text-grafite/80">{e.sub}</span>
                  </span>
                </span>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full ring-1 ring-grafite/15 transition-all duration-500 ease-mola group-hover:rotate-45 group-hover:bg-grafite group-hover:text-limao sm:h-14 sm:w-14">
                  <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
                </span>
              </Link>
            ))}
          </nav>
        </section>

        <section className="relative mt-24 overflow-hidden rounded-[36px] bg-grafite p-7 text-white sm:p-12">
          <div className="aurora opacity-70" aria-hidden="true"><i /><i /><i /></div>
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <IconeProfissao slug="diarista" tamanho="lg" />
              <h2 data-revela-texto className="mt-5 max-w-md text-3xl font-extrabold tracking-tight sm:text-5xl">Faz algum serviço?</h2>
              <p data-revela className="mt-3 max-w-md text-white/70">Toque na sua profissão, marque o que faz e onde atende. Em 5 minutos seu anúncio fica pronto, de graça. Os 10 primeiros de cada bairro viram <b className="text-limao">Fundadores</b>.</p>
              <Link href="/profissionais" className="mt-3 inline-block text-sm font-semibold text-white/80 underline underline-offset-4 hover:text-white">Como funciona para profissionais</Link>
            </div>
            <Link
              href="/ofereco"
              data-magnetico="0.5"
              className="toque group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-limao px-7 py-4 font-bold text-grafite transition-colors hover:bg-white"
            >
              Divulgar meu trabalho
              <ArrowUpRight aria-hidden="true" className="h-5 w-5 transition-transform duration-500 ease-mola group-hover:rotate-45" />
            </Link>
          </div>
        </section>
      </main>

      <Rodape />
      <BarraInferior logado={logado} />
      <MovimentoPagina />
    </>
  );
}
