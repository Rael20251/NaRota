import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { MinhaConta } from "@/components/MinhaConta";
import { ContaSuspensa } from "@/components/PrecisaEntrar";
import { Pagina } from "@/components/Pagina";
import { Cartao } from "@/components/ui";
import { COOKIE_CONVITE, COOKIE_ORIGEM } from "@/proxy";
import { authAtiva, sessaoAtual } from "@/lib/auth";
import { contaDaSessao, resumoDaConta } from "@/lib/contas";
import { colegasIndicados, desempenhoDoAnuncio, vagasParaMim } from "@/lib/desempenho";
import { pedidosRecebidos } from "@/lib/orcamentos";
import { listarAgenda } from "@/lib/agenda";
import { urlDoSite } from "@/lib/avisar";
import { avisosAtivos } from "@/lib/avisos";
import { estadoIdentidade } from "@/lib/identidade";
import { db } from "@/lib/repo";
import { demoIndicacoes, hojeBrasilia, indicacoesMotorista, somar, somarDias, ultimosDias, type DiaIndicacao } from "@/lib/indicacoes";
import { linkMotorista, qrSvg } from "@/lib/site";
import type { Conta } from "@/lib/contas";
import type { DadosDivulgar } from "@/components/Divulgar";

/** Monta o painel "Divulgar": QR do carro (se o código estiver ativo) e o QR do convite. */
async function dadosDivulgar(codigoAtivo: string | null, linkConvite: string | null, indicados: number, dias?: DiaIndicacao[]): Promise<DadosDivulgar> {
  let qr: DadosDivulgar["qr"] = null;
  if (codigoAtivo) {
    const lista = dias ?? (await indicacoesMotorista(codigoAtivo).catch(() => [])) ?? [];
    const hoje = hojeBrasilia();
    const link = linkMotorista(codigoAtivo);
    qr = {
      codigo: codigoAtivo,
      link,
      svg: await qrSvg(link),
      numeros: {
        hoje: somar(lista, hoje).pessoas,
        semana: somar(lista, somarDias(hoje, -6)).pessoas,
        contas: somar(lista).contas,
        total: somar(lista).pessoas,
        serie: ultimosDias(lista, 14, hoje).map((d) => d.pessoas),
      },
    };
  }
  const convite = linkConvite ? { link: linkConvite, svg: await qrSvg(linkConvite), indicados } : null;
  return { qr, convite };
}

/** Conta de demonstração (sem banco), só para ver como a página fica. */
async function Demonstracao() {
  const conta: Conta = {
    id: "demo",
    nome: "Rael Demonstração",
    email: "demo@narota",
    telefone: "61900000000",
    regiao: "aguas-claras",
    contratanteNome: null,
    contratanteTipo: "pessoa",
    plano: "gratis",
    avisos: true,
    codigoConvite: "demo1234",
  } as Conta;
  const motorista = { codigo: "RAEL", status: "ativo" as const, aplicativo: "Uber", carro: "Onix prata" };
  const anuncios = [{ id: "p1", titulo: "Diarista em Águas Claras", status: "publicado", categoria: "diarista", regioes: ["aguas-claras"], pausado: false, fotos: [] }];
  const linkConvite = `${urlDoSite()}/ofereco?convite=demo1234`;
  const extras = {
    desempenho: { visitas7: 23, visitas30: 81, contatos30: 9, fecharam: 4, orcamentos30: 2, nota: 4.8, avaliacoes: 5, dicas: [] },
    pedidos: [],
    vagas: [],
    indicados: 3,
    linkConvite,
    avisosLigados: false,
    agenda: null,
    identidade: null,
  };
  const divulgar = await dadosDivulgar("RAEL", linkConvite, 3, demoIndicacoes());
  const vagas = [
    { id: "demo-v1", titulo: "Ajudante de cozinha, folguista", status: "aberta", quando: "Data flexível", renovar: true },
    { id: "demo-v2", titulo: "Diarista toda sexta", status: "oculta", quando: "Sextas, 8h", recado: { motivo: "O preço não bate com o serviço. Confira o valor e a unidade.", podeCorrigir: true } },
  ];
  return (
    <Pagina titulo="Olá, Rael" sub="Demonstração: o banco não está ligado neste ambiente.">
      <MinhaConta conta={conta} anuncios={anuncios} vagas={vagas} motorista={motorista} extras={extras as never} divulgar={divulgar} />
    </Pagina>
  );
}

export const metadata: Metadata = { title: "Minha conta · NaRota", robots: { index: false } };

export default async function ContaPage() {
  if (!db() && !authAtiva()) return <Demonstracao />;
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
  if (conta.bloqueada) return <Pagina titulo="Minha conta"><ContaSuspensa /></Pagina>;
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
  const linkConvite = conta.codigoConvite ? `${urlDoSite()}/ofereco?convite=${conta.codigoConvite}` : null;
  const divulgar = await dadosDivulgar(resumo.motorista?.status === "ativo" ? resumo.motorista.codigo : null, linkConvite, indicados);
  const extras = {
    desempenho,
    pedidos,
    vagas,
    indicados,
    linkConvite,
    avisosLigados: avisosAtivos(),
    agenda,
    identidade,
  };
  return (
    <Pagina titulo={`Olá, ${conta.nome.split(" ")[0]}`} sub={sessao.email ?? undefined}>
      <MinhaConta conta={conta} {...resumo} extras={extras} divulgar={divulgar} />
    </Pagina>
  );
}
