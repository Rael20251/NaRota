import Link from "next/link";
import { BadgeCheck, HeartHandshake, MessageCircle, Sparkles, Star, Wallet } from "lucide-react";
import { Pagina } from "@/components/Pagina";
import { IconeProfissao } from "@/components/Profissao";
import { Cartao, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { REGIOES_PILOTO, nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { DIAS_DESTAQUE_FUNDADOR, FUNDADORES_POR_CIDADE, vagasFundador } from "@/lib/fundadores";

export const metadata = {
  title: "Para profissionais · NaRota",
  description: "Anuncie seu trabalho de graça no NaRota: clientes do seu bairro chamam você direto no WhatsApp, sem comissão. Os primeiros de cada bairro viram Fundadores.",
};

export const revalidate = 300;

const PROFISSOES_DESTAQUE = ["diarista", "reparos", "eletricista", "encanador", "pintor", "montador"];

const ganhos = [
  { Icone: Wallet, titulo: "Grátis e sem comissão", texto: "Você não paga para anunciar e não paga nada por serviço fechado. O que o cliente pagar é todo seu." },
  { Icone: MessageCircle, titulo: "Cliente direto no seu WhatsApp", texto: "Quem precisa te chama na hora. Sem leilão de orçamento e sem pagar para ver o contato." },
  { Icone: HeartHandshake, titulo: "Indicado por clientes", texto: "Clientes antigos podem te indicar, e o seu perfil mostra quantas pessoas recomendam você." },
  { Icone: BadgeCheck, titulo: "Selo e avaliações", texto: "Telefone confirmado, notas de quem fechou com você e presença confirmada passam confiança." },
];

const passos = [
  ["Monte seu anúncio", "Toque na sua profissão, marque os bairros e os dias. Leva uns 5 minutos pelo celular."],
  ["A gente confere e publica", "Olhamos cada anúncio antes de ir ao ar, para o site ter só gente séria."],
  ["Receba chamadas", "Clientes do seu bairro te acham e chamam no WhatsApp. Você combina tudo direto com eles."],
];

export default async function Profissionais() {
  const vagas = await vagasFundador(PROFISSOES_DESTAQUE, REGIOES_PILOTO).catch(() => []);
  return (
    <Pagina titulo="Mais serviço no seu bairro, sem pagar comissão" sub="O NaRota é o site que liga você aos clientes do seu bairro. Anunciar é grátis.">
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="grid gap-4">
          <Cartao>
            <h2 className="text-lg font-extrabold">O que você ganha</h2>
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
            <h2 className="text-lg font-extrabold">Como funciona</h2>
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

        <section className="order-first rounded-3xl bg-grafite p-5 text-white shadow-leve sm:p-6 lg:order-none">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-limao px-2.5 py-1 text-xs font-extrabold text-grafite">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" /> Fundadores do bairro
          </p>
          <h2 className="mt-3 font-titulo text-2xl font-extrabold">Seja um dos {FUNDADORES_POR_CIDADE} primeiros</h2>
          <p className="mt-2 text-sm text-white/75">
            Os {FUNDADORES_POR_CIDADE} primeiros anúncios aprovados de cada profissão em cada cidade ganham o selo <b className="text-limao">Fundador</b> para
            sempre e {DIAS_DESTAQUE_FUNDADOR} dias de destaque grátis no topo da busca.
          </p>
          {REGIOES_PILOTO.map((regiao) => {
            const daqui = vagas.filter((v) => v.regiao === regiao);
            if (!daqui.length) return null;
            return (
              <div key={regiao} className="mt-5">
                <h3 className="text-sm font-bold text-white/60">{nomeRegiao(regiao)}</h3>
                <ul className="mt-2 grid gap-2">
                  {daqui.map((v) => (
                    <li key={v.categoria}>
                      <Link
                        href={`/ofereco?categoria=${v.categoria}&regiao=${v.regiao}`}
                        className="toque flex items-center gap-3 rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10 transition hover:bg-white/10"
                      >
                        <IconeProfissao slug={v.categoria} tamanho="sm" />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{nomeCategoria(v.categoria)}</span>
                        <span className={`shrink-0 text-xs font-bold ${v.restantes ? "text-limao" : "text-white/50"}`}>
                          {v.restantes ? `faltam ${v.restantes} ${v.restantes === 1 ? "vaga" : "vagas"}` : "esgotado"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <p className="mt-5 flex items-start gap-2 text-xs text-white/60">
            <Star aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Vale para todas as profissões e cidades do DF e do Entorno, não só as listadas. O selo entra sozinho quando o anúncio é aprovado.
          </p>
          <Link href="/ofereco" className={`${estiloBotao} mt-5 w-full`}>Quero ser fundador</Link>
        </section>
      </div>
    </Pagina>
  );
}
