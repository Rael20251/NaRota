import { BriefcaseBusiness } from "lucide-react";
import { Vazio } from "@/components/Vazio";
import Link from "next/link";
import { OpcoesCategoria, OpcoesRegiao } from "@/components/OpcoesCatalogo";
import { Pagina } from "@/components/Pagina";
import { CartaoOportunidade, estiloBotao, estiloBotaoEscuro, estiloCampo } from "@/components/ui";
import { periodos, tiposOportunidade } from "@/lib/quando";
import { AlertaBusca } from "@/components/AlertaBusca";
import { alertasDisponiveis, descreverAlerta } from "@/lib/alertas";
import { listarOportunidades } from "@/lib/repo";

export const metadata = { title: "Diárias, freelas e vagas · NaRota", description: "Diárias, freelas e vagas abertas no DF e no Entorno, perto de você." };

type Filtro = { categoria?: string; regiao?: string; tipo?: string; periodo?: string; ordem?: string };

export default async function ProcuroTrabalho({ searchParams }: { searchParams: Promise<Filtro> }) {
  const f = await searchParams;
  const lista = await listarOportunidades(f);
  // Ordenar por pagamento só faz sentido quando há pelo menos 2 vagas com valor informado.
  const comValor = lista.filter((o) => o.remuneracao).length;
  const ordens = [
    { slug: "recentes", nome: "Mais recentes" },
    { slug: "data", nome: "Data mais próxima" },
    ...(comValor >= 2 || f.ordem === "remuneracao" ? [{ slug: "remuneracao", nome: "Maior pagamento" }] : []),
  ];
  const temFiltro = !!(f.categoria || f.regiao || f.tipo || f.periodo || (f.ordem && f.ordem !== "recentes"));
  return (
    <Pagina titulo="Diárias, freelas e vagas" sub="Oportunidades publicadas por famílias, condomínios e empresas do DF e do Entorno.">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div>
          <form method="get" className="grid grid-cols-2 gap-3 rounded-3xl bg-white p-5 shadow-leve sm:grid-cols-3">
            <label className="text-sm font-semibold">
              Área
              <select name="categoria" defaultValue={f.categoria ?? ""} className={`${estiloCampo} mt-1`}>
                <option value="">Todas</option>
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
              Tipo
              <select name="tipo" defaultValue={f.tipo ?? ""} className={`${estiloCampo} mt-1`}>
                <option value="">Todos</option>
                {tiposOportunidade.map((t) => (
                  <option key={t.slug} value={t.slug}>{t.nome}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Quando
              <select name="periodo" defaultValue={f.periodo ?? ""} className={`${estiloCampo} mt-1`}>
                <option value="">Qualquer data</option>
                {periodos.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.nome}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Ordenar
              <select name="ordem" defaultValue={f.ordem ?? "recentes"} className={`${estiloCampo} mt-1`}>
                {ordens.map((o) => (
                  <option key={o.slug} value={o.slug}>{o.nome}</option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button className={`${estiloBotaoEscuro} w-full`}>Filtrar</button>
            </div>
          </form>
          <div className="mt-6 flex items-baseline justify-between">
            <p className="font-semibold">
              {lista.length} {lista.length === 1 ? "oportunidade" : "oportunidades"}
            </p>
            {temFiltro && (
              <Link href="/procuro-trabalho" className="text-sm underline underline-offset-4">Limpar filtros</Link>
            )}
          </div>
          <div data-holofote className="mt-3 grid gap-3">
            {lista.map((o) => (
              <CartaoOportunidade key={o.id} o={o} />
            ))}
            {!lista.length && (
              <Vazio Icone={BriefcaseBusiness} titulo={temFiltro ? "Nenhuma vaga com esses filtros agora" : "Nenhuma vaga aberta agora"} texto="As vagas novas aparecem aqui. Enquanto isso, crie seu perfil para quem contrata achar você.">
                <Link href="/ofereco?tipo=trabalho" className={estiloBotao}>Criar meu perfil grátis</Link>
                {alertasDisponiveis() && (
                  <AlertaBusca
                    criterios={{ tipo: "vaga", categoria: f.categoria, regiao: f.regiao, tipoVaga: f.tipo }}
                    descricao={descreverAlerta({ tipo: "vaga", categoria: f.categoria, regiao: f.regiao })}
                  />
                )}
              </Vazio>
            )}
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-[28px] bg-limao-claro p-5">
            <h2 className="titulo-cartao">Quer ser encontrado?</h2>
            <p className="mt-1 text-sm text-grafite/70">Crie seu perfil grátis dizendo o que você faz e quando está livre. Quem contrata também procura por você.</p>
            <Link href="/ofereco?tipo=trabalho" className={`${estiloBotaoEscuro} mt-4 w-full`}>Criar meu perfil</Link>
          </div>
          <div className="rounded-[28px] bg-white p-5 shadow-leve">
            <h2 className="titulo-cartao">Precisa de alguém?</h2>
            <p className="mt-1 text-sm text-grafite/60">Publique uma diária ou vaga de graça.</p>
            <Link href="/contratar" className="mt-3 inline-block font-semibold underline underline-offset-4">Publicar oportunidade</Link>
          </div>
        </aside>
      </div>
    </Pagina>
  );
}
