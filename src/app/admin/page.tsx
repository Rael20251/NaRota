import Link from "next/link";
import { Admin } from "@/components/Admin";
import { ContasBloqueadas } from "@/components/ContasBloqueadas";
import { contasBloqueadas } from "@/lib/moderacao";
import { IdentidadeAdmin } from "@/components/IdentidadeAdmin";
import { PedidosSemProfissional } from "@/components/PedidosSemProfissional";
import { IndicacoesAdmin } from "@/components/IndicacoesAdmin";
import { indicacoesAbertas } from "@/lib/indicarProfissional";
import { SITE_URL } from "@/lib/site";
import { pedidosSemProfissional } from "@/lib/orcamentos";
import { filaIdentidade } from "@/lib/identidade";
import { MetasPiloto } from "@/components/MetasPiloto";
import { Pagina } from "@/components/Pagina";
import { PainelMetricas } from "@/components/PainelMetricas";
import { dadosPainel, painelDemonstracao } from "@/lib/painel";
import { calcularMetas, dadosDemonstracao } from "@/lib/metas";
import { dadosMetasPiloto, filaModeracao, resumoAdmin } from "@/lib/repo";
import { garantirAdmin } from "@/lib/adminServidor";
import { QuadroOrigens } from "@/components/QuadroOrigens";
import { dadosOrigens, nomeOrigem, origensDemonstracao } from "@/lib/origens";
import { AbaVisivel } from "@/components/AbaVisivel";
import { LojasAdmin } from "@/components/LojasAdmin";
import { lojasAdmin, lojasDemonstracao } from "@/lib/lojasBanco";
import { AreaAdmin } from "@/components/AreaAdmin";
import { dadosArea, sugestoesCidade, travaLigada } from "@/lib/area";

