import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { MinhaConta } from "@/components/MinhaConta";
import { Pagina } from "@/components/Pagina";
import { Cartao } from "@/components/ui";
import { COOKIE_CONVITE, COOKIE_ORIGEM } from "@/middleware";
import { authAtiva, sessaoAtual } from "@/lib/auth";
import { contaDaSessao, resumoDaConta } from "@/lib/contas";
import { colegasIndicados, desempenhoDoAnuncio, vagasParaMim } from "@/lib/desempenho";
import { pedidosRecebidos } from "@/lib/orcamentos";
import { listarAgenda } from "@/lib/agenda";
import { urlDoSite } from "@/lib/avisar";
import { avisosAtivos } from "@/lib/avisos";
import { estadoIdentidade } from "@/lib/identidade";

export const metadata: Metadata = { title: "Minha conta · NaRota", robots: { index: false } };

export default async function ContaPage() {
  if (!authAtiva()) {
    return (
      <Pagina titulo="Minha conta">
        <Cartao className="mx-auto max-w-md text-center">
          <p className="text-grafite/70">O login ainda não foi ligado neste site.</p>
        </Cartao>
      </Pagina>
    );
  }
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar?proximo=/conta");
  const jar = await cookies();
  const conta = await contaDaSessao(sessao, jar.get(COOKIE_ORIGEM)?.value, jar.get(COOKIE_CONVITE)?.value);
  if (!conta) redirect("/entrar");
  const resumo = await resumoDaConta(conta.id);
  const anuncio = resumo.anuncios.find((a) => a.status !== "oculto") ?? null;
  const [desempenho, pedidos, vagas, indicados, agenda, identidade] = await Promise.all([
    anuncio?.status === "publicado" ? desempenhoDoAnuncio(anuncio.id) : null,
    anuncio ? pedidosRecebidos(conta.id) : [],
    anuncio ? vagasParaMim(anuncio.categoria, anuncio.regioes) : [],
    colegasIndicados(conta.id),
    // Se a agenda falhar (ex.: migração ainda não aplicada), o resto da conta continua funcionando.
    anuncio ? listarAgenda(conta.id).catch((e) => (console.error("[agenda]", e), [])) : [],
    anuncio ? estadoIdentidade(conta.id).catch((e) => (console.error("[identidade]", e), null)) : null,
  ]);
  const extras = {
    desempenho,
    pedidos,
    vagas,
    indicados,
    linkConvite: conta.codigoConvite ? `${urlDoSite()}/ofereco?convite=${conta.codigoConvite}` : null,
    avisosLigados: avisosAtivos(),
    agenda,
    identidade,
  };
  return (
    <Pagina titulo={`Olá, ${conta.nome.split(" ")[0]}`} sub={sessao.email ?? undefined}>
      <MinhaConta conta={conta} {...resumo} extras={extras} />
    </Pagina>
  );
}
