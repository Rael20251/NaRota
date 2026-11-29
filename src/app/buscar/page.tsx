import Link from "next/link";
import { OpcoesCategoria, OpcoesRegiao } from "@/components/OpcoesCatalogo";
import { Pagina } from "@/components/Pagina";
import { CartaoPerfil, estiloBotaoEscuro, estiloCampo } from "@/components/ui";
import { dias } from "@/lib/dados";
import { AlertaBusca } from "@/components/AlertaBusca";
import { alertasDisponiveis, descreverAlerta } from "@/lib/alertas";
import { listarPerfis } from "@/lib/repo";

export const metadata = { title: "Buscar profissional · NaRota" };

type Busca = { categoria?: string; regiao?: string; dia?: string; q?: string };

export default async function Buscar({ searchParams }: { searchParams: Promise<Busca> }) {
  const f = await searchParams;
  const resultado = await listarPerfis(f);
  const temFiltro = !!(f.categoria || f.regiao || f.dia || f.q);
  // Leva o que a pessoa buscou para o formulário de vaga.
  const paraPublicar = new URLSearchParams(
    Object.entries({ categoria: f.categoria, regiao: f.regiao, dia: f.dia, q: f.q }).filter(([, v]) => v) as [string, string][],
  ).toString();
  const linkPublicar = `/contratar${paraPublicar ? `?${paraPublicar}` : ""}`;

  return (
    <Pagina titulo="Buscar profissional" sub="Escolha o serviço e a cidade, no DF ou no Entorno. Compare avaliações, verificação e preço.">
      <form method="get" className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="text-sm font-semibold">
          Serviço
          <select name="categoria" defaultValue={f.categoria ?? ""} className={`${estiloCampo} mt-1`}>
            <option value="">Todos</option>
            <OpcoesCategoria />
          </select>
        </label>
        <label className="text-sm font-semibold">
          Cidade
          <select name="regiao" defaultValue={f.regiao ?? ""} className={`${estiloCampo} mt-1`}>
            <option value="">Todas</option>
            <OpcoesRegiao />
          </select>
        </label>
        <label className="text-sm font-semibold">
          Dia
          <select name="dia" defaultValue={f.dia ?? ""} className={`${estiloCampo} mt-1`}>
            <option value="">Qualquer dia</option>
            {dias.map((d) => (
              <option key={d.slug} value={d.slug}>{d.nome}</option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button className={`${estiloBotaoEscuro} w-full`}>Buscar</button>
        </div>
        <label className="text-sm font-semibold sm:col-span-4">
          Palavra-chave <span className="font-normal text-grafite/50">(opcional)</span>
          <input name="q" defaultValue={f.q ?? ""} placeholder="Ex.: chuveiro, passar roupa, montagem" className={`${estiloCampo} mt-1`} />
        </label>
      </form>

      <div className="mt-6 flex items-baseline justify-between">
        <p className="font-semibold">
          {resultado.length} {resultado.length === 1 ? "profissional" : "profissionais"}
        </p>
        {temFiltro && (
          <Link href="/buscar" className="text-sm underline underline-offset-4">Limpar filtros</Link>
        )}
      </div>

      {resultado.length ? (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {resultado.map((p) => (
            <CartaoPerfil key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="mt-3 rounded-2xl bg-white p-8 text-center ring-1 ring-black/5">
          <p className="text-lg font-bold">Ninguém por aqui ainda.</p>
          <p className="mt-1 text-grafite/60">Tente outra cidade ou dia, ou publique o que você precisa e receba interessados.</p>
          <Link href={linkPublicar} className={`${estiloBotaoEscuro} mt-4`}>Publicar o que preciso</Link>
          {alertasDisponiveis() && temFiltro && (
            <AlertaBusca
              criterios={{ tipo: "perfil", categoria: f.categoria, regiao: f.regiao, dia: f.dia, termo: f.q }}
              descricao={descreverAlerta({ tipo: "perfil", categoria: f.categoria, regiao: f.regiao, termo: f.q })}
            />
          )}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-limao/30 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold">Sem tempo de escolher?</p>
          <p className="text-sm text-grafite/70">Conte o que precisa uma vez e até 3 profissionais da região te chamam. Grátis.</p>
        </div>
        <Link href={`/pedir?${new URLSearchParams({ ...(f.categoria ? { categoria: f.categoria } : {}), ...(f.regiao ? { regiao: f.regiao } : {}) })}`} className={`${estiloBotaoEscuro} shrink-0`}>
          Pedir orçamentos
        </Link>
      </div>

      {resultado.length > 0 && (
        <p className="mt-6 text-sm text-grafite/70">
          Não achou quem queria?{" "}
          <Link href={linkPublicar} className="font-semibold underline underline-offset-4">Publique o que precisa</Link> e receba interessados.
        </p>
      )}

      <p className="mt-6 text-xs text-grafite/50">
        Perfis marcados como Patrocinado pagaram por destaque. Os demais aparecem por verificação e avaliações.
      </p>
    </Pagina>
  );
}
