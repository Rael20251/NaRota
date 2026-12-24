import Link from "next/link";
import { Check, MapPin, QrCode, TrendingUp } from "lucide-react";
import { CartaoLoja } from "@/components/ApoioLojas";
import { InteresseLoja } from "@/components/InteresseLoja";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotao } from "@/components/ui";
import { lojaExemplo, OFERTA_LOJA, reaisLoja } from "@/lib/lojas";

export const metadata = {
  title: "Para lojas · NaRota",
  description: "Sua loja na frente de quem está contratando pedreiro, pintor, eletricista e outros profissionais na sua região. O primeiro mês é grátis.",
};

const o = OFERTA_LOJA;

const ganhos = [
  { Icone: MapPin, titulo: "Aparece na hora certa", texto: "Sua loja aparece para quem busca, na sua região, um profissional que usa o que você vende." },
  { Icone: QrCode, titulo: "Página e cartaz prontos", texto: "Uma página com endereço, WhatsApp e oferta, e um cartaz com QR para o balcão." },
  { Icone: TrendingUp, titulo: "Você vê o resultado", texto: "Um painel mostra quantas vezes a loja apareceu, foi aberta e foi chamada no WhatsApp." },
];

const incluso = [
  `Até ${o.maxRegioes} regiões do DF ou do Entorno`,
  "Só 1 loja do seu ramo em cada região",
  "Espaço para uma oferta aos profissionais",
  "Logo, endereço e botão do WhatsApp",
  "Cartaz A4 com o QR da sua loja",
  "Painel com os números, aberto por link",
];

const regras = [
  ["Preciso assinar contrato?", "Não. Você paga mês a mês por Pix, nada renova sozinho e você sai quando quiser."],
  ["Quantos clientes vou receber?", "Não prometemos número. O NaRota é novo e está crescendo. É por isso que o primeiro mês é grátis: você olha os números no painel e decide se continua."],
  ["Outra loja pode aparecer junto?", "Do mesmo ramo e na mesma região, não. Uma loja de outro ramo pode aparecer na mesma página."],
  ["Os clientes sabem que é anúncio?", "Sim. Toda loja aparece marcada como “Apoio · publicidade”, depois da lista de profissionais. Isso não muda a ordem da busca nem as avaliações."],
  ["Quais lojas entram?", "Lojas de verdade, com endereço ou entrega no DF e no Entorno, de ramos ligados aos serviços do site. A equipe confere antes de publicar."],
];

export default function ParaLojas() {
  return (
    <Pagina titulo="Sua loja na frente de quem está em obra" sub="Quem procura pintor vai precisar de tinta. Apareça para essas pessoas na sua região.">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <Cartao>
            <h2 className="titulo-cartao">O que sua loja ganha</h2>
            <ul className="mt-4 grid gap-4">
              {ganhos.map(({ Icone, titulo, texto }) => (
                <li key={titulo} className="flex gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-limao-claro text-verde"><Icone aria-hidden="true" className="h-5 w-5" /></span>
                  <div>
                    <p className="font-bold">{titulo}</p>
                    <p className="text-sm text-grafite/70">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-[28px] bg-nevoa p-4">
              <p className="mb-2 text-xs font-semibold text-grafite/60">Exemplo de como aparece · publicidade</p>
              <CartaoLoja loja={lojaExemplo} parado />
            </div>
          </Cartao>

          <Cartao>
            <h2 className="titulo-cartao">Dúvidas comuns</h2>
            <dl className="mt-4 space-y-4">
              {regras.map(([p, r]) => (
                <div key={p}>
                  <dt className="font-bold">{p}</dt>
                  <dd className="mt-0.5 text-sm text-grafite/70">{r}</dd>
                </div>
              ))}
            </dl>
          </Cartao>
        </div>

        <div className="order-first grid gap-4 lg:order-none">
          <Cartao className="ring-2 ring-limao">
            <p className="text-sm font-semibold text-grafite/60">Loja parceira</p>
            <p className="mt-1 font-titulo text-4xl font-extrabold tracking-tight">1º mês grátis</p>
            <p className="mt-2 text-sm">
              Depois, <b>{reaisLoja(o.precoLancamentoCentavos)} por mês</b> para as {o.lojasNoLancamento} primeiras lojas, com o preço mantido por{" "}
              {o.mesesPrecoGarantido} meses. Para as próximas, {reaisLoja(o.precoCentavos)} por mês.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {incluso.map((i) => (
                <li key={i} className="flex gap-2"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-verde" />{i}</li>
              ))}
            </ul>
            <a href="#quero" className={`${estiloBotao} mt-5 w-full`}>Quero o mês grátis</a>
          </Cartao>
        </div>
      </div>

      <section id="quero" className="mx-auto mt-8 max-w-xl scroll-mt-24">
        <h2 className="titulo-destaque text-center">Quero ser loja parceira</h2>
        <p className="mb-4 mt-1 text-center text-sm text-grafite/70">Leva 1 minuto. A equipe chama você no WhatsApp para montar a página.</p>
        <InteresseLoja />
        <p className="mt-4 text-center text-sm text-grafite/70">
          É profissional e não loja? <Link href="/profissionais" className="font-semibold underline underline-offset-4">Anuncie de graça</Link>
        </p>
      </section>
    </Pagina>
  );
}
