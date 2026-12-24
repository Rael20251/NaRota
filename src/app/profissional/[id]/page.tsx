import { Palavras } from "@/components/movimento/Palavras";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { AvisoSeguranca } from "@/components/AvisoSeguranca";
import { habilitacaoPublica } from "@/lib/habilitacoes";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Compartilhar } from "@/components/Compartilhar";
import { Favoritar } from "@/components/Favoritar";
import { Pagina } from "@/components/Pagina";
import { DadosEstruturados, dadosDoPerfil } from "@/components/DadosEstruturados";
import { Avatar, Cartao, Estrelas, Etiqueta, Selo } from "@/components/ui";
import { visual } from "@/components/Profissao";
import { BadgeCheck, ChevronLeft, MapPin } from "lucide-react";
import {
  dataCurta,
  dias,
  textoTurnos,
  emDestaque,
  faixaPreco,
  mediaNotas,
  niveisVerificacao,
  nomeCategoria,
  nomeRegiao,
} from "@/lib/dados";
import { pixAtivo } from "@/lib/pagamentos";
import { whatsappAtivo } from "@/lib/whatsapp";
import { obterPerfil, registrarVisitaPerfil } from "@/lib/repo";
import { identificacaoDoPerfil } from "@/lib/identificacao";
import { formatarCnpj } from "@/lib/documento";
import { indicacoesDoPerfil } from "@/lib/indicarProfissional";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await obterPerfil((await params).id);
  if (!p) return { title: "Perfil · NaRota" };
  const titulo = `${p.nome} · ${nomeCategoria(p.categoria)} · NaRota`;
  const lugares = p.regioes.slice(0, 3).map(nomeRegiao).join(", ");
  const description = `${nomeCategoria(p.categoria)} em ${lugares || "Brasília"}. ${p.descricao}`.replace(/\s+/g, " ").slice(0, 158);
  return { title: titulo, description, openGraph: { title: titulo, description, type: "profile", url: "./", siteName: "NaRota", locale: "pt_BR" } };
}

