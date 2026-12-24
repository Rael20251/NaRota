import Link from "next/link";
import { DadosEstruturados, dadosDoSite } from "@/components/DadosEstruturados";
import { ArrowUpRight, MessageCircle, Search, Star } from "lucide-react";
import { OpcoesRegiao } from "@/components/OpcoesCatalogo";
import { AvisoDemo, Cabecalho, Rodape, estaLogado } from "@/components/Pagina";
import { BarraInferior } from "@/components/BarraInferior";
import { IconeProfissao, visual, visualTodas } from "@/components/Profissao";
import { ID_SUGESTOES, SugestoesBusca } from "@/components/SugestoesBusca";
import { CartaoPerfil } from "@/components/ui";
import { categorias, nomeCategoria, regioes } from "@/lib/catalogo";
import { Abertura } from "@/components/movimento/Abertura";
import { LetreiroTresD } from "@/components/LetreiroTresD";
import { Palavras } from "@/components/movimento/Palavras";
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

// Profissões que o letreiro 3D do topo vai mostrando.
const letreiro = ["eletricista", "diarista", "encanador", "pintor", "montador", "pedreiro"];

const passos = [
  { Icone: Search, t: "Escolha o serviço e a cidade", d: "Veja quem atende perto de você." },
  { Icone: Star, t: "Compare os perfis", d: "Notas de quem já contratou e selos que dizem o que foi conferido." },
  { Icone: MessageCircle, t: "Chame no WhatsApp", d: "Combine direto com o profissional. Sem taxa por contato." },
];

// Profissões da grade (todas do mesmo tamanho). O botão embaixo leva a todas.
const grade = ["diarista", "reparos", "eletricista", "encanador", "pintor", "montador", "cuidados", "jardinagem"];

