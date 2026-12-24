import Link from "next/link";
import { ArrowRight, BadgeCheck, Check } from "lucide-react";
import { CartaoLoja } from "@/components/ApoioLojas";
import { Palco } from "@/components/Cenas";
import { Fachada } from "@/components/Fachada";
import { InteresseLoja } from "@/components/InteresseLoja";
import { Letreiro } from "@/components/Letreiro";
import { Pagina } from "@/components/Pagina";
import { Perguntas } from "@/components/Perguntas";
import { Avatar, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { Palavras } from "@/components/movimento/Palavras";
import { lojaExemplo, OFERTA_LOJA, reaisLoja } from "@/lib/lojas";

export const metadata = {
  title: "Para lojas · NaRota",
  description: "Sua loja na frente de quem está contratando pedreiro, pintor, eletricista e outros profissionais na sua região. O primeiro mês é grátis.",
};

const o = OFERTA_LOJA;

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
] as const;

/** Pedaço da busca: a pessoa vê os pintores e, logo depois, a loja. */
function CenaNaBusca() {
  return (
    <>
      {["Ana Paula", "João Lima"].map((n, i) => (
        <div key={n} className="mb-2 flex items-center gap-3 rounded-2xl bg-white p-2.5 opacity-70 shadow-leve">
          <span className="[&>span]:h-10 [&>span]:w-10 [&>span]:rounded-xl [&>span]:text-sm"><Avatar nome={n} /></span>
          <span className="text-sm font-bold">{n}<span className="block text-xs font-normal text-grafite/60">Pintura de parede</span></span>
          <span className="ml-auto text-xs font-bold"><span className="text-amber-500">★</span> {i ? "4,8" : "5,0"}</span>
        </div>
      ))}
      <p className="mb-1.5 mt-3 text-xs font-semibold text-grafite/60">Apoio · publicidade</p>
      <div className="cena-surge rounded-3xl ring-2 ring-limao" style={{ "--i": 3 } as React.CSSProperties}><CartaoLoja loja={lojaExemplo} parado /></div>
    </>
  );
}

/** O cartaz do balcão, em miniatura. */
function CenaCartaz() {
  return (
    <div className="cena-surge relative mx-auto flex h-[15.5rem] w-[11rem] -rotate-3 flex-col rounded-xl bg-white p-3.5 shadow-flutua ring-1 ring-linha">
      <Letreiro className="h-5 w-auto self-start" />
      <p className="mt-3 font-titulo text-xl font-extrabold leading-[1.02] tracking-tight">Precisa de pintor ou pedreiro?</p>
      <div className="mt-auto flex items-center gap-2.5 rounded-xl bg-limao p-2">
        <svg viewBox="0 0 21 21" className="h-16 w-16 shrink-0 rounded-md bg-white p-1" shapeRendering="crispEdges">
          <path d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0zM9 1h2v2H9zM8 5h3v2H8zM12 8h2v3h-2zM8 9h2v2H8zM1 9h3v2H1zM5 11h2v2H5zM16 9h2v2h-2zM19 11h2v3h-2zM9 13h3v2H9zM14 14h2v2h-2zM17 16h2v2h-2zM9 17h2v4H9zM13 18h3v3h-3zM19 19h2v2h-2z" fill="#0E0F12" />
          <path d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" fill="#fff" /><path d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2z" fill="#0E0F12" />
        </svg>
        <p className="text-[11px] font-bold leading-tight">Aponte a câmera e chame no WhatsApp</p>
      </div>
      <p className="mt-2 text-[9px] font-semibold text-grafite/60">Loja parceira · Sua loja aqui</p>
    </div>
  );
}

/** O painel, em miniatura: barras que mostram o caminho até o WhatsApp. */
function CenaNumeros() {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-flutua ring-1 ring-linha">
      <p className="text-xs font-semibold text-grafite/60">Últimos 30 dias</p>
      {[["Apareceu", 412, 100], ["Abriram a página", 58, 14], ["Chamaram no WhatsApp", 17, 5]].map(([t, n, w], i) => (
        <div key={t} className="mt-3">
          <p className="flex justify-between text-sm font-semibold"><span>{t}</span><span className="tabular-nums">{n}</span></p>
          <div className="mt-1.5 h-2.5 rounded-full bg-nevoa"><div className="cena-cresce h-full rounded-full bg-limao" style={{ width: `${w}%`, "--i": i * 2 } as React.CSSProperties} /></div>
        </div>
      ))}
    </div>
  );
}

