import { Car, CreditCard, QrCode, Search } from "lucide-react";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import type { Painel } from "@/lib/painel";
import { Cartao } from "./ui";

const real = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) => n.toLocaleString("pt-BR");

function Numero({ v, t, destaque }: { v: string; t: string; destaque?: boolean }) {
  return (
    <div className={`rounded-2xl p-3 ${destaque ? "bg-grafite text-white" : "bg-nevoa"}`}>
      <p className="font-titulo text-2xl font-extrabold leading-none sm:text-3xl">{v}</p>
      <p className={`mt-1 text-xs font-semibold ${destaque ? "text-white/60" : "text-grafite/60"}`}>{t}</p>
    </div>
  );
}

/** Colunas simples (uma série só): passe o mouse ou toque para ver o número. */
function Colunas({ dados, titulo }: { dados: { rotulo: string; n: number }[]; titulo: string }) {
  const max = Math.max(1, ...dados.map((d) => d.n));
  return (
    <figure className="mt-4">
      <figcaption className="text-xs font-bold uppercase tracking-wider text-grafite/50">{titulo}</figcaption>
      <div className="mt-2 flex h-28 items-end gap-[2px] border-b border-linha" role="img" aria-label={`${titulo}: ${dados.map((d) => `${d.rotulo} ${d.n}`).join(", ")}`}>
        {dados.map((d) => (
          <div key={d.rotulo} className="group relative flex h-full flex-1 items-end" title={`${d.rotulo}: ${num(d.n)}`}>
            <div className="w-full rounded-t-[4px] bg-verde transition-colors group-hover:bg-limao-escuro" style={{ height: `${Math.max(d.n ? 4 : 0, (d.n / max) * 100)}%` }} />
            <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-grafite px-1.5 py-0.5 text-[11px] font-bold text-white group-hover:block">
              {num(d.n)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-grafite/50">
        <span>{dados[0]?.rotulo}</span>
        <span>{dados[dados.length - 1]?.rotulo}</span>
      </div>
    </figure>
  );
}

/** Ranking em barras horizontais (uma cor só; o nome e o número ficam em texto). */
function Ranking({ titulo, itens, nome }: { titulo: string; itens: { slug: string; n: number }[]; nome: (s: string) => string }) {
  const max = Math.max(1, ...itens.map((i) => i.n));
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-grafite/50">{titulo}</p>
      {itens.length ? (
        <ol className="mt-2 space-y-1.5">
          {itens.map((i) => (
            <li key={i.slug} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
              <span className="truncate font-semibold">{nome(i.slug)}</span>
              <span className="tabular-nums text-grafite/60">{num(i.n)}</span>
              <span className="col-span-2 h-1.5 rounded-full bg-nevoa">
                <span className="block h-full rounded-full bg-verde" style={{ width: `${(i.n / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-grafite/50">Ainda sem buscas com filtro.</p>
      )}
    </div>
  );
}

function Titulo({ Icone, t, sub }: { Icone: typeof Car; t: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-limao-claro text-verde">
        <Icone aria-hidden="true" className="h-5 w-5" />
      </span>
      <div>
        <h2 className="text-lg font-extrabold">{t}</h2>
        <p className="text-sm text-grafite/60">{sub}</p>
      </div>
    </div>
  );
}

const statusMotorista: Record<string, string> = { ativo: "Ativo", pendente: "Em análise", recusado: "Recusado" };

/** Painel de métricas do admin: motoristas, entradas por QR, pagantes e procura por serviços. */
export function PainelMetricas({ p, demonstracao }: { p: Painel; demonstracao: boolean }) {
  return (
    <section aria-labelledby="t-metricas" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="t-metricas" className="text-2xl font-extrabold tracking-tight">Painel de métricas</h2>
        {demonstracao && <span className="rounded-full bg-limao-claro px-3 py-1 text-xs font-bold text-verde">Números de exemplo (demonstração)</span>}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Cartao>
          <Titulo Icone={Car} t="Motoristas parceiros" sub="Quem pediu para ser parceiro e quantos estão com o QR ativo." />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Numero v={num(p.motoristas.total)} t="cadastrados" destaque />
            <Numero v={num(p.motoristas.ativos)} t="ativos" />
            <Numero v={num(p.motoristas.pendentes)} t="em análise" />
            <Numero v={num(p.motoristas.novos30d)} t="novos em 30 dias" />
          </div>
          <Colunas titulo="Novos motoristas por semana" dados={p.motoristas.porSemana} />
        </Cartao>

        <Cartao>
          <Titulo Icone={Search} t="Procura por serviços" sub="Quantas buscas as pessoas fizeram, sem guardar o que digitaram." />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Numero v={num(p.procura.buscasHoje)} t="buscas hoje" destaque />
            <Numero v={num(p.procura.buscas7d)} t="em 7 dias" />
            <Numero v={num(p.procura.buscas30d)} t="em 30 dias" />
          </div>
          <Colunas titulo="Buscas por dia (14 dias)" dados={p.procura.porDia.map((d) => ({ rotulo: `${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}`, n: d.n }))} />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Numero v={num(p.procura.visitasPerfil30d)} t="visitas a perfis (30d)" />
            <Numero v={num(p.procura.contatos30d)} t="chamadas no WhatsApp (30d)" />
            <Numero v={num(p.procura.pedidosOrcamento30d)} t="pedidos de orçamento (30d)" />
          </div>
        </Cartao>

        <Cartao>
          <Titulo Icone={QrCode} t="Entradas pelo QR" sub="Pessoas que chegaram pelo link ou QR de um motorista." />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Numero v={num(p.qr.total)} t="entradas no total" destaque />
            <Numero v={num(p.qr.ultimos30d)} t="em 30 dias" />
            <Numero v={num(p.qr.cadastrosVindos)} t="contas criadas" />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Ranking titulo="Profissões mais buscadas (30d)" itens={p.procura.topProfissoes} nome={nomeCategoria} />
            <Ranking titulo="Cidades mais buscadas (30d)" itens={p.procura.topCidades} nome={nomeRegiao} />
          </div>
        </Cartao>

        <Cartao>
          <Titulo Icone={CreditCard} t="Pagantes" sub="Destaques pagos pelo Pix (Mercado Pago) e planos Pro." />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Numero v={real(p.pagantes.receitaTotalCentavos)} t="recebido no total" destaque />
            <Numero v={real(p.pagantes.receita30dCentavos)} t="em 30 dias" />
            <Numero v={num(p.pagantes.pagamentos)} t="pagamentos" />
            <Numero v={num(p.pagantes.destaquesAtivos)} t="destaques no ar agora" />
            <Numero v={num(p.pagantes.planosPro)} t="planos Pro" />
          </div>
        </Cartao>
      </div>

      <Cartao>
        <h3 className="text-lg font-extrabold">Por motorista</h3>
        <p className="text-sm text-grafite/60">
          Tudo que veio pelo QR de cada um. A receita conta os destaques pagos por quem chegou pelo QR dele: é a base para calcular a comissão.
        </p>
        {p.motoristas.lista.length ? (
          <div className="-mx-1 mt-4 overflow-x-auto px-1">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-grafite/50 whitespace-nowrap">
                <tr className="border-b border-linha">
                  <th className="py-2 pr-3 font-bold">Motorista</th>
                  <th className="py-2 pr-3 font-bold">Situação</th>
                  <th className="py-2 pr-3 text-right font-bold">Entradas</th>
                  <th className="py-2 pr-3 text-right font-bold">30 dias</th>
                  <th className="py-2 pr-3 text-right font-bold">Contas</th>
                  <th className="py-2 pr-3 text-right font-bold">Chamadas</th>
                  <th className="py-2 pr-3 text-right font-bold">Pagantes</th>
                  <th className="py-2 text-right font-bold">Receita indicada</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {p.motoristas.lista.map((m) => (
                  <tr key={m.codigo} className="border-b border-linha last:border-0">
                    <td className="py-2.5 pr-3">
                      <span className="block font-bold">{m.nome}</span>
                      <span className="text-xs text-grafite/50">{m.codigo}</span>
                    </td>
                    <td className="py-2.5 pr-3">{statusMotorista[m.status] ?? m.status}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{num(m.acessos)}</td>
                    <td className="py-2.5 pr-3 text-right">{num(m.acessos30d)}</td>
                    <td className="py-2.5 pr-3 text-right">{num(m.cadastros)}</td>
                    <td className="py-2.5 pr-3 text-right">{num(m.contatos)}</td>
                    <td className="py-2.5 pr-3 text-right">{num(m.pagamentos)}</td>
                    <td className="py-2.5 text-right font-semibold">{real(m.receitaCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-grafite/60">Nenhum motorista cadastrado ainda.</p>
        )}
      </Cartao>
    </section>
  );
}
