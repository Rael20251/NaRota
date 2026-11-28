import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { CartaoOportunidade, estiloBotao, estiloBotaoEscuro, estiloCampo } from "@/components/ui";
import { categorias, regioes } from "@/lib/dados";
import { listarOportunidades } from "@/lib/repo";

export const metadata = { title: "Diárias, freelas e vagas · NaRota" };

export default async function ProcuroTrabalho({ searchParams }: { searchParams: Promise<{ categoria?: string; regiao?: string }> }) {
  const f = await searchParams;
  const lista = await listarOportunidades(f);
  return (
    <Pagina titulo="Diárias, freelas e vagas" sub="Oportunidades publicadas por famílias, condomínios e empresas de Brasília.">
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <form method="get" className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-sm font-semibold">
              Área
              <select name="categoria" defaultValue={f.categoria ?? ""} className={`${estiloCampo} mt-1`}>
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.nome}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Bairro
              <select name="regiao" defaultValue={f.regiao ?? ""} className={`${estiloCampo} mt-1`}>
                <option value="">Todos</option>
                {regioes.map((r) => (
                  <option key={r.slug} value={r.slug}>{r.nome}</option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button className={`${estiloBotaoEscuro} w-full`}>Filtrar</button>
            </div>
          </form>
          <p className="mt-6 font-semibold">{lista.length} oportunidades</p>
          <div className="mt-3 grid gap-3">
            {lista.map((o) => (
              <CartaoOportunidade key={o.id} o={o} />
            ))}
            {!lista.length && (
              <p className="rounded-2xl bg-white p-6 text-center text-grafite/60 ring-1 ring-black/5">Nenhuma vaga com esses filtros agora.</p>
            )}
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl bg-grafite p-5 text-white">
            <h2 className="text-lg font-extrabold">Quer ser encontrado?</h2>
            <p className="mt-1 text-sm text-white/70">Crie seu perfil grátis dizendo o que você faz e quando está livre. Quem contrata também procura por você.</p>
            <Link href="/ofereco?tipo=trabalho" className={`${estiloBotao} mt-4 w-full`}>Criar meu perfil</Link>
          </div>
          <div className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
            <h2 className="font-bold">Precisa de alguém?</h2>
            <p className="mt-1 text-sm text-grafite/60">Publique uma diária ou vaga de graça.</p>
            <Link href="/contratar" className="mt-3 inline-block font-semibold underline underline-offset-4">Publicar oportunidade</Link>
          </div>
        </aside>
      </div>
    </Pagina>
  );
}
