"use client";

import type { ItemAgendaTela } from "./Agenda";
import type { EstadoIdentidadeConta } from "./VerificarIdentidade";
import Link from "next/link";
import { useState } from "react";
import type { Oportunidade } from "@/lib/dados";
import type { Desempenho } from "@/lib/desempenho";
import type { PedidoRecebido } from "@/lib/orcamentos";
import { nomeCategoria, nomeRegiao } from "@/lib/catalogo";
import { enviar } from "@/lib/enviar";
import { Compartilhar } from "./Compartilhar";
import { Cartao, estiloBotaoClaro } from "./ui";

export type Extras = {
  desempenho: Desempenho | null;
  pedidos: PedidoRecebido[];
  vagas: Oportunidade[];
  indicados: number;
  linkConvite: string | null;
  avisosLigados: boolean;
  /** Compromissos da agenda (null = demonstração, sem banco). */
  agenda?: ItemAgendaTela[] | null;
  /** Verificação nível 2 (null = não deu para ler, ex.: migração ainda não aplicada). */
  identidade?: EstadoIdentidadeConta | null;
};

const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Numero({ v, t }: { v: number | string; t: string }) {
  return (
    <div className="rounded-xl bg-nevoa p-3 text-center">
      <p className="text-2xl font-extrabold">{v}</p>
      <p className="text-xs text-grafite/60">{t}</p>
    </div>
  );
}

/** "Meu desempenho": visitas, contatos e o que falta no anúncio. */
export function MeuDesempenho({ d }: { d: Desempenho }) {
  return (
    <Cartao>
      <h2 id="desempenho" className="scroll-mt-4 text-lg font-extrabold">Meu desempenho</h2>
      <p className="text-sm text-grafite/60">Como seu anúncio está indo.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Numero v={d.visitas7} t="visitas em 7 dias" />
        <Numero v={d.contatos30} t="chamadas em 30 dias" />
        <Numero v={d.fecharam} t="serviços fechados" />
        <Numero v={d.nota == null ? "–" : d.nota.toFixed(1)} t={`nota (${d.avaliacoes} avaliações)`} />
      </div>
      <p className="mt-2 text-xs text-grafite/50">
        {d.visitas30} visitas e {d.orcamentos30} pedidos de orçamento nos últimos 30 dias.
      </p>
      {d.dicas.length > 0 && (
        <div className="mt-4">
          <p className="font-bold">Para receber mais chamadas</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {d.dicas.map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden="true">☐</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <Link href="/dicas" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">Ver todas as dicas</Link>
        </div>
      )}
    </Cartao>
  );
}

/** Pedidos de orçamento que chegaram pelo "Pedir orçamentos". */
export function PedidosParaVoce({ pedidos }: { pedidos: PedidoRecebido[] }) {
  return (
    <Cartao>
      <h2 id="pedidos" className="scroll-mt-4 text-lg font-extrabold">Pedidos para você</h2>
      <p className="text-sm text-grafite/60">Pedidos de orçamento da sua região. Cada um vai para até 3 profissionais: responda rápido.</p>
      {pedidos.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {pedidos.map((p) => (
            <li key={p.id} className="space-y-2 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold">
                  {p.nome.split(" ")[0]} · {nomeRegiao(p.regiao)}
                </p>
                <span className="text-xs text-grafite/50">{dataBr(p.em)}</span>
              </div>
              <p className="text-sm">{p.descricao}</p>
              {p.quando && <p className="text-sm text-grafite/60">Para quando: {p.quando}</p>}
              <a
                href={`https://wa.me/${p.telefone}?text=${encodeURIComponent(`Olá, ${p.nome.split(" ")[0]}! Vi seu pedido de ${nomeCategoria(p.categoria).toLowerCase()} no NaRota. Posso te passar um orçamento?`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-bold text-white"
              >
                Responder no WhatsApp
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-grafite/60">Nenhum pedido nos últimos 30 dias. Quando chegar, avisamos você.</p>
      )}
    </Cartao>
  );
}

/** Vagas abertas na categoria e nas regiões do anúncio. */
export function VagasParaVoce({ vagas, categoria }: { vagas: Oportunidade[]; categoria: string }) {
  return (
    <Cartao>
      <h2 className="text-lg font-extrabold">Vagas para você</h2>
      <p className="text-sm text-grafite/60">Diárias e vagas abertas na sua área. Quando aparecer uma nova, avisamos.</p>
      {vagas.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {vagas.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                <Link href={`/oportunidade/${v.id}`} className="font-bold hover:underline">{v.titulo}</Link>
                <p className="text-sm text-grafite/60">{nomeRegiao(v.regiao)} · {v.quando}</p>
              </div>
              <Link href={`/oportunidade/${v.id}`} className="text-sm font-semibold underline">Ver</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-grafite/60">Nenhuma vaga aberta agora na sua área.</p>
      )}
      <Link href={`/procuro-trabalho?categoria=${categoria}`} className={`${estiloBotaoClaro} mt-4`}>Ver todas as vagas</Link>
    </Cartao>
  );
}

/** Indique um colega: link com o código da conta. */
export function IndicarColega({ link, indicados }: { link: string; indicados: number }) {
  return (
    <Cartao>
      <h2 className="font-extrabold">Indique um colega</h2>
      <p className="mt-1 text-sm text-grafite/60">
        Conhece alguém que trabalha bem? Mande o seu link. Mais profissionais na região trazem mais clientes para todo mundo.
      </p>
      <div className="mt-3">
        <Compartilhar titulo="NaRota" texto="Anuncie seu trabalho de graça no NaRota, o site de serviços da sua região:" caminho={link} rotulo="Mandar meu convite" />
      </div>
      {indicados > 0 && <p className="mt-2 text-sm font-semibold">{indicados} {indicados === 1 ? "colega entrou" : "colegas entraram"} pelo seu convite. Obrigado!</p>}
    </Cartao>
  );
}

/** Liga ou desliga os avisos (e-mail e WhatsApp). */
export function Avisos({ inicial, ligados }: { inicial: boolean; ligados: boolean }) {
  const [ativo, setAtivo] = useState(inicial);
  const [erro, setErro] = useState("");
  async function trocar() {
    setErro("");
    const r = await enviar("/api/conta/avisos", { avisos: !ativo });
    if (r.ok) setAtivo(!ativo);
    else setErro(r.erro);
  }
  return (
    <Cartao>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-extrabold">Avisos</h2>
          <p className="mt-1 text-sm text-grafite/60">
            Anúncio aprovado, pedido de orçamento, vaga nova, lembrete da véspera e resumo da semana, por e-mail e WhatsApp.
          </p>
        </div>
        <button type="button" role="switch" aria-checked={ativo} onClick={trocar} className={`relative h-7 w-12 shrink-0 rounded-full transition ${ativo ? "bg-grafite" : "bg-black/15"}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${ativo ? "left-6 bg-limao" : "left-1"}`} />
          <span className="sr-only">Receber avisos</span>
        </button>
      </div>
      {!ligados && <p className="mt-2 text-xs text-grafite/50">Os avisos começam a sair em breve.</p>}
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
    </Cartao>
  );
}