const ganhos = [
  { Cena: CenaNaBusca, t: "Aparece na hora certa", d: "Quem busca um pintor na sua região vê sua loja logo depois da lista." },
  { Cena: CenaCartaz, t: "Página e cartaz prontos", d: "Página com endereço, WhatsApp e oferta, e um cartaz com QR para o balcão." },
  { Cena: CenaNumeros, t: "Você vê o resultado", d: "Quantas vezes a loja apareceu, foi aberta e foi chamada. Tudo por um link." },
];

export default function ParaLojas() {
  return (
    <Pagina titulo="Sua loja na frente de quem está em obra" sub="Quem procura pintor vai precisar de tinta. Apareça para essas pessoas na sua região.">
      <Fachada />
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a href="#quero" className={`${estiloBotao} w-full sm:w-auto`}>Quero o mês grátis</a>
        <Link href="/lojas/exemplo" className={`${estiloBotaoClaro} w-full sm:w-auto`}>Ver uma página pronta <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
      </div>

      <section aria-labelledby="t-ganha" className="mt-20">
        <h2 id="t-ganha" data-revela-texto className="mx-auto max-w-3xl text-center titulo-secao"><Palavras>O que sua loja ganha</Palavras></h2>
        <ul data-revela-grupo className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-5">
          {ganhos.map(({ Cena, t, d }) => (
            <li key={t}>
              <Palco className="min-h-[20rem] lg:h-[23rem]"><Cena /></Palco>
              <h3 className="mt-4 font-titulo text-xl font-extrabold tracking-tight">{t}</h3>
              <p className="mt-1 text-grafite/65">{d}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center"><Link href="/parceiro/exemplo" className="text-sm font-semibold underline underline-offset-4">Abrir um painel de exemplo</Link></p>
      </section>

      <section
        aria-labelledby="t-preco"
        className="relative mt-20 overflow-hidden rounded-[36px] p-6 ring-1 ring-linha sm:p-12"
        style={{ background: "radial-gradient(80% 120% at 100% 0%, #E6FB9E 0%, #F6F8F1 55%, #FFFFFF 100%)" }}
      >
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-12">
          <div>
            <p className="text-sm font-semibold text-grafite/70">Loja parceira</p>
            <h2 id="t-preco" className="mt-1 titulo-secao">1º mês grátis</h2>
            <p className="mt-4 text-lg">
              Depois, <b>{reaisLoja(o.precoLancamentoCentavos)} por mês</b> para as {o.lojasNoLancamento} primeiras lojas, com o preço mantido por {o.mesesPrecoGarantido} meses.
            </p>
            <p className="mt-2 text-sm text-grafite/70">Para as próximas, {reaisLoja(o.precoCentavos)} por mês. Sem contrato e sem renovação automática.</p>
            <a href="#quero" className={`${estiloBotao} mt-6 w-full !bg-grafite !text-limao sm:w-auto`}>Quero começar grátis</a>
          </div>
          <ul className="grid gap-2.5">
            {incluso.map((i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 font-semibold shadow-leve">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-limao"><Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} /></span>{i}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-20 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-10">
        <section aria-labelledby="t-duvidas" className="min-w-0">
          <h2 id="t-duvidas" className="titulo-destaque">Dúvidas comuns</h2>
          <div className="mt-3"><Perguntas itens={regras} abrirPrimeira /></div>
          <p className="mt-4 flex items-start gap-2 text-sm text-grafite/70"><BadgeCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-verde" /> A equipe confere cada loja antes de publicar.</p>
        </section>
        <section id="quero" className="order-first min-w-0 lg:order-none">
          <h2 className="titulo-destaque">Quero ser loja parceira</h2>
          <p className="mb-4 mt-1 text-sm text-grafite/70">Leva 1 minuto. A equipe chama você no WhatsApp para montar a página.</p>
          <InteresseLoja />
          <p className="mt-4 text-center text-sm text-grafite/70">
            É profissional e não loja? <Link href="/profissionais" className="font-semibold underline underline-offset-4">Anuncie de graça</Link>
          </p>
        </section>
      </div>
    </Pagina>
  );
}
