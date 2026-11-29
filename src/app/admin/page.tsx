import { Admin } from "@/components/Admin";
import { MetasPiloto } from "@/components/MetasPiloto";
import { Pagina } from "@/components/Pagina";
import { PainelMetricas } from "@/components/PainelMetricas";
import { dadosPainel, painelDemonstracao } from "@/lib/painel";
import { calcularMetas, dadosDemonstracao } from "@/lib/metas";
import { dadosMetasPiloto, filaModeracao, resumoAdmin } from "@/lib/repo";
import { garantirAdmin } from "@/lib/adminServidor";

export const metadata = { title: "Administração · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await garantirAdmin();
  const [fila, numeros, dadosMetas, painel] = await Promise.all([
    filaModeracao(),
    resumoAdmin(),
    dadosMetasPiloto().catch(() => false as const),
    // Se o painel falhar (ex.: migração ainda não aplicada), a moderação continua funcionando.
    dadosPainel().catch((e) => (console.error("[painel]", e), false as const)),
  ]);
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
        {/* Se a consulta das metas falhar, a fila de moderação continua funcionando. */}
        {painel !== false && <PainelMetricas p={painel ?? painelDemonstracao()} demonstracao={!painel} />}
        {dadosMetas !== false && <MetasPiloto metas={calcularMetas(dadosMetas ?? dadosDemonstracao)} demonstracao={!dadosMetas} />}
        <Admin fila={fila ?? undefined} numeros={numeros ?? undefined} />
      </div>
    </Pagina>
  );
}
