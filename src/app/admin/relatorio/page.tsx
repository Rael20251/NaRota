import Link from "next/link";
import { Imprimir } from "@/components/Imprimir";
import { Pagina } from "@/components/Pagina";
import { Cartao } from "@/components/ui";
import { garantirAdmin } from "@/lib/adminServidor";
import { hojeBrasilia } from "@/lib/dias";
import { calcularMetas, dadosDemonstracao } from "@/lib/metas";
import { lerPeriodo, montarRelatorio } from "@/lib/relatorio";
import { dadosRelatorio, relatorioDemonstracao } from "@/lib/relatorioBanco";
import { dadosMetasPiloto } from "@/lib/repo";

export const metadata = { title: "Relatório · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

const real = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) => n.toLocaleString("pt-BR");
const PERIODOS = [
  ["semana", "Semana passada"],
  ["7d", "7 dias"],
  ["30d", "30 dias"],
  ["piloto", "Piloto inteiro"],
] as const;

function Numero({ v, t, ajuda }: { v: string; t: string; ajuda?: string }) {
  return (
    <div className="rounded-2xl bg-nevoa p-3 print:border print:border-linha">
      <p className="font-titulo text-2xl font-extrabold leading-none">{v}</p>
      <p className="mt-1 text-xs font-semibold text-grafite/60">{t}</p>
      {ajuda && <p className="mt-0.5 text-[11px] text-grafite/50">{ajuda}</p>}
    </div>
  );
}