export default async function Home() {
  const [logado, perfis] = await Promise.all([estaLogado(), listarPerfis({})]);
  const porCategoria = perfis.reduce<Record<string, number>>((m, p) => ({ ...m, [p.categoria]: (m[p.categoria] ?? 0) + 1 }), {});
  const bemAvaliados = perfis
    .filter((p) => !p.pausado && (mediaNotas(p) ?? 0) >= 4)
    .sort((a, b) => (mediaNotas(b) ?? 0) - (mediaNotas(a) ?? 0))
    .slice(0, 4);

  const cidades = regioes.map((r) => r.nome);
  const profissoes = categorias.map((c) => c.nome.split(/ e | \(/)[0]);

  return (
    <>
      <Abertura />
      <DadosEstruturados dados={dadosDoSite} />
      <Cabecalho logado={logado} />
      <AvisoDemo />
      {/* Topo: título enorme, o letreiro 3D no meio e a busca embaixo, com bastante espaço. */}
      <section
        id="conteudo"
        tabIndex={-1}
        className="relative isolate flex outline-none min-h-[calc(100svh-8rem)] flex-col sm:min-h-[calc(100svh-6rem)] overflow-hidden px-4 pb-24 pt-8 text-center sm:pb-12 sm:pt-14"
        style={{ background: "radial-gradient(60% 45% at 50% 58%, #F4FBE0 0%, #FFFFFF 70%)" }}
      >
        <p data-revela data-agora className="mx-auto inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-grafite/60 ring-1 ring-linha">
          <span className="h-2 w-2 rounded-full bg-limao" aria-hidden="true" />
          DF e Entorno · grátis
        </p>
        <h1 data-revela-texto data-agora className="mx-auto mt-4 max-w-6xl font-titulo text-[2.7rem] font-extrabold leading-[1.06] tracking-[-.045em] sm:text-7xl sm:leading-[1.04] lg:text-[6.5rem]">
          <Palavras>
            Quem resolve aí <br />
            na sua <span className="text-limao-escuro">região.</span>
          </Palavras>
        </h1>
        <LetreiroTresD profissoes={letreiro} className="-mx-4 min-h-[240px] flex-1 sm:min-h-[250px]" />
        {/* Embaixo, tudo numa coluna central: frase, busca e o atalho para profissionais. */}
        <div className="mx-auto w-full max-w-xl">
          <p className="mb-3 text-[15px] font-medium text-grafite/65 sm:text-base">E atende direto no WhatsApp. Sem taxa.</p>
          <form action="/buscar" method="get" role="search" className="flex items-center gap-1 rounded-full bg-white p-1.5 pl-4 text-left shadow-[0_20px_50px_-20px_rgba(14,15,18,.35)] ring-1 ring-linha">
              <label className="sr-only" htmlFor="busca-q">Profissão ou serviço</label>
              <input
                id="busca-q"
                name="q"
                list={ID_SUGESTOES}
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Diarista, chuveiro, pintor…"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-grafite/40"
              />
              <SugestoesBusca />
              <label className="sr-only" htmlFor="busca-regiao">Cidade</label>
              <select id="busca-regiao" name="regiao" defaultValue="" className="w-[5.4rem] shrink-0 truncate border-l border-linha bg-transparent py-2 pl-1.5 text-base font-semibold text-grafite/70 outline-none sm:w-36 sm:text-[13px]">
                <option value="">Todas</option>
                <OpcoesRegiao />
              </select>
              <button className="toque shrink-0 rounded-full bg-grafite px-4 py-3 text-[15px] font-bold text-limao transition-colors hover:bg-limao hover:text-grafite sm:px-5">Buscar</button>
            </form>
          <Link href="/ofereco" className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold">
            <span className="grid h-7 w-7 place-items-center rounded-full ring-[1.5px] ring-grafite transition-colors group-hover:bg-grafite group-hover:text-limao">
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </span>
            Sou profissional · anunciar grátis
          </Link>
        </div>
      </section>

      {/* Duas faixas paralelas, levemente inclinadas, que correm em sentidos opostos (não se cruzam nem se cobrem). */}
      <div className="relative z-10 overflow-hidden py-6" aria-hidden="true">
        <div className="-mx-4 -rotate-[1.5deg] bg-limao py-3 shadow-flutua">
          <div data-letreiro className="flex w-max gap-8 whitespace-nowrap font-titulo text-xl font-extrabold text-grafite sm:text-2xl">
            {[...cidades, ...cidades].map((c, i) => (
              <span key={i} className="flex items-center gap-8">{c}<span className="text-grafite/30">✦</span></span>
            ))}
          </div>
        </div>
        <div className="-mx-4 -rotate-[1.5deg] bg-grafite py-3">
          <div data-letreiro="volta" className="flex w-max gap-8 whitespace-nowrap font-titulo text-lg font-bold text-white/80 sm:text-xl">
            {[...profissoes, ...profissoes].map((c, i) => (
              <span key={i} className="flex items-center gap-8">{c}<span className="text-limao">●</span></span>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 pb-16 pt-10">
        <section aria-labelledby="t-profissoes" className="text-center">
          <p data-revela className="sobretitulo">Profissões</p>
          <h2 id="t-profissoes" data-revela-texto className="mt-2 titulo-secao"><Palavras>O que você precisa?</Palavras></h2>
          <p data-revela className="mx-auto mt-3 max-w-md texto-apoio">Toque no serviço e fale com quem atende perto de você.</p>
          <div data-revela-grupo data-holofote className="mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-4 sm:gap-4">
            {grade.map((slug) => {
              const { Icone, tom } = visual(slug);
              const n = porCategoria[slug] ?? 0;
              return (
                <Link
                  key={slug}
                  href={n > 0 ? `/buscar?categoria=${slug}` : `/pedir?categoria=${slug}`}
                  className="cartao-profissao toque group relative flex min-h-[8.5rem] flex-col justify-between rounded-[24px] bg-white p-4 shadow-leve ring-1 ring-linha transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-flutua sm:min-h-[10rem] sm:p-5"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl transition-transform duration-500 ease-mola group-hover:-rotate-6 group-hover:scale-110 sm:h-14 sm:w-14" style={{ background: tom }}>
                    <Icone aria-hidden="true" className="h-6 w-6 text-grafite/80 sm:h-7 sm:w-7" strokeWidth={1.7} />
                  </span>
                  <span>
                    <span className="block titulo-cartao">{nomeCategoria(slug).split(/ e | \(/)[0]}</span>
                    <span className="text-xs text-grafite/60">{n > 0 ? `${n} ${n === 1 ? "profissional" : "profissionais"}` : "Pedir orçamento"}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="absolute right-4 top-4 h-5 w-5 text-grafite/25 transition-all duration-300 group-hover:rotate-45 group-hover:text-grafite/70" />
                </Link>
              );
            })}
          </div>
          <Link
            href="/servicos"
            data-revela
            className="toque group mt-8 inline-flex items-center gap-3 rounded-full bg-grafite py-2 pl-5 pr-2 font-bold text-white transition-colors hover:bg-grafite-800"
          >
            <visualTodas.Icone aria-hidden="true" className="h-5 w-5 text-limao" strokeWidth={1.8} />
            Ver todos os serviços
            <span className="grid h-9 w-9 place-items-center rounded-full bg-limao text-grafite transition-transform duration-500 ease-mola group-hover:rotate-45">
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </span>
          </Link>
        </section>

        {bemAvaliados.length > 0 && (
          <section aria-labelledby="t-avaliados" className="mt-24 text-center">
            <p data-revela className="sobretitulo">Perfis</p>
            <h2 id="t-avaliados" data-revela-texto className="mt-2 titulo-secao"><Palavras>Bem avaliados</Palavras></h2>
            <Link href="/buscar" className="group mt-1 inline-flex items-center gap-1 py-2 text-sm font-bold text-verde">
              Ver todos <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:rotate-45" />
            </Link>
            <div data-revela-grupo data-holofote className="mt-8 grid text-left grid-cols-1 gap-3 md:grid-cols-2">
              {bemAvaliados.map((p) => (
                <CartaoPerfil key={p.id} p={p} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="t-como" className="mt-24 grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.2fr]">
          {/* O título fica parado enquanto os passos passam (no computador). */}
          <div className="md:sticky md:top-28 md:self-start">
            <p data-revela className="sobretitulo">Como funciona</p>
            <h2 id="t-como" data-revela-texto className="mt-2 titulo-secao"><Palavras>Três toques e você está falando com quem resolve.</Palavras></h2>
          </div>
          <ol className="relative grid gap-10 pl-10 sm:gap-16">
            <span className="absolute bottom-2 left-[15px] top-2 w-[2px] rounded bg-linha" aria-hidden="true" />
            <span data-traco className="absolute bottom-2 left-[15px] top-2 w-[2px] origin-top rounded bg-limao-escuro" aria-hidden="true" />
            {passos.map(({ Icone, t, d }, i) => (
              <li key={t} data-revela className="relative">
                <span className="absolute -left-10 top-0 grid h-8 w-8 place-items-center rounded-full bg-limao font-titulo text-xs font-extrabold ring-4 ring-white">{i + 1}</span>
                <span className="font-titulo text-6xl font-extrabold leading-none text-grafite/[.035] sm:text-7xl" aria-hidden="true">0{i + 1}</span>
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
          <p data-revela className="sobretitulo text-center">Atalhos</p>
          <h2 id="t-fazer" data-revela-texto className="mt-2 text-center titulo-secao"><Palavras>O que você quer fazer?</Palavras></h2>
          <nav data-revela-grupo className="mt-8 border-t border-grafite/10">
            {atalhos.map((e, i) => (
              <Link
                key={e.href}
                href={e.href}
                className="varre group flex items-center justify-between gap-4 border-b border-grafite/10 px-2 py-5 sm:px-4 sm:py-7"
              >
                <span className="flex items-baseline gap-4 sm:gap-8">
                  <span className="font-titulo text-xs font-bold text-grafite/60 sm:text-sm">0{i + 1}</span>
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

        {/* Cartão de destaque: o único que inclina (máx. 3°, só com mouse). */}
        <section
          data-inclina
          className="relative mt-24 overflow-hidden rounded-[36px] p-7 ring-1 ring-linha sm:p-12"
          style={{ background: "radial-gradient(80% 120% at 100% 0%, #E6FB9E 0%, #F6F8F1 55%, #FFFFFF 100%)" }}
        >
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <IconeProfissao slug="diarista" tamanho="lg" />
              <h2 data-revela-texto className="mt-5 max-w-md titulo-secao"><Palavras>Faz algum serviço?</Palavras></h2>
              <p data-revela className="mt-3 max-w-md text-grafite/65">Toque na sua profissão, marque o que faz e onde atende. Em 5 minutos seu anúncio fica pronto, de graça. Os 10 primeiros de cada região viram <b className="text-verde">Fundadores</b>.</p>
              <Link href="/profissionais" className="mt-3 inline-block text-sm font-semibold text-grafite/70 underline underline-offset-4 hover:text-grafite">Como funciona para profissionais</Link>
            </div>
            <Link
              href="/ofereco"
              data-magnetico="5"
              className="toque group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-grafite px-7 py-4 font-bold text-limao transition-colors hover:bg-limao hover:text-grafite"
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
