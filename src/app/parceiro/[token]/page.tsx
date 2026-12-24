import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GerarPix } from "@/components/PagarPix";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotaoClaro } from "@/components/ui";
import { reaisLoja } from "@/lib/lojas";
import { lojaPorToken, numerosDaLoja } from "@/lib/lojasBanco";
import { pixAtivo } from "@/lib/mercadoPago";

// O endereço é a chave: não vai para buscadores nem para outros sites.
export const metadata: Metadata = { title: "Painel da loja · NaRota", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const num = (n: number) => n.toLocaleString("pt-BR");

export default async function PainelDaLoja({ params }: { params: Promise<{ token: string }> }) {
  const l = await lojaPorToken((await params).token);
  if (!l) notFound();
  const n = await numerosDaLoja(l.id).catch((e) => (console.error("[painel loja]", e), null));
  const dia = new Date(l.ativaAte).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const vencida = new Date(l.ativaAte) <= new Date();
  const noAr = l.status === "ativa" && !vencida;
  const linhas = n && [
    { t: "Vezes que a loja apareceu", mes: n.vistas30, total: n.vistas },
    { t: "Vezes que abriram a página", mes: n.aberturas30, total: n.aberturas },
    { t: "Toques no WhatsApp", mes: n.chamadas30, total: n.chamadas },
    { t: "Pessoas que chegaram pelo cartaz", mes: n.cartaz30, total: n.cartaz },
  ];
  return (
    <Pagina coluna="media" titulo={l.nome} sub={noAr ? `No ar até ${dia}` : l.status === "ativa" ? `Saiu do ar em ${dia}` : "Fora do ar"}>
      <div className="grid grid-cols-1 gap-4">
        <Cartao>
          <h2 className="titulo-cartao">Resultado</h2>
          {linhas ? (
            <table className="mt-3 w-full text-sm">
              <thead className="text-xs text-grafite/60">
                <tr><th className="py-2 text-left font-semibold">Número</th><th className="py-2 pl-3 whitespace-nowrap text-right font-semibold">30 dias</th><th className="py-2 pl-3 text-right font-semibold">Total</th></tr>
              </thead>
              <tbody>
                {linhas.map((x) => (
                  <tr key={x.t} className="border-t border-linha">
                    <td className="py-2.5">{x.t}</td>
                    <td className="py-2.5 pl-3 text-right text-base font-bold tabular-nums">{num(x.mes)}</td>
                    <td className="py-2.5 pl-3 text-right tabular-nums text-grafite/60">{num(x.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-sm text-grafite/70">Os números não carregaram agora. Tente de novo em instantes.</p>
          )}
          {!!n?.anuncios && <p className="mt-3 text-sm">{n.anuncios === 1 ? "1 profissional anunciou" : `${num(n.anuncios)} profissionais anunciaram`} depois de chegar pelo seu cartaz.</p>}
          <p className="mt-3 text-xs text-grafite/60">Contamos só números, sem saber quem viu. Robôs conhecidos ficam de fora.</p>
        </Cartao>

        <Cartao>
          <h2 className="titulo-cartao">Cartaz e página</h2>
          <p className="mt-1 text-sm text-grafite/70">Imprima em folha A4 e coloque no balcão. O QR conta quem chegou pela sua loja.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/parceiro/${l.token}/cartaz`} className={estiloBotaoClaro}>Cartaz para clientes</Link>
            <Link href={`/parceiro/${l.token}/cartaz?para=profissionais`} className={estiloBotaoClaro}>Cartaz para profissionais</Link>
            {noAr && <Link href={`/lojas/${l.slug}`} prefetch={false} className={estiloBotaoClaro}>Ver minha página</Link>}
          </div>
        </Cartao>

        {l.status === "ativa" && (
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