/** Relatório semanal por motorista (4.5) e do piloto (6.2). Dá para imprimir ou baixar a planilha. */
export default async function RelatorioPage({ searchParams }: { searchParams: Promise<{ periodo?: string; de?: string; ate?: string }> }) {
  await garantirAdmin();
  const periodo = lerPeriodo(hojeBrasilia(), await searchParams);
  const [dados, metas] = await Promise.all([dadosRelatorio(periodo), dadosMetasPiloto().catch(() => null)]);
  const demo = !dados;
  const r = montarRelatorio(dados ?? relatorioDemonstracao());
  const m = calcularMetas(metas ?? dadosDemonstracao);
  const t = r.totais;
  const c = r.comparecimento;
  const csv = `/api/admin/relatorio?${new URLSearchParams(periodo.chave === "livre" ? { de: periodo.de, ate: periodo.ate } : { periodo: periodo.chave })}`;

  return (
    <Pagina titulo="Relatório" sub={`${periodo.rotulo}${demo ? " · demonstração, números fictícios" : ""}`}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {PERIODOS.map(([chave, nome]) => (
            <Link
              key={chave}
              href={`/admin/relatorio?periodo=${chave}`}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${periodo.chave === chave ? "bg-grafite text-white" : "bg-nevoa text-grafite"}`}
            >
              {nome}
            </Link>
          ))}
          <form action="/admin/relatorio" className="flex items-center gap-1 text-sm">
            <input type="date" name="de" defaultValue={periodo.de} className="rounded-xl border border-linha px-2 py-1.5" aria-label="De" />
            <input type="date" name="ate" defaultValue={periodo.ate} className="rounded-xl border border-linha px-2 py-1.5" aria-label="Até" />
            <button className="rounded-xl bg-nevoa px-3 py-1.5 font-semibold">Ver</button>
          </form>
          <span className="flex-1" />
          <a href={csv} className="rounded-full bg-limao px-4 py-2 text-sm font-bold text-grafite">Baixar planilha</a>
          <Imprimir />
          <Link href="/admin" className="text-sm underline">Voltar ao admin</Link>
        </div>

        <Cartao>
          <h2 className="font-extrabold">Metas do piloto (desde o começo)</h2>
          <p className="mt-1 text-sm text-grafite/60">Para a decisão de 14/02. São metas para aprender, não previsões.</p>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y divide-linha">
              {m.indicadores.map((i) => (
                <tr key={i.chave}>
                  <td className="py-2">{i.nome}</td>
                  <td className="whitespace-nowrap py-2 text-right font-bold">{num(i.valor)} <span className="font-normal text-grafite/50">de {num(i.meta)}</span></td>
                  <td className="w-16 py-2 text-right">{i.valor >= i.meta ? "✓" : `${Math.round((i.valor / i.meta) * 100)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>

        <Cartao>
          <h2 className="font-extrabold">Do QR ao serviço, no período</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Numero v={num(t.acessosQr)} t="Acessos pelo QR" />
            <Numero v={num(t.contasPeloQr)} t="Contas vindas do QR" ajuda={`${num(t.contasNovas)} contas novas no total`} />
            <Numero v={num(t.contatos)} t="Contatos pelo WhatsApp" ajuda={`${num(t.contatosPeloQr)} vindos do QR`} />
            <Numero v={num(t.fecharamOsDois)} t="Contratações confirmadas" ajuda="os dois lados disseram que fechou" />
            <Numero v={num(t.buscas)} t="Buscas" />
            <Numero v={num(t.visitasPerfil)} t="Visitas a perfis" />
            <Numero v={r.conversaoQr === null ? "–" : `${String(r.conversaoQr).replace(".", ",")}%`} t="Contatos por acesso ao QR" />
            <Numero v={num(t.orcamentos)} t="Pedidos de orçamento" />
          </div>
        </Cartao>

        <Cartao>
          <h2 className="font-extrabold">Comparecimento</h2>
          <p className="mt-1 text-sm text-grafite/60">Serviços com dia marcado dentro do período: confirmação na véspera e resposta do cliente no dia seguinte.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Numero v={num(c.servicos)} t="Serviços com dia marcado" />
            <Numero v={num(c.confirmaramVespera)} t="Confirmaram na véspera" />
            <Numero v={num(c.avisaramQueNao)} t="Avisaram que não iam" />
            <Numero v={c.taxa === null ? "–" : `${String(c.taxa).replace(".", ",")}%`} t="Compareceram" ajuda={`${c.compareceram} de ${c.respondidos} respondidos`} />
          </div>
        </Cartao>

        <Cartao>
          <h2 className="font-extrabold">Por motorista parceiro</h2>
          <p className="mt-1 text-sm text-grafite/60">Base do repasse. As buscas não são separadas por motorista; os contatos contam quando a pessoa chegou pelo QR dele.</p>
          {r.motoristas.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-grafite/50">
                  <tr><th className="py-2">Motorista</th><th className="text-right">Acessos</th><th className="text-right">Contas</th><th className="text-right">Contatos</th><th className="text-right">Pagos</th><th className="text-right">Receita</th></tr>
                </thead>
                <tbody className="divide-y divide-linha">
                  {r.motoristas.map((x) => (
                    <tr key={x.codigo}>
                      <td className="py-2"><b>{x.nome}</b> <span className="text-grafite/50">{x.codigo}{x.status !== "ativo" ? ` · ${x.status}` : ""}</span></td>
                      <td className="text-right">{num(x.acessos)}</td>
                      <td className="text-right">{num(x.contas)}</td>
                      <td className="text-right">{num(x.contatos)}</td>
                      <td className="text-right">{num(x.pagamentos)}</td>
                      <td className="text-right">{real(x.receitaCentavos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-sm text-grafite/60">Nenhum motorista ativo ainda.</p>
          )}
        </Cartao>

        <Cartao>
          <h2 className="font-extrabold">Oferta, confiança e dinheiro</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Numero v={num(t.perfisNovos)} t="Perfis novos" ajuda={`${num(t.perfisPublicados)} publicados hoje`} />
            <Numero v={num(t.avaliacoes)} t="Avaliações" ajuda={t.notaMedia === null ? undefined : `nota média ${String(t.notaMedia).replace(".", ",")}`} />
            <Numero v={num(t.identidadesAprovadas)} t="Identidades conferidas" />
            <Numero v={num(t.denuncias)} t="Denúncias" />
            <Numero v={num(t.pagamentos)} t="Destaques pagos" />
            <Numero v={real(t.receitaCentavos)} t="Receita" />
          </div>
          {r.topProfissoes.length > 0 && (
            <p className="mt-3 text-sm text-grafite/70"><b>Mais buscados:</b> {r.topProfissoes.map((p) => `${p.nome} (${num(p.n)})`).join(", ")}</p>
          )}
        </Cartao>
      </div>
    </Pagina>
  );
}
