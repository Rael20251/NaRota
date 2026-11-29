import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { AvisoSeguranca } from "@/components/AvisoSeguranca";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Compartilhar } from "@/components/Compartilhar";
import { Favoritar } from "@/components/Favoritar";
import { Pagina } from "@/components/Pagina";
import { Avatar, Cartao, Estrelas, Etiqueta, Selo } from "@/components/ui";
import {
  dataCurta,
  dias,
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

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await obterPerfil((await params).id);
  return { title: p ? `${p.nome} · ${nomeCategoria(p.categoria)} · NaRota` : "Perfil · NaRota" };
}

export default async function PerfilPage({ params }: Props) {
  const p = await obterPerfil((await params).id);
  if (!p) notFound();
  const media = mediaNotas(p);
  // Conta a visita para o "Meu desempenho" do profissional, depois de responder.
  after(() => registrarVisitaPerfil(p.id));
  const primeiro = p.nome.split(" ")[0];

  return (
    <Pagina>
      <Link href="/buscar" className="text-sm font-semibold text-grafite/60 hover:text-grafite">← Voltar para a busca</Link>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_340px]">
          <Cartao className="lg:col-start-1">
            <div className="flex items-start gap-4">
              <Avatar nome={p.nome} grande />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight">{p.nome}</h1>
                  {emDestaque(p) && <Etiqueta>Patrocinado</Etiqueta>}
                </div>
                <p className="text-grafite/70">{p.titulo}</p>
                <p className="mt-1 text-sm text-grafite/60">{p.regioes.map(nomeRegiao).join(" · ")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Selo nivel={p.verificacao} />
                  {(p.respondeRapido ?? 0) > 0 && (
                    <span className="rounded-full bg-limao/40 px-2.5 py-1 text-xs font-semibold">
                      ⚡ Responde rápido, segundo {p.respondeRapido} {p.respondeRapido === 1 ? "cliente" : "clientes"}
                    </span>
                  )}
                  {p.contratadoPorVizinhos > 0 && (
                    <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold">
                      Contratado(a) por {p.contratadoPorVizinhos} {p.contratadoPorVizinhos === 1 ? "vizinho" : "vizinhos"} da região
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-4">
              <Favoritar perfilId={p.id} />
            </div>
            {p.pausado && (
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold ring-1 ring-amber-200">
                {primeiro} pausou o anúncio e não está pegando serviços agora. Você pode salvar o perfil e chamar depois.
              </p>
            )}
            <p className="mt-5 whitespace-pre-line">{p.descricao}</p>
            {!!p.fotos?.length && (
              <div className="mt-5">
                <h2 className="font-bold">Fotos dos trabalhos</h2>
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {p.fotos.map((f) => (
                    <li key={f}>
                      <a href={f} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={f} alt={`Trabalho de ${primeiro}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {p.servicos.map((s) => (
                <span key={s} className="rounded-full bg-fundo px-3 py-1 text-sm font-semibold ring-1 ring-black/5">{s}</span>
              ))}
            </div>
          </Cartao>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Cartao>
            <p className="text-sm text-grafite/60">Faixa de preço</p>
            <p className="text-xl font-extrabold">{faixaPreco(p)}</p>
            <p className="mt-4 text-sm text-grafite/60">Dias disponíveis</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {dias.map((d) => (
                <span
                  key={d.slug}
                  className={`rounded-lg px-2 py-1 text-xs font-bold ${
                    p.dias.includes(d.slug) ? "bg-grafite text-limao" : "bg-black/5 text-grafite/30"
                  }`}
                >
                  {d.curto}
                </span>
              ))}
            </div>
            {p.comparecimento && (
              <p className="mt-4 text-sm">
                <b>Compareceu em {p.comparecimento.foi} de {p.comparecimento.total}</b> serviços confirmados.
              </p>
            )}
            <div className="mt-5">
              <BotaoWhatsApp
                lembrete={whatsappAtivo()}
                perfilId={p.id}
                numero={p.whatsapp}
                titulo={`${p.nome} · ${nomeCategoria(p.categoria)}`}
                mensagem={`Olá, ${primeiro}! Vi seu perfil no NaRota e queria um orçamento.`}
              />
            </div>
            <div className="mt-2">
              <Compartilhar
                titulo={`${p.nome} · NaRota`}
                texto={`Olha esse(a) ${nomeCategoria(p.categoria).toLowerCase()} no NaRota: ${p.nome}.`}
                caminho={`/profissional/${p.id}`}
              />
            </div>
            <p className="mt-3 text-xs text-grafite/50">
              O combinado e o pagamento são feitos direto com o profissional. O NaRota não cobra por contato.
            </p>
          </Cartao>
          <AvisoSeguranca para="cliente" />
          <Cartao>
            <h2 className="font-bold">O que o selo significa</h2>
            <p className="mt-1 text-sm text-grafite/70">{niveisVerificacao[p.verificacao].texto}</p>
            <p className="mt-3 text-sm">
              <Link href={`/denunciar?perfil=${p.id}`} className="text-grafite/60 underline underline-offset-4">Denunciar este perfil</Link>
            </p>
            {pixAtivo() && (
              <p className="mt-2 text-sm">
                <Link href={`/destaque/pagar?plano=perfil_30d&perfil=${p.id}`} className="text-grafite/60 underline underline-offset-4">
                  É o seu perfil? Destacar com Pix
                </Link>
              </p>
            )}
          </Cartao>
        </aside>

          <Cartao className="lg:col-start-1 lg:row-start-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-extrabold">Avaliações</h2>
              {media && (
                <span className="flex items-center gap-2">
                  <Estrelas nota={media} />
                  <b>{media.toFixed(1)}</b>
                  <span className="text-sm text-grafite/60">{p.avaliacoes.length} avaliações</span>
                </span>
              )}
            </div>
            {p.avaliacoes.length ? (
              <ul className="mt-4 divide-y divide-black/5">
                {p.avaliacoes.map((a, i) => (
                  <li key={i} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{a.autor}</span>
                      <span className="text-sm text-grafite/50">{dataCurta(a.data)}</span>
                    </div>
                    <Estrelas nota={a.nota} tamanho="text-sm" />
                    <p className="mt-1">{a.comentario}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {a.criterios.map((c) => (
                        <span key={c} className="rounded-full bg-limao/40 px-2 py-0.5 text-xs font-semibold">{c}</span>
                      ))}
                    </div>
                    {a.resposta && (
                      <p className="mt-2 rounded-xl bg-black/5 p-3 text-sm">
                        <b>Resposta de {p.nome.split(" ")[0]}:</b> {a.resposta}
                      </p>
                    )}
                    {a.id && (
                      <Link href={`/denunciar?avaliacao=${a.id}`} className="mt-2 inline-block text-xs text-grafite/50 underline underline-offset-4">
                        Contestar
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-grafite/60">Ainda sem avaliações. Só avalia quem confirmou a contratação, e a avaliação aparece depois que os dois avaliam ou em até 14 dias.</p>
            )}
          </Cartao>
      </div>
    </Pagina>
  );
}
