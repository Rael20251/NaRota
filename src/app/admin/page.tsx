import Link from "next/link";
import { Admin } from "@/components/Admin";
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

export const metadata = { title: "Administração · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await garantirAdmin();
  const [fila, numeros, dadosMetas, painel, identidades, semProfissional, indicados, origens] = await Promise.all([
    filaModeracao(),
    resumoAdmin(),
    dadosMetasPiloto().catch(() => false as const),
    // Se o painel falhar (ex.: migração ainda não aplicada), a moderação continua funcionando.
    dadosPainel().catch((e) => (console.error("[painel]", e), false as const)),
    filaIdentidade().catch((e) => (console.error("[identidade]", e), null)),
    pedidosSemProfissional().catch((e) => (console.error("[sem profissional]", e), null)),
    indicacoesAbertas().catch((e) => (console.error("[indicados]", e), null)),
    dadosOrigens().catch((e) => (console.error("[origens]", e), null)),
  ]);
  // Sem banco (demonstração): números fictícios. Banco sem a migração 20261213: o quadro não aparece.
  const linhasOrigem = origens ?? (fila ? null : origensDemonstracao);
  const nomesOrigem = Object.fromEntries((linhasOrigem ?? []).map((l) => [l.origem, nomeOrigem(l.origem)]));
  return (
    <Pagina
      titulo="Administração"
      sub={
        fila
          ? "Aprovar perfis e vagas e tratar denúncias. Só aparece na busca o que for aprovado aqui."
          : "Aprovar perfis e vagas, conferir documentos e tratar denúncias. Demonstração: nada aqui é salvo."
      }
    >
      <div className="space-y-6">
        <Link href="/admin/relatorio" className="flex items-center justify-between rounded-2xl bg-grafite px-4 py-3 text-white">
          <span><b>Relatório da semana e do piloto</b><span className="block text-sm text-white/60">Por motorista, comparecimento e metas. Imprimir ou baixar planilha.</span></span>
          <span aria-hidden="true">→</span>
        </Link>
        {semProfissional && <PedidosSemProfissional pedidos={semProfissional} />}
        {indicados && <IndicacoesAdmin indicacoes={indicados} site={SITE_URL} />}
        {identidades && <IdentidadeAdmin fila={identidades} />}
        {/* Se a consulta das metas falhar, a fila de moderação continua funcionando. */}
        {linhasOrigem && <QuadroOrigens linhas={linhasOrigem} nomes={nomesOrigem} site={SITE_URL} demonstracao={!origens} />}
        {painel !== false && <PainelMetricas p={painel ?? painelDemonstracao()} demonstracao={!painel} />}
        {dadosMetas !== false && <MetasPiloto metas={calcularMetas(dadosMetas ?? dadosDemonstracao)} demonstracao={!dadosMetas} />}
        <Admin fila={fila ?? undefined} numeros={numeros ?? undefined} />
      </div>
    </Pagina>
  );
}
