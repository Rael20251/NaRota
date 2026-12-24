import Link from "next/link";
import { unstable_cache } from "next/cache";
import { BadgeCheck, HeartHandshake, MessageCircle, Sparkles, Star, Wallet } from "lucide-react";
import { CenaPerfil } from "@/components/Cenas";
import { Pagina } from "@/components/Pagina";
import { IconeProfissao } from "@/components/Profissao";
import { Cartao, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { REGIOES_PILOTO, nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { FUNDADORES_POR_CIDADE, MESES_PRO_FUNDADOR, vagasFundador } from "@/lib/fundadores";

export const metadata = {
  title: "Para profissionais · NaRota",
  description: "Anuncie seu trabalho de graça no NaRota: clientes da sua região chamam você direto no WhatsApp, sem comissão. Os primeiros de cada região viram Fundadores.",
};

// Guardado por 5 minutos: a página lê o cookie do login, então o "revalidate" da página não valia e ela consultava o banco a cada visita.
const vagasGuardadas = unstable_cache(() => vagasFundador(PROFISSOES_DESTAQUE, REGIOES_PILOTO), ["vagas-fundador"], { revalidate: 300 });

/** Nome curto para caber no quadradinho do celular ("Montador de móveis" vira "Montador"). */
const nomeCurto = (slug: string) => {
  const n = nomeCategoria(slug).replace(/\s*\(.*\)$/, "");
  return n.length > 12 ? n.split(" ")[0] : n;
};

const PROFISSOES_DESTAQUE = ["diarista", "reparos", "eletricista", "encanador", "pintor", "montador"];

const ganhos = [
  { Icone: Wallet, titulo: "Grátis e sem comissão", texto: "Você não paga para anunciar e não paga nada por serviço fechado. O que o cliente pagar é todo seu." },
  { Icone: MessageCircle, titulo: "Cliente direto no seu WhatsApp", texto: "Quem precisa te chama na hora. Sem leilão de orçamento e sem pagar para ver o contato." },
  { Icone: HeartHandshake, titulo: "Indicado por clientes", texto: "Clientes antigos podem te indicar, e o seu perfil mostra quantas pessoas recomendam você." },
  { Icone: BadgeCheck, titulo: "Selo e avaliações", texto: "Telefone confirmado, notas de quem fechou com você e presença confirmada passam confiança." },
];

const passos = [
  ["Monte seu anúncio", "Toque na sua profissão, marque as regiões e os dias. Leva uns 5 minutos pelo celular."],
  ["A gente confere e publica", "Olhamos cada anúncio antes de ir ao ar, para o site ter só gente séria."],
  ["Receba chamadas", "Clientes da sua região te acham e chamam no WhatsApp. Você combina tudo direto com eles."],
];

export default async function Profissionais() {
  const vagas = await vagasGuardadas().catch(() => []);
  return (
    <Pagina titulo="Mais serviço na sua região, sem pagar comissão" sub="O NaRota é o site que liga você aos clientes da sua região. Anunciar é grátis.">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* No computador a coluna da direita é bem mais alta: esta acompanha a rolagem em vez de esticar os cartões. */}
        <div className="grid gap-4 lg:sticky lg:top-24 lg:self-start">
          <Cartao>
            <h2 className="titulo-cartao">O que você ganha</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {ganhos.map(({ Icone, titulo, texto }) => (
                <li key={titulo} className="flex gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-limao-claro text-verde">
                    <Icone aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-bold">{titulo}</p>
                    <p className="text-sm text-grafite/70">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Cartao>
          <Cartao>
            <h2 className="titulo-cartao">Como funciona</h2>
            <ol className="mt-4 space-y-4">
              {passos.map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-limao text-sm font-extrabold">{i + 1}</span>
                  <div>
                    <p className="font-bold">{t}</p>
                    <p className="text-sm text-grafite/70">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/ofereco" className={estiloBotao}>Anunciar grátis</Link>
              <Link href="/dicas" className={estiloBotaoClaro}>Dicas para fechar mais</Link>
            </div>
          </Cartao>
        </div>

        <Cartao className="order-first relative overflow-hidden lg:order-none">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-limao/40 blur-3xl" />
          <p className="relative inline-flex items-center gap-1.5 rounded-full bg-limao-claro px-2.5 py-1 text-xs font-bold text-verde">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" /> Fundadores da região
          </p>
          <div data-cena aria-hidden="true" className="relative mb-5 mt-4"><div className="absolute inset-x-1 bottom-7 top-3 rotate-[3deg] rounded-3xl bg-limao" /><div className="relative -rotate-1"><CenaPerfil fundador /></div><p className="relative mt-5 text-center text-xs font-semibold text-grafite/60">Exemplo de anúncio com o selo</p></div>
          <h2 className="relative mt-3 titulo-cartao">Seja um dos {FUNDADORES_POR_CIDADE} primeiros</h2>
          <p className="relative mt-1.5 text-sm text-grafite/70">
            Os {FUNDADORES_POR_CIDADE} primeiros aprovados de cada profissão em cada cidade ganham o selo <b className="text-verde">Fundador</b> e{" "}
            {MESES_PRO_FUNDADOR} meses de plano Pro de graça: até 10 anúncios e 10 vagas abertas ao mesmo tempo.
          </p>
          {REGIOES_PILOTO.map((regiao) => {
            const daqui = vagas.filter((v) => v.regiao === regiao);
            if (!daqui.length) return null;
            return (
              <div key={regiao} className="relative mt-5">
                <h3 className="sobretitulo">{nomeRegiao(regiao)}</h3>
                <ul className="mt-2 grid grid-cols-2 gap-2">
                  {daqui.map((v) => (
                    <li key={v.categoria}>
                      <Link
                        href={`/ofereco?categoria=${v.categoria}&regiao=${v.regiao}`}
                        className="toque flex h-full items-center gap-2.5 rounded-2xl bg-nevoa p-2.5 transition-colors hover:bg-limao-claro"
                      >
                        <IconeProfissao slug={v.categoria} tamanho="sm" />
                        <span className="min-w-0 leading-tight">
                          <span className="block truncate text-[13px] font-semibold">{nomeCurto(v.categoria)}</span>
                          <span className={`block text-xs ${v.restantes ? "font-bold text-verde" : "text-grafite/60"}`}>
                            {v.restantes ? `${v.restantes} ${v.restantes === 1 ? "vaga" : "vagas"}` : "esgotado"}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <p className="relative mt-4 flex items-start gap-2 text-xs text-grafite/60">
            <Star aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Vale para todas as profissões e cidades do DF e do Entorno. O selo entra sozinho na aprovação.
          </p>
          <Link href="/ofereco" className={`${estiloBotao} relative mt-4 w-full`}>Quero ser fundador</Link>
        </Cartao>
      </div>
    </Pagina>
  );
}