export default async function PerfilPage({ params }: Props) {
  const p = await obterPerfil((await params).id);
  if (!p) notFound();
  const media = mediaNotas(p);
  // Se a consulta falhar (ex.: migração ainda não aplicada), o perfil abre sem as indicações.
  const [indicacoes, ident, hab] = await Promise.all([
    indicacoesDoPerfil(p.id).catch(() => ({ total: 0, recados: [] })),
    identificacaoDoPerfil(p.id).catch(() => null),
    habilitacaoPublica(p.id).catch(() => ({ registro: null, antecedentes: false })),
  ]);
  // Conta a visita para o "Meu desempenho" do profissional, depois de responder.
  after(() => registrarVisitaPerfil(p.id));
  const primeiro = p.nome.split(" ")[0];

  const { tom, Icone: IconeCapa } = visual(p.categoria);
  const fatos = [
    media ? { v: `★ ${media.toFixed(1).replace(".", ",")}`, r: `${p.avaliacoes.length} ${p.avaliacoes.length === 1 ? "avaliação" : "avaliações"}` } : { v: "Novo", r: "no NaRota" },
    indicacoes.total > 0 ? { v: String(indicacoes.total), r: indicacoes.total === 1 ? "cliente indicou" : "clientes indicaram" } : null,
    p.comparecimento ? { v: `${p.comparecimento.foi} de ${p.comparecimento.total}`, r: "compareceu" } : null,
    p.contratadoPorVizinhos > 0 ? { v: String(p.contratadoPorVizinhos), r: p.contratadoPorVizinhos === 1 ? "vizinho contratou" : "vizinhos contrataram" } : null,
    (p.respondeRapido ?? 0) > 0 ? { v: "Rápido", r: `para responder, segundo ${p.respondeRapido}` } : null,
  ].filter((x): x is { v: string; r: string } => !!x).slice(0, 3);
  const botao = (compacto: boolean) => (
    <BotaoWhatsApp
      compacto={compacto}
      rotulo={compacto ? "Chamar" : undefined}
      lembrete={whatsappAtivo()}
      perfilId={p.id}
      titulo={`${p.nome} · ${nomeCategoria(p.categoria)}`}
      mensagem={`Olá, ${primeiro}! Vi seu perfil no NaRota e queria um orçamento.`}
    />
  );

  return (
    <Pagina>
      <DadosEstruturados dados={dadosDoPerfil(p, media)} />
      <Link href="/buscar" className="-my-2 inline-flex items-center gap-1 py-2 text-sm font-semibold text-grafite/60 hover:text-grafite">
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Voltar para a busca
      </Link>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <section className="overflow-hidden rounded-[28px] bg-white shadow-leve">
            <div className="relative h-28 overflow-hidden sm:h-44" style={{ background: `linear-gradient(135deg, ${tom}, #F6F8F1 65%, #E3F0F7)` }}>
              <div data-paralaxe="-0.3" aria-hidden="true" className="absolute -right-4 top-2 text-grafite/[.12]"><IconeCapa className="h-36 w-36 -rotate-12 sm:h-48 sm:w-48" strokeWidth={1.2} /></div>
            </div>
            <div className="relative z-10 -mt-12 px-5 pb-5 sm:px-6">
              <div className="flex items-end justify-between gap-3">
                <span className="rounded-[32px] border-4 border-white bg-white">
                  <Avatar nome={p.nome} grande />
                </span>
                <Favoritar perfilId={p.id} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <h1 data-revela-texto data-agora className="text-2xl font-extrabold tracking-tight sm:text-4xl"><Palavras>{p.nome}</Palavras></h1>
                {emDestaque(p) && <Etiqueta>Destaque</Etiqueta>}
                {p.fundador && (
                  <span title="Um dos primeiros profissionais da sua profissão na região, desde o lançamento do NaRota">
                    <Etiqueta escura>Fundador</Etiqueta>
                  </span>
                )}
              </div>
              <p className="text-grafite/70">{p.titulo}</p>
              <p className="mt-1 flex items-center gap-1 text-sm text-grafite/60">
                <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
                {p.regioes.map(nomeRegiao).join(" · ")}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Selo nivel={p.verificacao} />
                {hab.registro && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-limao-claro px-3 py-1 text-xs font-bold text-verde" title="Registro no conselho conferido pela equipe do NaRota">
                    <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    Registro conferido · {hab.registro}
                  </span>
                )}
                {hab.antecedentes && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-limao-claro px-3 py-1 text-xs font-bold text-verde" title="Certidões de antecedentes conferidas pela equipe do NaRota">
                    <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    Antecedentes conferidos
                  </span>
                )}
                {ident?.tipo === "mei" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-limao-claro px-3 py-1 text-xs font-bold text-verde" title="CNPJ é dado público da Receita Federal">
                    <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    {ident.mei ? "MEI" : "CNPJ"}{ident.ativo ? " ativo" : ""} · {formatarCnpj(ident.cnpj)}
                  </span>
                )}
                {ident?.tipo === "cpf" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-nevoa px-3 py-1 text-xs font-bold text-grafite/70 ring-1 ring-linha" title="O número fica só com a equipe do NaRota">
                    <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    CPF informado à equipe
                  </span>
                )}
              </div>

              <dl className="mt-5 grid grid-cols-3 divide-x divide-linha rounded-2xl ring-1 ring-linha">
                {fatos.map((f) => (
                  <div key={f.r} className="px-2 py-3 text-center">
                    <dt className="sr-only">{f.r}</dt>
                    <dd className="font-titulo text-base font-bold sm:text-lg">{f.v}</dd>
                    <dd className="text-xs leading-tight text-grafite/60">{f.r}</dd>
                  </div>
                ))}
              </dl>

              {indicacoes.recados.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {indicacoes.recados.map((r, i) => (
                    <li key={i} className="rounded-2xl bg-limao-claro p-3 text-sm">
                      <span className="font-semibold">“{r.motivo}”</span>
                      <span className="block text-xs text-grafite/60">{r.quem}, que indicou {primeiro}</span>
                    </li>
                  ))}
                </ul>
              )}

              {p.pausado && (
                <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm font-semibold">
                  {primeiro} pausou o anúncio e não está pegando serviços agora. Você pode salvar o perfil e chamar depois.
                </p>
              )}

              {!!p.fotos?.length && (
                <ul className="mt-5 grid grid-cols-3 gap-2">
                  {p.fotos.map((f) => (
                    <li key={f}>
                      <a href={f} target="_blank" rel="noopener noreferrer" className="toque block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={f} alt={`Trabalho de ${primeiro}`} loading="lazy" decoding="async" width={400} height={400} className="aspect-square w-full rounded-2xl object-cover" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-5 whitespace-pre-line leading-relaxed">{p.descricao}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.servicos.map((s) => (
                  <span key={s} className="rounded-full bg-nevoa px-3 py-1.5 text-sm font-semibold">{s}</span>
                ))}
              </div>
              <p className="mt-5 text-sm font-semibold text-grafite/60">Dias disponíveis</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {dias.map((d) => (
                  <span
                    key={d.slug}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${p.dias.includes(d.slug) ? "bg-limao-claro text-verde" : "text-grafite/60 line-through"}`}
                  >
                    {d.curto}
                  </span>
                ))}
              </div>
              {!!p.turnos?.length && (
                <p className="mt-2 text-sm font-semibold text-verde">{textoTurnos(p.turnos)}</p>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-[28px] bg-white p-5 shadow-leve sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="titulo-cartao">Avaliações</h2>
              {media && (
                <span className="flex items-center gap-2">
                  <Estrelas nota={media} />
                  <b>{media.toFixed(1).replace(".", ",")}</b>
                  <span className="text-sm text-grafite/60">{p.avaliacoes.length} avaliações</span>
                </span>
              )}
            </div>
            {p.avaliacoes.length ? (
              <ul className="mt-4 divide-y divide-linha">
                {p.avaliacoes.map((a, i) => (
                  <li key={i} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{a.autor}</span>
                      <span className="text-sm text-grafite/60">{dataCurta(a.data)}</span>
                    </div>
                    <Estrelas nota={a.nota} tamanho="text-sm" />
                    <p className="mt-1">{a.comentario}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {a.criterios.map((c) => (
                        <span key={c} className="rounded-full bg-limao-claro px-2 py-0.5 text-xs font-semibold text-verde">{c}</span>
                      ))}
                    </div>
                    {a.resposta && (
                      <p className="mt-2 rounded-2xl bg-nevoa p-3 text-sm">
                        <b>Resposta de {primeiro}:</b> {a.resposta}
                      </p>
                    )}
                    {a.id && (
                      <Link href={`/denunciar?avaliacao=${a.id}`} className="mt-2 inline-block text-xs text-grafite/60 underline underline-offset-4">
                        Contestar
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-grafite/60">Ainda sem avaliações. Só avalia quem confirmou a contratação, e a avaliação aparece depois que os dois avaliam ou em até 14 dias.</p>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <Cartao className="hidden lg:block">
            <p className="text-sm text-grafite/60">Faixa de preço</p>
            <p className="font-titulo text-xl font-extrabold">{faixaPreco(p)}</p>
            <div className="mt-5">{botao(false)}</div>
            <p className="mt-3 text-xs text-grafite/60">
              O combinado e o pagamento são feitos direto com o profissional. O NaRota não cobra por contato.
            </p>
          </Cartao>
          <Compartilhar
            titulo={`${p.nome} · NaRota`}
            texto={`Olha esse(a) ${nomeCategoria(p.categoria).toLowerCase()} no NaRota: ${p.nome}.`}
            caminho={`/profissional/${p.id}`}
          />
          <AvisoSeguranca para="cliente" categoria={p.categoria} />
          <div className="px-1 text-sm text-grafite/60">
            <p><b className="text-grafite">O que o selo significa:</b> {niveisVerificacao[p.verificacao].texto}</p>
            {ident?.tipo === "mei" && (
              <p className="mt-3">
                <b className="text-grafite">MEI:</b> {primeiro} trabalha com CNPJ próprio.
                {ident.ativo && ident.conferidoEm ? ` Conferimos na Receita Federal em ${new Date(ident.conferidoEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} que ele estava ativo.` : " Você pode consultar o CNPJ no site da Receita Federal."}
              </p>
            )}
            <p className="mt-3">
              <Link href={`/denunciar?perfil=${p.id}`} className="underline underline-offset-4">Denunciar este perfil</Link>
            </p>
            {pixAtivo() && (
              <p className="mt-2">
                <Link href={`/destaque/pagar?plano=perfil_30d&perfil=${p.id}`} className="underline underline-offset-4">
                  É o seu perfil? Destacar com Pix
                </Link>
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Celular: preço e WhatsApp sempre à mão, logo acima da barra de navegação. */}
      <div data-barra-fixa className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-linha bg-white/95 px-4 py-3 backdrop-blur sm:bottom-0 sm:pb-[calc(.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0">
            <p className="text-xs text-grafite/60">{p.unidadePreco}</p>
            <p className="truncate font-titulo text-sm font-bold">{faixaPreco(p).replace(/ por .*$/, "")}</p>
          </div>
          <div className="ml-auto shrink-0">{botao(true)}</div>
        </div>
      </div>
      <div aria-hidden="true" className="h-24 lg:hidden" />
    </Pagina>
  );
}
