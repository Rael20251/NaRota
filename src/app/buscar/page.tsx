import Link from "next/link";
import { FiltrosBusca } from "@/components/FiltrosBusca";
import { categorias, MAIS_PROCURADAS, nomeCategoria, naRegiao, regioesComPiloto, regioesPorGrupo } from "@/lib/catalogo";
import { Pagina } from "@/components/Pagina";
import { SugestoesBusca } from "@/components/SugestoesBusca";
import { Letreiro } from "@/components/Letreiro";
import { colunasProfissao } from "@/lib/letreiro";
import { ConviteProfissional } from "@/components/ConviteProfissional";
import { CartaoPerfil, estiloBotao, estiloBotaoEscuro } from "@/components/ui";
import { dias } from "@/lib/dados";
import { ApoioLojas } from "@/components/ApoioLojas";
import { lojasParaPagina } from "@/lib/lojasBanco";
import { AlertaBusca } from "@/components/AlertaBusca";
import { alertasDisponiveis, descreverAlerta } from "@/lib/alertas";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { entenderBusca } from "@/lib/busca";
import { listarPerfis, registrarBusca } from "@/lib/repo";

export const metadata = { title: "Buscar profissional · NaRota", description: "Diarista, eletricista, encanador e outros profissionais perto de você no DF e no Entorno. Fale direto pelo WhatsApp." };

const listaCategorias = [...categorias]
  .sort((a, b) => (a.slug === "outros" ? 1 : b.slug === "outros" ? -1 : a.nome.localeCompare(b.nome, "pt-BR")))
  .map((c) => ({ slug: c.slug, nome: c.nome }));
const listaGrupos = regioesComPiloto.map((g) => ({
  grupo: g.grupo,
  regioes: (g.grupo === MAIS_PROCURADAS ? g.regioes : [...g.regioes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))).map((r) => ({ slug: r.slug, nome: r.nome })),
}));

type Busca = { categoria?: string; regiao?: string; dia?: string; q?: string };

