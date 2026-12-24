import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, MessageCircle, QrCode, Store } from "lucide-react";
import { Letreiro } from "@/components/Letreiro";
import { GerarPix } from "@/components/PagarPix";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoClaro } from "@/components/ui";
import { ehExemplo, reaisLoja } from "@/lib/lojas";
import { lojaPorToken, numerosDaLoja } from "@/lib/lojasBanco";
import { pixAtivo } from "@/lib/mercadoPago";

// O endereço é a chave: não vai para buscadores nem para outros sites.
export const metadata: Metadata = { title: "Painel da loja · NaRota", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const num = (n: number) => n.toLocaleString("pt-BR");

/** Folha em miniatura: a pessoa reconhece o cartaz antes de abrir. */
function MiniCartaz({ href, titulo, rotulo }: { href: string; titulo: string; rotulo: string }) {
  return (
    <Link href={href} className="toque group rounded-2xl bg-nevoa p-3 text-center text-sm font-bold transition-colors hover:bg-limao-claro">
      <span className="mx-auto flex aspect-[210/280] w-full max-w-[8.5rem] flex-col rounded-lg bg-white p-2.5 text-left shadow-flutua transition-transform duration-500 ease-mola group-hover:-translate-y-1 group-hover:-rotate-2" aria-hidden="true">
        <Letreiro className="h-3.5 w-auto self-start" />
        <span className="mt-2 font-titulo text-[13px] font-extrabold leading-[1.05] tracking-tight">{titulo}</span>
        <span className="mt-auto flex items-center gap-1.5 rounded-md bg-limao p-1.5"><QrCode className="h-8 w-8 rounded bg-white p-0.5" /><span className="grid flex-1 gap-1">{[1, 0.8, 0.6].map((w) => <span key={w} className="h-1 rounded bg-grafite/70" style={{ width: `${w * 100}%` }} />)}</span></span>
      </span>
      <span className="mt-3 block">{rotulo}</span>
    </Link>
  );
}

export default async function PainelDaLoja({ params }: { params: Promise<{ token: string }> }) {
  const l = await lojaPorToken((await params).token);
  if (!l) notFound();
  const n = await numerosDaLoja(l.id).catch((e) => (console.error("[painel loja]", e), null));
  const dia = new Date(l.ativaAte).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const vencida = new Date(l.ativaAte) <= new Date();
  const noAr = l.status === "ativa" && !vencida;
  const exemplo = ehExemplo(l);
  const dias = Math.max(0, Math.ceil((new Date(l.ativaAte).getTime() - Date.now()) / 864e5));
  // O caminho até o WhatsApp. A barra é proporcional, com um mínimo para o número pequeno não sumir.
  const etapas = n && [
    { Icone: Eye, t: "A loja apareceu", mes: n.vistas30, total: n.vistas },
    { Icone: Store, t: "Abriram a página", mes: n.aberturas30, total: n.aberturas },
    { Icone: MessageCircle, t: "Chamaram no Zap", mes: n.chamadas30, total: n.chamadas },
  ];
  const maior = Math.max(1, ...(etapas ?? []).map((e) => e.mes));
  return (
    <Pagina coluna="media" titulo={l.nome} sub={noAr ? `No ar até ${dia}` : l.status === "ativa" ? `Saiu do ar em ${dia}` : "Fora do ar"}>
      <div className="grid grid-cols-1 gap-4">
        {exemplo && <p className="rounded-2xl bg-limao-claro px-4 py-3 text-center text-sm font-semibold text-verde">Painel de exemplo, com números inventados. <Link href="/lojas#quero" className="underline underline-offset-4">Quero o da minha loja</Link></p>}
        {noAr && (
          <Cartao className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-bold"><span className="h-2.5 w-2.5 rounded-full bg-limao-escuro ring-4 ring-limao-claro" aria-hidden="true" /> No ar</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-nevoa" aria-hidden="true"><div className="h-full rounded-full bg-limao" style={{ width: `${Math.min(100, (dias / 30) * 100)}%` }} /></div>
            </div>
            <p className="shrink-0 text-right leading-none"><b className="block font-titulo text-3xl font-extrabold tabular-nums">{dias}</b><span className="text-xs text-grafite/60">{dias === 1 ? "dia restante" : "dias restantes"}</span></p>
          </Cartao>
        )}
        <Cartao>
          <h2 className="titulo-cartao">Do site até o seu WhatsApp</h2>
          <p className="text-sm text-grafite/60">Últimos 30 dias</p>
          {etapas ? (
            <ul data-cena className="mt-5 grid gap-5">
              {etapas.map(({ Icone, t, mes, total }, i) => (
                <li key={t} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3">
                  <span className="row-span-2 grid h-10 w-10 place-items-center rounded-2xl bg-limao-claro text-verde"><Icone aria-hidden="true" className="h-5 w-5" /></span>
                  <span className="font-semibold">{t}</span>
                  <span className="text-right"><b className="font-titulo text-2xl font-extrabold tabular-nums">{num(mes)}</b></span>
                  <span className="mt-1 h-2.5 rounded-full bg-nevoa" aria-hidden="true"><span className="cena-cresce block h-full rounded-full bg-limao" style={{ width: `${mes ? Math.max(3, (mes / maior) * 100) : 0}%`, "--i": i * 2 } as React.CSSProperties} /></span>
                  <span className="mt-1 text-right text-xs text-grafite/60">{num(total)} no total</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-grafite/70">Os números não carregaram agora. Tente de novo em instantes.</p>
          )}
          {n && (
            <p className="mt-5 flex items-start gap-3 rounded-2xl bg-nevoa p-4 text-sm">
              <QrCode aria-hidden="true" className="h-5 w-5 shrink-0 text-verde" />
              <span>
                <b>{num(n.cartaz30)}</b> {n.cartaz30 === 1 ? "pessoa chegou" : "pessoas chegaram"} pelo QR do seu cartaz ({num(n.cartaz)} no total).
                {!!n.anuncios && <> {n.anuncios === 1 ? "1 profissional anunciou" : `${num(n.anuncios)} profissionais anunciaram`} depois disso.</>}
              </span>
            </p>
          )}
          <p className="mt-3 text-xs text-grafite/60">Contamos só números, sem saber quem viu. Robôs conhecidos ficam de fora.</p>
        </Cartao>

        <Cartao>
          <h2 className="titulo-cartao">Cartaz e página</h2>
          <p className="mt-1 text-sm text-grafite/70">Imprima em folha A4 e coloque no balcão. O QR conta quem chegou pela sua loja.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <MiniCartaz href={`/parceiro/${l.token}/cartaz`} titulo="Precisa de um profissional?" rotulo="Para clientes" />
            <MiniCartaz href={`/parceiro/${l.token}/cartaz?para=profissionais`} titulo="Pegue mais serviço na sua região." rotulo="Para profissionais" />
          </div>
          {noAr && <Link href={`/lojas/${l.slug}`} prefetch={false} className={`${estiloBotaoClaro} mt-3 w-full`}>Ver minha página</Link>}
        </Cartao>

        {l.status === "ativa" && !exemplo && (
          <Cartao>
            <h2 className="titulo-cartao">{vencida ? "Voltar ao ar" : "Ficar mais 30 dias"}</h2>
            <p className="mt-1 text-sm text-grafite/70">
              {reaisLoja(l.precoCentavos)} por Pix. {vencida ? "A loja volta assim que o pagamento é confirmado." : `Os 30 dias começam a contar depois de ${dia}.`} Nada renova sozinho.
            </p>
            {pixAtivo() ? (
              <GerarPix rota="/api/lojas/pagamento" corpo={{ token: l.token }} pagina={`/parceiro/${l.token}/pagamento`} emailInicial={l.email ?? ""} />
            ) : (
              <p className="mt-4 rounded-xl bg-limao-claro p-3 text-sm font-semibold">O pagamento por Pix ainda não está disponível. Fale com a equipe.</p>
            )}
          </Cartao>
        )}
        <p className="text-center text-xs text-grafite/60">Este link é só da sua loja. Não compartilhe. Para mudar textos ou logo, <Link href="/ajuda" className="underline">fale com a equipe</Link>.</p>
      </div>
    </Pagina>
  );
}
