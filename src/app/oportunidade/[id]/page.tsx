import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoSeguranca } from "@/components/AvisoSeguranca";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Compartilhar } from "@/components/Compartilhar";
import { Pagina } from "@/components/Pagina";
import { Cartao, Etiqueta } from "@/components/ui";
import { dataCurta, nomeCategoria, nomeRegiao, reais } from "@/lib/dados";
import { nomeTipo } from "@/lib/quando";
import { pixAtivo } from "@/lib/pagamentos";
import { whatsappAtivo } from "@/lib/whatsapp";
import { obterOportunidade } from "@/lib/repo";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const o = await obterOportunidade((await params).id);
  return { title: o ? `${o.titulo} · NaRota` : "Oportunidade · NaRota" };
}

export default async function OportunidadePage({ params }: Props) {
  const o = await obterOportunidade((await params).id);
  if (!o) notFound();
  return (
    <Pagina>
      <Link href="/procuro-trabalho" className="text-sm font-semibold text-grafite/60 hover:text-grafite">← Todas as oportunidades</Link>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <Cartao>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-grafite/60">{nomeTipo(o.tipo)} · {nomeCategoria(o.categoria)}</span>
            {o.destaque && <Etiqueta>Patrocinado</Etiqueta>}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{o.titulo}</h1>
          <p className="text-grafite/70">{o.contratante} · {nomeRegiao(o.regiao)}</p>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-grafite/60">Quando</dt>
              <dd className="font-semibold">{o.quando}</dd>
            </div>
            <div>
              <dt className="text-sm text-grafite/60">Pagamento</dt>
              <dd className="font-semibold">{o.remuneracao ? `${reais(o.remuneracao)} ${o.unidade}` : "A combinar"}</dd>
            </div>
            {o.requisitos && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-grafite/60">Requisitos</dt>
                <dd className="font-semibold">{o.requisitos}</dd>
              </div>
            )}
          </dl>
          <p className="mt-5 whitespace-pre-line">{o.descricao}</p>
          <p className="mt-5 text-xs text-grafite/50">Publicada em {dataCurta(o.publicadaEm)}</p>
        </Cartao>
        <aside className="space-y-4">
          <Cartao>
            <p className="font-bold">Tem interesse?</p>
            <p className="mt-1 text-sm text-grafite/60">Fale direto com quem publicou. Combine horário, pagamento e o que levar.</p>
            <div className="mt-4">
              <BotaoWhatsApp
                lembrete={whatsappAtivo()}
                oportunidadeId={o.id}
                numero={o.whatsapp}
                rotulo="Tenho interesse"
                titulo={`Vaga: ${o.titulo}`}
                mensagem={`Olá! Vi a vaga "${o.titulo}" no NaRota e tenho interesse.`}
              />
            </div>
            <div className="mt-2">
              <Compartilhar titulo={`${o.titulo} · NaRota`} texto={`Vaga no NaRota: ${o.titulo} (${nomeRegiao(o.regiao)}).`} caminho={`/oportunidade/${o.id}`} rotulo="Indicar para alguém" />
            </div>
          </Cartao>
          <AvisoSeguranca para="profissional" />
          <Cartao>
            <Link href={`/denunciar?oportunidade=${o.id}`} className="inline-block text-sm text-grafite/60 underline underline-offset-4">
              Denunciar esta vaga
            </Link>
            {pixAtivo() && !o.destaque && (
              <Link href={`/destaque/pagar?plano=vaga&vaga=${o.id}`} className="mt-2 block text-sm text-grafite/60 underline underline-offset-4">
                É a sua vaga? Destacar com Pix
              </Link>
            )}
          </Cartao>
        </aside>
      </div>
    </Pagina>
  );
}