export const metadata = { title: "Administração · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

// Abas do painel: uma coisa de cada vez. Abre em "Aprovar", que é o que mais pede ação.
const ABAS = [
  { id: "aprovar", nome: "Aprovar" },
  { id: "pedidos", nome: "Pedidos" },
  { id: "indicados", nome: "Indicados" },
  { id: "lojas", nome: "Lojas" },
  { id: "numeros", nome: "Números" },
  { id: "origens", nome: "De onde vêm" },
  { id: "area", nome: "Fora da área" },
] as const;
type Aba = (typeof ABAS)[number]["id"];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const pedida = (await searchParams).aba;
  const aba: Aba = ABAS.some((a) => a.id === pedida) ? (pedida as Aba) : "aprovar";
  await garantirAdmin();
  const [fila, numeros, dadosMetas, painel, identidades, semProfissional, indicados, origens, area, sugestoes, lojas, bloqueadas] = await Promise.all([
    filaModeracao(),
    resumoAdmin(),
    dadosMetasPiloto().catch(() => false as const),
    // Se o painel falhar (ex.: migração ainda não aplicada), a moderação continua funcionando.
    dadosPainel().catch((e) => (console.error("[painel]", e), false as const)),
    filaIdentidade().catch((e) => (console.error("[identidade]", e), null)),
    pedidosSemProfissional().catch((e) => (console.error("[sem profissional]", e), null)),
    indicacoesAbertas().catch((e) => (console.error("[indicados]", e), null)),
    dadosOrigens().catch((e) => (console.error("[origens]", e), null)),
    // Sem a migração 20261214 a aba mostra um aviso; o resto do painel segue normal.
    dadosArea().catch((e) => (console.error("[área]", e), null)),
    sugestoesCidade().catch((e) => (console.error("[sugestões]", e), null)),
    lojasAdmin().catch((e) => (console.error("[lojas]", e), null)),
    contasBloqueadas().catch((e) => (console.error("[contas bloqueadas]", e), null)),
  ]);
  // Sem banco (demonstração): números fictícios. Banco sem a migração 20261213: o quadro não aparece.
  const linhasOrigem = origens ?? (fila ? null : origensDemonstracao);
  const nomesOrigem = Object.fromEntries((linhasOrigem ?? []).map((l) => [l.origem, nomeOrigem(l.origem)]));
  const pessoas7d = (linhasOrigem ?? []).reduce((t, l) => t + l.pessoas7d, 0);
  const contas7d = (linhasOrigem ?? []).reduce((t, l) => t + l.contas7d, 0);
  // Quantos itens pedem ação em cada aba (vira o número na aba e no cartão do resumo).
  const pendentes: Partial<Record<Aba, number>> = {
    // Sem banco, a fila de demonstração do componente Admin tem 5 itens.
    aprovar: (fila ? fila.length : 5) + (identidades?.length ?? 0),
    pedidos: semProfissional?.length ?? 0,
    indicados: indicados?.length ?? 0,
    lojas: (lojas ?? []).filter((l) => l.status === "interesse").length,
    // Tentativas de contas que ainda não foram liberadas (pede olhar).
    area: new Set((area?.bloqueios ?? []).filter((b) => b.conta && !b.conta.liberado).map((b) => b.conta!.id)).size,
  };
  const resumo = [
    { aba: "aprovar" as Aba, n: pendentes.aprovar ?? 0, t: "para aprovar", acao: true },
    { aba: "pedidos" as Aba, n: pendentes.pedidos ?? 0, t: "pedidos sem profissional", acao: true },
    { aba: "indicados" as Aba, n: pendentes.indicados ?? 0, t: "profissionais indicados", acao: true },
    { aba: "origens" as Aba, n: pessoas7d, t: `pessoas novas em 7 dias · ${contas7d} contas`, acao: false },
  ];
  return (
    <Pagina
      titulo="Administração"
      sub={fila ? "O que pede ação aparece primeiro. Só entra na busca o que for aprovado aqui." : "Demonstração: nada aqui é salvo."}
    >
      <div className="space-y-5">
        {/* Resumo: um número por assunto; tocar abre a aba. */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {resumo.map((r) => (
            <Link
              key={r.aba}
              href={`/admin?aba=${r.aba}`}
              className={`rounded-[22px] p-4 shadow-leve ring-1 transition-shadow hover:shadow-flutua ${
                r.acao && r.n > 0 ? "bg-grafite text-white ring-grafite" : "bg-white ring-linha"
              }`}
            >
              <p className={`font-titulo text-3xl font-extrabold leading-none ${r.acao && r.n > 0 ? "text-limao" : ""}`}>{r.n.toLocaleString("pt-BR")}</p>
              <p className={`mt-1.5 text-xs font-semibold leading-snug ${r.acao && r.n > 0 ? "text-white/70" : "text-grafite/60"}`}>{r.t}</p>
            </Link>
          ))}
        </div>

        {/* Abas. No celular deslizam para o lado. */}
        <nav aria-label="Seções do painel" className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <AbaVisivel aba={aba} />
          <div className="flex w-max gap-1 rounded-full bg-white p-1 shadow-leve ring-1 ring-linha">
            {ABAS.map((a) => {
              const ativa = a.id === aba;
              const n = pendentes[a.id];
              return (
                <Link
                  key={a.id}
                  href={`/admin?aba=${a.id}`}
                  aria-current={ativa ? "page" : undefined}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                    ativa ? "bg-grafite text-white" : "text-grafite/70 hover:bg-nevoa"
                  }`}
                >
                  {a.nome}
                  {!!n && <span className={`rounded-full px-1.5 text-xs ${ativa ? "bg-limao text-grafite" : "bg-limao-claro text-verde"}`}>{n}</span>}
                </Link>
              );
            })}
            <Link href="/admin/relatorio" className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold text-grafite/70 hover:bg-nevoa">
              Relatório ↗
            </Link>
          </div>
        </nav>

        {aba === "aprovar" && (
          <>
            <Admin fila={fila ?? undefined} numeros={numeros ?? undefined} />
            {identidades && <IdentidadeAdmin fila={identidades} />}
            <ContasBloqueadas contas={bloqueadas ?? []} />
          </>
        )}
        {aba === "pedidos" && <PedidosSemProfissional pedidos={semProfissional ?? []} />}
        {aba === "indicados" && <IndicacoesAdmin indicacoes={indicados ?? []} site={SITE_URL} />}
        {aba === "lojas" &&
          (lojas || !fila ? (
            <LojasAdmin lojas={lojas ?? (fila ? [] : lojasDemonstracao())} site={SITE_URL} />
          ) : (
            <p className="rounded-2xl bg-white p-4 text-sm text-grafite/70 ring-1 ring-linha">As lojas aparecem depois que a migração 20261225 for aplicada.</p>
          ))}
        {aba === "numeros" && (
          <>
            {/* Se a consulta das metas falhar, o resto do painel continua funcionando. */}
            {painel !== false && <PainelMetricas p={painel ?? painelDemonstracao()} demonstracao={!painel} />}
            {dadosMetas !== false && <MetasPiloto metas={calcularMetas(dadosMetas ?? dadosDemonstracao)} demonstracao={!dadosMetas} />}
          </>
        )}
        {aba === "origens" &&
          (linhasOrigem ? (
            <QuadroOrigens linhas={linhasOrigem} nomes={nomesOrigem} site={SITE_URL} demonstracao={!origens} />
          ) : (
            <p className="rounded-2xl bg-white p-4 text-sm text-grafite/70 ring-1 ring-linha">Os números de origem ainda não estão disponíveis.</p>
          ))}
        {aba === "area" &&
          (area ? (
            <AreaAdmin
              travaLigada={travaLigada()}
              sugestoes={sugestoes ?? []}
              liberadas={area.liberadas}
              bloqueios={area.bloqueios.map((b) => ({
                id: b.id,
                acao: b.acao,
                em: b.em,
                conta: b.conta,
                lugar: b.pais && b.pais !== "BR" ? `Fora do Brasil (${b.pais})` : [b.cidade, b.uf].filter(Boolean).join(" / ") || "Lugar desconhecido",
              }))}
            />
          ) : (
            <p className="rounded-2xl bg-white p-4 text-sm text-grafite/70 ring-1 ring-linha">A lista de quem foi barrado aparece depois que a migração 20261214 for aplicada.</p>
          ))}
      </div>
    </Pagina>
  );
}
