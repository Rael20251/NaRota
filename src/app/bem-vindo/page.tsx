import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, HeartHandshake, MessageCircle, Search, ShieldCheck, Sparkles, UserRound, Wallet } from "lucide-react";
import { Cabecalho, estaLogado } from "@/components/Pagina";
import { visualProfissao } from "@/components/Profissao";
import { cookies } from "next/headers";
import { categorias } from "@/lib/catalogo";
import { statusMotorista } from "@/lib/contas";
import { COOKIE_ORIGEM } from "@/middleware";

export const metadata: Metadata = {
  title: "Bem-vindo ao NaRota",
  description: "Diarista, eletricista e outros profissionais perto de você no DF e no Entorno. Sem taxa, direto no WhatsApp.",
  robots: { index: false },
};

// As profissões que mais procuram no começo do piloto.
const atalhos = ["diarista", "eletricista", "encanador", "reparos", "pintor", "ar-condicionado", "montador", "beleza"];

/**
 * Tela de quem lê o QR no encosto do banco do carro. Feita para o celular:
 * leve (sem animações pesadas), botões grandes e uma escolha por vez.
 */
export default async function BemVindo() {
  const codigo = (await cookies()).get(COOKIE_ORIGEM)?.value;
  const [logado, situacao] = await Promise.all([estaLogado(), codigo ? statusMotorista(codigo).catch(() => null) : null]);
  // O selo só aparece com um código de motorista aprovado: um link errado não finge que está certo.
  const indicado = situacao === "ativo";
  const lista = atalhos.map((s) => categorias.find((c) => c.slug === s)).filter((c) => !!c);
  return (
    <>
      <Cabecalho logado={logado} />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-xl px-4 pb-16 pt-6 outline-none">
        <section className="rounded-[28px] px-2 py-6 text-center" style={{ background: "radial-gradient(70% 80% at 50% 0%, #F1FBD3 0%, #FFFFFF 70%)" }}>
          <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-grafite/60 ring-1 ring-linha">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-limao" /> {indicado ? "Indicado pelo seu motorista" : "Bem-vindo ao NaRota"}
          </p>
          <h1 className="mt-4 titulo-pagina">
            Oi! Que bom que você <span className="text-limao-escuro">{indicado ? "leu o QR." : "chegou."}</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-grafite/65">
            O NaRota liga você a diaristas, eletricistas e outros profissionais do DF e do Entorno. Você fala direto com eles no WhatsApp, sem pagar taxa.
          </p>
        </section>

        <h2 className="mt-8 titulo-cartao">O que você quer fazer?</h2>
        <div data-holofote className="mt-3 grid gap-3">
          <Escolha href="/buscar" icone={<Search className="h-6 w-6" />} titulo="Preciso de um profissional" texto="Veja quem atende perto de você" destaque />
          <Escolha href="/profissionais" icone={<Wallet className="h-6 w-6" />} titulo="Quero divulgar meu trabalho" texto="Anúncio grátis e sem comissão. Os primeiros viram Fundadores" />
          <Escolha href="/procuro-trabalho" icone={<BadgeCheck className="h-6 w-6" />} titulo="Estou procurando trabalho" texto="Vagas de diária e serviço" />
          <Escolha href="/indicar" icone={<HeartHandshake className="h-6 w-6" />} titulo="Quero indicar um profissional" texto="Conhece alguém bom? A gente convida, de graça" />
        </div>

        <h2 className="mt-8 titulo-cartao">Ou toque numa profissão</h2>
        <div data-holofote className="mt-3 grid grid-cols-4 gap-2">
          {lista.map((c) => {
            const { Icone, tom } = visualProfissao[c.slug] ?? visualProfissao.outros;
            return (
              <Link
                key={c.slug}
                href={`/buscar?categoria=${c.slug}`}
                className="cartao-profissao toque relative flex flex-col items-center gap-1.5 rounded-2xl bg-white p-2 py-3 text-center shadow-leve ring-1 ring-linha transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-flutua"
              >
                <span className="icone-profissao grid h-11 w-11 place-items-center rounded-xl" style={{ background: tom }}>
                  <Icone aria-hidden="true" className="h-5 w-5 text-grafite/80" strokeWidth={1.8} />
                </span>
                <span className="text-[11px] font-semibold leading-tight">{c.nome.split(/ e | \(/)[0]}</span>
              </Link>
            );
          })}
        </div>

        {!logado && (
          <section className="mt-8 rounded-3xl bg-limao-claro p-5">
            <div className="flex items-start gap-3">
              <UserRound aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0" />
              <div>
                <h2 className="titulo-cartao">Crie sua conta grátis</h2>
                <p className="mt-1 text-sm text-grafite/70">Salve profissionais, receba avisos de vagas e publique seu anúncio. Entre com Google ou e-mail.</p>
              </div>
            </div>
            <Link href="/entrar?proximo=/conta" className="toque mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-grafite px-5 py-3.5 font-bold text-white">
              Criar conta <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </section>
        )}

        <ul className="mt-8 space-y-3 text-sm text-grafite/70">
          <li className="flex gap-3"><MessageCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-grafite" /> Você combina tudo direto com o profissional, pelo WhatsApp.</li>
          <li className="flex gap-3"><ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-grafite" /> Seu motorista não recebe seus dados. Ele só vê quantas pessoas vieram pelo QR.</li>
        </ul>
        <p className="mt-6 text-center text-xs text-grafite/50">
          <Link href="/privacidade" className="underline">Privacidade</Link> · <Link href="/termos" className="underline">Termos</Link> · <Link href="/" className="underline">Ver o site completo</Link>
        </p>
      </main>
    </>
  );
}

function Escolha({ href, icone, titulo, texto, destaque = false }: { href: string; icone: React.ReactNode; titulo: string; texto: string; destaque?: boolean }) {
  return (
    <Link
      href={href}
      className={`cartao-profissao toque relative flex items-center gap-4 rounded-3xl p-4 shadow-leve transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-flutua ${destaque ? "bg-limao" : "bg-white"}`}
    >
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${destaque ? "bg-grafite text-limao" : "bg-nevoa"}`} aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold leading-tight">{titulo}</span>
        <span className="block text-sm text-grafite/70">{texto}</span>
      </span>
      <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0" />
    </Link>
  );
}