export default async function Buscar({ searchParams }: { searchParams: Promise<Busca> }) {
  // ?q=a&q=b chega como lista; fica só o primeiro valor, para a busca não quebrar.
  const bruto = (await searchParams) as Record<string, string | string[] | undefined>;
  const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const f: Busca = { categoria: um(bruto.categoria), regiao: um(bruto.regiao), dia: um(bruto.dia), q: um(bruto.q) };
  // "Eletricista em Águas Claras": a cidade sai do texto e vira o filtro, que a pessoa vê e pode trocar.
  const busca = f.q?.trim() ? entenderBusca(f.q) : null;
  if (busca?.regiao)
    redirect(`/buscar?${new URLSearchParams(Object.entries({ ...f, q: busca.resto, regiao: busca.regiao }).filter(([, v]) => v) as [string, string][])}`);
  // Conta a busca para o painel do admin, depois de responder (não atrasa a página).
  // Sem profissão escolhida, vale a que o texto disse, se for uma só.
  const cat = categorias.some((c) => c.slug === f.categoria) ? f.categoria : busca?.categorias.length === 1 ? busca.categorias[0] : undefined;
  const reg = regioesPorGrupo.some((g) => g.regioes.some((r) => r.slug === f.regiao)) ? f.regiao : undefined;
  const [resultado, lojas] = await Promise.all([listarPerfis(f), lojasParaPagina({ categoria: cat, regiao: reg })]);
  // Ninguém com esses filtros, mas a profissão existe em outro lugar ou dia: mostra, em vez de deixar a tela sem saída.
  const parecidos = !resultado.length && cat && (reg || f.dia) ? (await listarPerfis({ categoria: cat })).filter((p) => !p.pausado).slice(0, 3) : [];
  after(() => registrarBusca(cat, reg, !!f.q?.trim()));
  const temFiltro = !!(f.categoria || f.regiao || f.dia || f.q);
  // Leva o que a pessoa buscou para o formulário de vaga.
  const paraPublicar = new URLSearchParams(
    Object.entries({ categoria: cat, regiao: f.regiao, dia: f.dia, q: f.q }).filter(([, v]) => v) as [string, string][],
  ).toString();
  const linkPublicar = `/contratar${paraPublicar ? `?${paraPublicar}` : ""}`;

  const paraPedir = new URLSearchParams({ ...(cat ? { categoria: cat } : {}), ...(reg ? { regiao: reg } : {}) }).toString();
  const linkPedir = `/pedir${paraPedir ? `?${paraPedir}` : ""}`;

  return (
    <Pagina titulo="Buscar profissional">
      <SugestoesBusca />
      <FiltrosBusca key={f.q ?? ""} f={f} categorias={listaCategorias} grupos={listaGrupos} dias={dias.map((d) => ({ slug: d.slug, nome: d.nome }))} />
      {busca?.corrigido && (
        <p className="mt-4 text-sm text-grafite/60">
          Procurando por <b className="text-grafite">{busca.categorias.map((c) => nomeCategoria(c).split(/ e | \(/)[0].toLowerCase()).join(", ")}</b>.
        </p>
      )}

      {resultado.length > 0 && <div className="mt-5 flex items-baseline justify-between">
        <p className="text-sm font-semibold text-grafite/60">
          {resultado.length} {resultado.length === 1 ? "profissional" : "profissionais"}
          {f.regiao ? ` ${naRegiao(f.regiao)}` : ""}
        </p>
      </div>}

      {resultado.length ? (
        <div data-holofote className="cascata mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {resultado.map((p, i) => (
            <div key={p.id} className="min-w-0" style={{ "--i": i } as React.CSSProperties}>
              <CartaoPerfil p={p} />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 grid justify-items-center gap-3 rounded-[28px] bg-nevoa px-5 py-8 text-center">
          <div data-cena className="w-full max-w-xs" aria-hidden="true">
            <Letreiro colunas={colunasProfissao(cat ? nomeCategoria(cat).split(/ e | \(/)[0] : "procurando")} acende className="mx-auto block max-h-14 w-full" />
          </div>
          <p className="font-titulo text-lg font-bold">
            {cat ? `Ainda não tem ${nomeCategoria(cat).split(/ e | \(/)[0].toLowerCase()}` : "Ainda não tem ninguém"}
            {f.regiao ? ` ${naRegiao(f.regiao)}` : " com esses filtros"}
          </p>
          <p className="max-w-md text-grafite/60">
            Peça mesmo assim: a equipe do NaRota procura alguém para você e chama no seu WhatsApp. É grátis.
          </p>
          <Link href={linkPedir} className={`${estiloBotao} mt-1`}>Pedir orçamentos</Link>
          <Link href={linkPublicar} className="text-sm font-semibold underline underline-offset-4">Publicar uma diária ou vaga</Link>
          {f.regiao && (
            <Link href={`/buscar?${new URLSearchParams(Object.entries({ categoria: f.categoria, dia: f.dia, q: f.q }).filter(([, v]) => v) as [string, string][])}`} className="text-sm font-semibold underline underline-offset-4">
              Ver em todas as cidades
            </Link>
          )}
          {alertasDisponiveis() && temFiltro && (
            <AlertaBusca
              criterios={{ tipo: "perfil", categoria: f.categoria, regiao: f.regiao, dia: f.dia, termo: f.q }}
              descricao={descreverAlerta({ tipo: "perfil", categoria: f.categoria, regiao: f.regiao, termo: f.q })}
            />
          )}
        </div>
      )}

      {parecidos.length > 0 && cat && (
        <section aria-labelledby="t-parecidos" className="mb-8 mt-8">
          <h2 id="t-parecidos" className="titulo-cartao">{nomeCategoria(cat).split(/ e | \(/)[0]} em {f.dia && !reg ? "outros dias" : "outras cidades"}</h2>
          <p className="mt-1 texto-apoio">Pode valer perguntar se atende você.</p>
          <div data-holofote className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {parecidos.map((p) => (
              <CartaoPerfil key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      {resultado.length > 0 ? (
        <div className="mt-8 flex flex-col gap-3 rounded-[28px] bg-limao-claro p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-titulo font-bold">Sem tempo de escolher?</p>
            <p className="text-sm text-grafite/70">Conte o que precisa uma vez e até 3 profissionais da região te chamam. Grátis.</p>
          </div>
          <Link href={linkPedir} className={`${estiloBotaoEscuro} shrink-0`}>
            Pedir orçamentos
          </Link>
        </div>
      ) : (
        <div className="mt-4">
          <ConviteProfissional categoria={cat} regiao={reg} />
        </div>
      )}

      <ApoioLojas lojas={lojas} className="mt-6" />

      <p className="mt-6 text-sm text-grafite/70">
        Conhece um bom profissional que ainda não está aqui?{" "}
        <Link href={`/indicar${f.categoria ? `?categoria=${f.categoria}` : ""}`} className="font-semibold underline underline-offset-4">Indique ele</Link>, a gente convida.
      </p>

      {resultado.length > 0 && (
        <p className="mt-2 text-sm text-grafite/70">
          Não achou quem queria?{" "}
          <Link href={linkPublicar} className="font-semibold underline underline-offset-4">Publique o que precisa</Link> e receba interessados.
        </p>
      )}

      {resultado.length > 0 && (
        <p className="mt-6 text-xs text-grafite/60">
          Perfis marcados como Destaque pagaram para aparecer primeiro. Os demais aparecem por verificação e avaliações.
        </p>
      )}
    </Pagina>
  );
}
