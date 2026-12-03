import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { Compartilhar } from "@/components/Compartilhar";
import { authAtiva, sessaoAtual } from "@/lib/auth";
import { codigoDoMotorista, contaDaSessao } from "@/lib/contas";
import { colegasIndicados } from "@/lib/desempenho";
import { urlDoSite } from "@/lib/avisar";
import { demoIndicacoes, hojeBrasilia, indicacoesMotorista, somar, somarDias, ultimosDias, type Totais } from "@/lib/indicacoes";
import { linkMotorista } from "@/lib/site";
import { db } from "@/lib/repo";

export const metadata: Metadata = { title: "Minhas indicações · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

const semana = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const rotuloDia = (dia: string) => {
  const d = new Date(`${dia}T12:00:00Z`);
  return { semana: semana[d.getUTCDay()], data: `${d.getUTCDate()}/${d.getUTCMonth() + 1}` };
};
const pct = (parte: number, todo: number) => (todo > 0 ? Math.round((parte / todo) * 100) : 0);

/**
 * Página de indicações: quem tem um QR (motorista parceiro) vê quantas pessoas abriram o QR,
 * quantas criaram conta, anunciaram e chamaram um profissional. Também mostra o link de convite da conta.
 * Os números só aparecem para o dono do QR, logado na conta que pediu o código.
 */
export default async function Indicacoes({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const periodo = (await searchParams).periodo === "tudo" ? "tudo" : (await searchParams).periodo === "7" ? "7" : "30";
  const demo = !db();
  let codigo: string | null = null;
  let convidados = 0;
  let linkConvite: string | null = null;

  if (!demo) {
    if (!authAtiva()) redirect("/motorista");
    const sessao = await sessaoAtual();
    if (!sessao) redirect("/entrar?proximo=/indicacoes");
    const conta = await contaDaSessao(sessao);
    if (!conta) redirect("/entrar?proximo=/indicacoes");
    [codigo, convidados] = await Promise.all([codigoDoMotorista(conta.id), colegasIndicados(conta.id)]);
    linkConvite = conta.codigoConvite ? `${urlDoSite()}/ofereco?convite=${conta.codigoConvite}` : null;
  } else {
    codigo = "DEMO";
    convidados = 2;
    linkConvite = `${urlDoSite()}/ofereco?convite=demo1234`;
  }

  const dias = codigo ? (demo ? demoIndicacoes() : ((await indicacoesMotorista(codigo)) ?? [])) : [];
  const hoje = hojeBrasilia();
  const desde = periodo === "tudo" ? undefined : somarDias(hoje, -(Number(periodo) - 1));
  const t = somar(dias, desde);
  const hojeT = somar(dias, hoje);
  const grafico = ultimosDias(dias, 14, hoje);
  const maior = Math.max(1, ...grafico.map((d) => d.pessoas));

  return (
    <Pagina titulo="Minhas indicações" sub="Quantas pessoas chegaram ao NaRota pelo seu QR e pelo seu link de convite.">
      {demo && (
        <p className="mb-4 rounded-2xl bg-limao-claro p-3 text-sm font-semibold">Números de demonstração: o banco não está ligado neste ambiente.</p>
      )}

      {codigo ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-grafite/60">
              Seu QR <b className="font-extrabold tracking-wider text-grafite">{codigo}</b>
              {hojeT.pessoas > 0 && <> · <b className="text-grafite">{hojeT.pessoas}</b> {hojeT.pessoas === 1 ? "pessoa nova" : "pessoas novas"} hoje</>}
            </p>
            <nav aria-label="Período" className="flex gap-1 rounded-full bg-white p-1 text-sm font-semibold shadow-leve">
              {([["7", "7 dias"], ["30", "30 dias"], ["tudo", "Tudo"]] as const).map(([v, r]) => (
                <Link
                  key={v}
                  href={v === "30" ? "/indicacoes" : `/indicacoes?periodo=${v}`}
                  aria-current={periodo === v ? "page" : undefined}
                  className={`toque rounded-full px-3 py-1.5 ${periodo === v ? "bg-grafite text-white" : "text-grafite/70 hover:bg-nevoa"}`}
                >
                  {r}
                </Link>
              ))}
            </nav>
          </div>

          <Numeros t={t} />
          <Funil t={t} />

          <Cartao>
            <h2 className="titulo-cartao">Pessoas novas por dia</h2>
            <p className="text-sm text-grafite/60">Últimos 14 dias</p>
            <div className="mt-5 flex h-40 items-end gap-1 sm:gap-2" role="img" aria-label={`Pessoas novas nos últimos 14 dias: ${grafico.map((d) => d.pessoas).join(", ")}`}>
              {grafico.map((d) => {
                const r = rotuloDia(d.dia);
                return (
                  <div key={d.dia} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[11px] font-bold tabular-nums text-grafite/70">{d.pessoas || ""}</span>
                    <span
                      className={`w-full rounded-t-md ${d.dia === hoje ? "bg-grafite" : "bg-limao"}`}
                      style={{ height: `${Math.max(d.pessoas ? 6 : 2, (d.pessoas / maior) * 100)}%` }}
                    />
                    <span className="text-[11px] leading-tight text-grafite/50">{r.semana}</span>
                  </div>
                );
              })}
            </div>
          </Cartao>

          <div className="grid gap-4 md:grid-cols-2">
            <Cartao>
              <h2 className="titulo-cartao">Como contamos</h2>
              <ul className="mt-2 space-y-2 text-sm text-grafite/70">
                <li><b className="text-grafite">Leituras:</b> cada vez que alguém abre o NaRota pelo seu QR.</li>
                <li><b className="text-grafite">Pessoas novas:</b> celulares que abriram seu QR pela primeira vez.</li>
                <li><b className="text-grafite">Contas criadas:</b> quem entrou com Google ou e-mail em até 30 dias depois de ler seu QR.</li>
                <li><b className="text-grafite">Anúncios e contatos:</b> quem veio pelo seu QR e anunciou um serviço ou chamou um profissional.</li>
              </ul>
              <p className="mt-3 text-xs text-grafite/50">
                Você vê só números. Nome, telefone e e-mail dos passageiros nunca aparecem aqui. Leituras repetidas do mesmo lugar em pouco tempo não contam.
              </p>
            </Cartao>
            <Cartao>
              <h2 className="titulo-cartao">Seu QR</h2>
              <p className="mt-1 break-all text-sm text-grafite/60">{linkMotorista(codigo)}</p>
              <p className="mt-2 text-sm text-grafite/70">Quem lê o QR cai numa tela simples de boas-vindas, feita para o celular.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/motorista?codigo=${codigo}`} className={estiloBotao}>QR e adesivo</Link>
                <Link href="/bem-vindo" className={estiloBotaoClaro}>Ver o que o passageiro vê</Link>
              </div>
            </Cartao>
          </div>
        </div>
      ) : (
        <Cartao className="mx-auto max-w-xl">
          <h2 className="titulo-cartao">Você ainda não tem um QR</h2>
          <p className="mt-1 text-sm text-grafite/70">
            Motoristas de aplicativo podem colar um QR no encosto do banco. A cada passageiro que chega ao NaRota pelo seu carro, o número aparece aqui.
          </p>
          <Link href="/conta" className={`${estiloBotao} mt-4`}>Quero ser motorista parceiro</Link>
        </Cartao>
      )}

      <Cartao className="mt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="titulo-cartao">Indique um colega</h2>
            <p className="mt-1 text-sm text-grafite/70">
              Conhece alguém que trabalha com diária, reparos ou outro serviço? Mande seu link.
            </p>
          </div>
          <p className="shrink-0 text-right">
            <span className="block font-titulo text-3xl font-extrabold">{convidados}</span>
            <span className="text-xs text-grafite/60">{convidados === 1 ? "conta criada" : "contas criadas"}</span>
          </p>
        </div>
        {linkConvite && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-xl bg-nevoa px-3 py-2 text-sm">{linkConvite}</code>
            <div className="w-full sm:w-auto">
              <Compartilhar caminho={linkConvite} titulo="NaRota" texto="Divulgue seu trabalho de graça no NaRota:" rotulo="Enviar meu link" />
            </div>
          </div>
        )}
      </Cartao>
    </Pagina>
  );
}

function Numeros({ t }: { t: Totais }) {
  const itens = [
    ["Leituras do QR", t.leituras],
    ["Pessoas novas", t.pessoas],
    ["Contas criadas", t.contas],
    ["Anúncios", t.anuncios],
    ["Contatos", t.contatos],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {itens.map(([r, v], i) => (
        <Cartao key={r} className={`!p-4 ${i === 2 ? "!bg-grafite text-white" : ""} ${i === 0 ? "col-span-2 sm:col-span-1" : ""}`}>
          <p className="font-titulo text-3xl font-extrabold tabular-nums">{v.toLocaleString("pt-BR")}</p>
          <p className={`text-sm ${i === 2 ? "text-white/70" : "text-grafite/60"}`}>{r}</p>
        </Cartao>
      ))}
    </div>
  );
}

function Funil({ t }: { t: Totais }) {
  const etapas = [
    { r: "Abriram o QR", v: t.pessoas, de: t.pessoas },
    { r: "Criaram conta", v: t.contas, de: t.pessoas },
    { r: "Anunciaram ou chamaram", v: t.anuncios + t.contatos, de: t.pessoas },
  ];
  return (
    <Cartao>
      <h2 className="titulo-cartao">Do QR até a conta</h2>
      <ul className="mt-4 space-y-3">
        {etapas.map((e) => (
          <li key={e.r} className="grid grid-cols-[minmax(0,9rem)_1fr_3.5rem] items-center gap-3 text-sm">
            <span className="text-grafite/70">{e.r}</span>
            <span className="h-3 overflow-hidden rounded-full bg-nevoa">
              <span className="block h-3 rounded-full bg-limao" style={{ width: `${e.de ? Math.max(2, pct(e.v, e.de)) : 0}%` }} />
            </span>
            <span className="text-right tabular-nums">
              <b>{e.v}</b>
              {e.r !== "Abriram o QR" && e.de > 0 && <span className="text-grafite/50"> {pct(e.v, e.de)}%</span>}
            </span>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
