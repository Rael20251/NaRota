"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AnuncioDaConta, Conta, MotoristaDaConta, VagaDaConta } from "@/lib/contas";
import { nomeCategoria } from "@/lib/catalogo";
import type { Recado } from "@/lib/moderacao";
import { enviar } from "@/lib/enviar";
import { formatarTelefone, MSG_CONFIRMAR_TELEFONE } from "@/lib/telefone";
import { ConfirmarTelefone } from "./ConfirmarTelefone";
import { Avisos, IndicarColega, MeuDesempenho, PedidosParaVoce, VagasParaVoce, type Extras } from "./ContaExtras";
import { Agenda } from "./Agenda";
import { Divulgar, useContagem, type DadosDivulgar } from "./Divulgar";
import { FotosAnuncio } from "./FotosAnuncio";
import { VerificarIdentidade } from "./VerificarIdentidade";
import { OpcoesRegiao } from "./OpcoesCatalogo";
import { Cartao, estiloBotao, estiloBotaoClaro, estiloBotaoEscuro, estiloCampo, estiloPilula } from "./ui";

const nomeStatus: Record<string, string> = {
  em_revisao: "Em revisão",
  publicado: "No ar",
  oculto: "Escondido pela moderação",
  aberta: "Aberta",
  preenchida: "Preenchida",
  encerrada: "Encerrada",
  oculta: "Escondida pela moderação",
};

const corStatus = (s: string) =>
  s === "publicado" || s === "aberta" ? "bg-limao text-grafite" : s.startsWith("oculta") || s === "oculto" ? "bg-red-100 text-red-800" : "bg-nevoa text-grafite/70";

type Props = {
  conta: Conta;
  anuncios: AnuncioDaConta[];
  vagas: VagaDaConta[];
  motorista: MotoristaDaConta | null;
  extras?: Extras;
  divulgar?: DadosDivulgar;
};

export function MinhaConta({ conta, anuncios, vagas, motorista, extras, divulgar }: Props) {
  const router = useRouter();
  const ativos = anuncios.filter((a) => a.status !== "oculto");
  const vagasAtivas = vagas.filter((v) => v.status === "em_revisao" || v.status === "aberta");
  const limite = conta.plano === "pro" ? 10 : 1;
  const anuncio = ativos[0];
  const temQr = !!divulgar?.qr;
  const painelDivulgar = divulgar && <Divulgar dados={divulgar} motoristaPendente={motorista?.status === "pendente" ? motorista.codigo : null} />;

  return (
    <>
    <Resumo anuncio={anuncio} vagasAbertas={vagasAtivas.length} extras={extras} divulgar={divulgar} />
    <NavConta temAnuncio={!!anuncio} />
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {temQr && painelDivulgar}

        <div id="anuncio" className="scroll-mt-28">
        <Cartao>
          <Cabecalho titulo="Meu anúncio" sub="Seu perfil de profissional na busca. É por ele que os clientes te chamam." />
          {anuncios.length ? (
            <ul className="mt-4 divide-y divide-linha">
              {anuncios.map((a) => (
                <ItemLista key={a.id} titulo={a.titulo} detalhe={`${nomeCategoria(a.categoria)}${a.pausado ? " · em pausa" : ""}${a.mudancaEmRevisao ? " · mudança em revisão, a versão de antes segue no ar" : ""}`} status={a.status} recado={a.recado}>
                  {a.status === "oculto" && a.recado?.podeCorrigir && !ativos.length && <Link href="/ofereco?editar=1" className="font-bold underline">Corrigir e enviar</Link>}
                  {a.status === "publicado" && <Link href={`/profissional/${a.id}`} className="underline">Ver</Link>}
                  {a.status !== "oculto" && (
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await enviar("/api/conta/anuncio/pausar", { id: a.id, pausado: !a.pausado });
                        if (r.ok) router.refresh();
                      }}
                      className="underline"
                      title={a.pausado ? "Voltar a receber chamadas" : "Férias ou agenda cheia: o anúncio fica no ar com o aviso de pausa"}
                    >
                      {a.pausado ? "Voltar" : "Pausar"}
                    </button>
                  )}
                  {a.status !== "oculto" && <Link href={`/ofereco?editar=${a.id}`} className="underline">Editar</Link>}
                  {a.status !== "oculto" && (
                    <Acao
                      texto="Excluir"
                      confirmar="Toque de novo para excluir"
                      fazer={() => enviar("/api/conta/anuncio", { id: a.id }, "DELETE")}
                      depois={() => router.refresh()}
                    />
                  )}
                </ItemLista>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-grafite/60">Você ainda não tem anúncio.</p>
          )}
          {anuncio && <FotosAnuncio fotos={anuncio.fotos} aoMudar={() => router.refresh()} />}
          {anuncio?.status === "publicado" && <KitProfissional id={anuncio.id} />}
          {ativos.length < limite && !anuncios.some((a) => a.status === "oculto" && a.recado?.podeCorrigir) && (
            <Link href="/ofereco" className={`${estiloBotao} mt-4`}>Criar meu anúncio</Link>
          )}
        </Cartao>
        </div>

        {!temQr && painelDivulgar}

        {anuncio && extras?.identidade && <VerificarIdentidade estado={extras.identidade} aoEnviar={() => router.refresh()} />}
        {anuncio && extras && <Agenda itens={extras.agenda ?? []} demonstracao={extras.agenda === null} lembrete={extras.avisosLigados} />}
        {extras?.desempenho && <MeuDesempenho d={extras.desempenho} />}
        {anuncio && extras && <PedidosParaVoce pedidos={extras.pedidos} />}
        {anuncio && extras && <VagasParaVoce vagas={extras.vagas} categoria={anuncio.categoria} />}

        <div id="vagas" className="scroll-mt-28 space-y-4">
        <PerfilContratante conta={conta} aoSalvar={() => router.refresh()} />

        <Cartao>
          <Cabecalho titulo="Minhas vagas" sub="Diárias e vagas que você publicou." />
          {vagas.length ? (
            <ul className="mt-4 divide-y divide-linha">
              {vagas.map((v) => (
                <ItemLista key={v.id} titulo={v.titulo} detalhe={v.quando} status={v.status} recado={v.recado}>
                  {v.status === "aberta" && <Link href={`/oportunidade/${v.id}`} className="underline">Ver</Link>}
                  {v.renovar && (
                    <Acao texto="Renovar" confirmar="Ainda preciso, renovar" fazer={() => enviar("/api/conta/vaga", { id: v.id, acao: "renovar" })} depois={() => router.refresh()} />
                  )}
                  {(v.status === "aberta" || v.status === "em_revisao") && (
                    <Acao
                      texto="Encerrar"
                      confirmar="Toque de novo para encerrar"
                      fazer={() => enviar("/api/conta/vaga", { id: v.id })}
                      depois={() => router.refresh()}
                    />
                  )}
                </ItemLista>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-grafite/60">Nenhuma vaga publicada.</p>
          )}
          {vagasAtivas.length < limite ? (
            <Link href="/contratar" className={`${estiloBotaoClaro} mt-4`}>Publicar uma vaga</Link>
          ) : (
            <p className="mt-4 text-sm text-grafite/60">No plano grátis cabe 1 vaga aberta por vez. Encerre a atual para publicar outra.</p>
          )}
        </Cartao>
        </div>

        <div id="dados" className="scroll-mt-28">
          <MeusDados conta={conta} aoSalvar={() => router.refresh()} />
        </div>
      </div>

      <div className="space-y-4">
        <Cartao>
          <p className="text-xs font-bold uppercase tracking-wider text-grafite/50">Seu plano</p>
          <p className="mt-1 text-2xl font-extrabold">{conta.plano === "pro" ? "Pro" : "Grátis"}</p>
          {conta.proAte && <p className="text-sm text-grafite/60">Prêmio de Fundador, até {new Date(conta.proAte).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>}
          <ul className="mt-3 space-y-1 text-sm text-grafite/70">
            <li>✓ {limite === 1 ? "1 anúncio de perfil ativo" : `Até ${limite} anúncios de perfil ativos`}</li>
            <li>✓ {limite === 1 ? "1 vaga aberta por vez" : `Até ${limite} vagas abertas por vez`}</li>
            <li>✓ Contatos pelo WhatsApp sem taxa</li>
          </ul>
          <Link href="/destaque" className={`${estiloBotaoEscuro} mt-4 w-full`}>Aparecer em destaque</Link>
        </Cartao>

        <Cartao>
          <h2 className="titulo-cartao">Meus profissionais</h2>
          <p className="mt-1 text-sm text-grafite/60">Quem você salvou e quem você já chamou, com o botão Chamar de novo.</p>
          <Link href="/meus" className={`${estiloBotaoClaro} mt-3 w-full`}>Abrir</Link>
        </Cartao>

        {extras && <Avisos inicial={conta.avisos} ligados={extras.avisosLigados} />}
        {extras?.linkConvite && !divulgar?.convite && <IndicarColega link={extras.linkConvite} indicados={extras.indicados} />}

        <div id="motorista" className="scroll-mt-28">
          <Motorista motorista={motorista} temTelefone={!!conta.telefone} aoPedir={() => router.refresh()} />
        </div>

        <form action="/auth/sair" method="post">
          <button className={`${estiloBotaoClaro} w-full`}>Sair da conta</button>
        </form>

        <SeusDados />
      </div>
    </div>
    </>
  );
}

/** Números do topo: o essencial da conta num relance, cada um leva à sua parte. */
function Resumo({
  anuncio,
  vagasAbertas,
  extras,
  divulgar,
}: {
  anuncio?: AnuncioDaConta;
  vagasAbertas: number;
  extras?: Extras;
  divulgar?: DadosDivulgar;
}) {
  const d = extras?.desempenho;
  const itens: { rotulo: string; valor: number | string; href: string; destaque?: boolean }[] = [
    {
      rotulo: "Meu anúncio",
      valor: anuncio ? (anuncio.pausado ? "Em pausa" : (nomeStatus[anuncio.status] ?? anuncio.status)) : "Criar",
      href: anuncio ? "#anuncio" : "/ofereco",
      destaque: !anuncio || anuncio.status === "publicado",
    },
    { rotulo: "Visitas em 7 dias", valor: d?.visitas7 ?? 0, href: "#anuncio" },
    { rotulo: "Chamadas em 30 dias", valor: d?.contatos30 ?? 0, href: "#anuncio" },
    divulgar?.qr
      ? { rotulo: "Pelo seu QR hoje", valor: divulgar.qr.numeros.hoje, href: "#divulgar" }
      : { rotulo: "Vagas abertas", valor: vagasAbertas, href: "#vagas" },
  ];
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {itens.map((i, n) => (
        <a
          key={i.rotulo}
          href={i.href}
          className={`toque group rounded-3xl p-4 shadow-leve transition-transform hover:-translate-y-0.5 motion-safe:animate-[surgir_.4s_ease-out_both] ${
            i.destaque ? "bg-limao text-grafite" : "bg-white"
          }`}
          style={{ animationDelay: `${n * 60}ms` }}
        >
          <ValorResumo v={i.valor} />
          <span className="mt-0.5 flex items-end justify-between gap-2 text-sm leading-snug text-grafite/60">
            <span>{i.rotulo}</span>
            <span aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </a>
      ))}
    </div>
  );
}

function ValorResumo({ v }: { v: number | string }) {
  const n = useContagem(typeof v === "number" ? v : 0);
  return <span className="block font-titulo text-2xl font-extrabold tabular-nums sm:text-3xl">{typeof v === "number" ? n.toLocaleString("pt-BR") : v}</span>;
}

/** Atalhos fixos no topo para pular entre as partes da conta (no celular, rola para o lado). */
function NavConta({ temAnuncio }: { temAnuncio: boolean }) {
  const partes = [
    ["#divulgar", "Divulgar"],
    ["#anuncio", temAnuncio ? "Meu anúncio" : "Anunciar"],
    ["#vagas", "Vagas"],
    ["#motorista", "Motorista"],
    ["#dados", "Meus dados"],
  ] as const;
  return (
    <nav aria-label="Partes da conta" className="sticky top-16 z-20 -mx-4 mb-4 overflow-x-auto bg-nevoa/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-full sm:px-2">
      <ul className="flex gap-2">
        {partes.map(([href, r]) => (
          <li key={href}>
            <a href={href} className={estiloPilula(false)}>{r}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Cabecalho({ titulo, sub }: { titulo: string; sub: string }) {
  return (
    <>
      <h2 className="titulo-cartao">{titulo}</h2>
      <p className="text-sm text-grafite/60">{sub}</p>
    </>
  );
}

function ItemLista({ titulo, detalhe, status, recado, children }: { titulo: string; detalhe: string; status: string; recado?: Recado; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-bold">{titulo}</p>
        <p className="text-sm text-grafite/60">{detalhe}</p>
        {recado && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm ring-1 ring-amber-200"><b>Recado da equipe:</b> {recado.motivo}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${corStatus(status)}`}>{recado?.podeCorrigir && status.startsWith("ocult") ? "Falta um ajuste" : (nomeStatus[status] ?? status)}</span>
        {children}
      </div>
    </li>
  );
}

/** Botão de ação que pede um segundo toque para confirmar (sem janela do navegador). */
function Acao({
  texto,
  confirmar,
  fazer,
  depois,
}: {
  texto: string;
  confirmar: string;
  fazer: () => Promise<{ ok: boolean; erro?: string }>;
  depois: () => void;
}) {
  const [etapa, setEtapa] = useState<"livre" | "confirmar" | "fazendo">("livre");
  const [erro, setErro] = useState("");
  return (
    <span>
      <button
        type="button"
        disabled={etapa === "fazendo"}
        onClick={async () => {
          if (etapa === "livre") return setEtapa("confirmar");
          setEtapa("fazendo");
          const r = await fazer();
          if (!r.ok) {
            setErro(r.erro ?? "Não deu certo.");
            return setEtapa("livre");
          }
          depois();
        }}
        className={`underline ${etapa === "confirmar" ? "text-red-700" : ""}`}
      >
        {etapa === "confirmar" ? confirmar : etapa === "fazendo" ? "…" : texto}
      </button>
      {erro && <span className="ml-2 text-red-700">{erro}</span>}
    </span>
  );
}

function useSalvar(aoSalvar: () => void) {
  const [estado, setEstado] = useState<"" | "salvando" | "salvo">("");
  const [erro, setErro] = useState("");
  async function salvar(dados: unknown) {
    setEstado("salvando");
    setErro("");
    const r = await enviar("/api/conta", dados);
    if (!r.ok) {
      setEstado("");
      return setErro(r.erro);
    }
    setEstado("salvo");
    aoSalvar();
  }
  return { estado, erro, salvar };
}

function dadosBase(c: Conta) {
  return {
    nome: c.nome,
    telefone: formatarTelefone(c.telefone),
    regiao: c.regiao,
    contratanteNome: c.contratanteNome ?? "",
    contratanteTipo: c.contratanteTipo,
  };
}

function MeusDados({ conta, aoSalvar }: { conta: Conta; aoSalvar: () => void }) {
  const [f, setF] = useState(dadosBase(conta));
  const { estado, erro, salvar } = useSalvar(aoSalvar);
  return (
    <Cartao>
      <Cabecalho titulo="Meus dados" sub="Seu nome aparece nos anúncios. O WhatsApp não aparece escrito: as pessoas tocam no botão para falar com você." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          salvar(f);
        }}
        className="mt-4 grid gap-4 sm:grid-cols-2"
      >
        <label className="text-sm font-semibold sm:col-span-2">
          Nome que aparece
          <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} placeholder="Ex.: Maria S." className={`${estiloCampo} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          WhatsApp
          <input
            inputMode="tel"
            value={f.telefone}
            onChange={(e) => setF({ ...f, telefone: e.target.value })}
            placeholder="(61) 9 0000-0000"
            className={`${estiloCampo} mt-1`}
          />
        </label>
        <label className="text-sm font-semibold">
          Onde você mora
          <select value={f.regiao ?? ""} onChange={(e) => setF({ ...f, regiao: e.target.value || null })} className={`${estiloCampo} mt-1`}>
            <option value="">Prefiro não dizer</option>
            <OpcoesRegiao />
          </select>
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button disabled={f.nome.trim().length < 2 || estado === "salvando"} className={estiloBotao}>
            {estado === "salvando" ? "Salvando…" : "Salvar"}
          </button>
          {estado === "salvo" && <span className="text-sm font-semibold text-grafite/60">Salvo ✓</span>}
        </div>
        {erro && <p role="alert" className="text-sm font-semibold text-red-700 sm:col-span-2">{erro}</p>}
        {erro === MSG_CONFIRMAR_TELEFONE && (
          <div className="sm:col-span-2">
            <ConfirmarTelefone telefone={f.telefone} confirmado={false} onConfirmado={(ok) => ok && salvar(f)} />
          </div>
        )}
      </form>
    </Cartao>
  );
}

function PerfilContratante({ conta, aoSalvar }: { conta: Conta; aoSalvar: () => void }) {
  const [nome, setNome] = useState(conta.contratanteNome ?? "");
  const [tipo, setTipo] = useState<Conta["contratanteTipo"]>(conta.contratanteTipo ?? "pessoa");
  const { estado, erro, salvar } = useSalvar(aoSalvar);
  return (
    <Cartao>
      <Cabecalho titulo="Perfil de contratante" sub="Como você aparece quando publica uma diária ou vaga." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          salvar({ ...dadosBase(conta), contratanteNome: nome, contratanteTipo: tipo });
        }}
        className="mt-4 grid gap-4 sm:grid-cols-[180px_1fr]"
      >
        <label className="text-sm font-semibold">
          Você contrata como
          <select value={tipo ?? "pessoa"} onChange={(e) => setTipo(e.target.value as "pessoa" | "empresa")} className={`${estiloCampo} mt-1`}>
            <option value="pessoa">Pessoa ou família</option>
            <option value="empresa">Empresa</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Nome nas vagas
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder={tipo === "empresa" ? "Ex.: Buffet Ipê" : "Ex.: Família na Asa Sul"}
            className={`${estiloCampo} mt-1`}
          />
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button disabled={estado === "salvando"} className={estiloBotaoClaro}>{estado === "salvando" ? "Salvando…" : "Salvar"}</button>
          {estado === "salvo" && <span className="text-sm font-semibold text-grafite/60">Salvo ✓</span>}
        </div>
        {erro && <p role="alert" className="text-sm font-semibold text-red-700 sm:col-span-2">{erro}</p>}
      </form>
    </Cartao>
  );
}

function Motorista({ motorista, temTelefone, aoPedir }: { motorista: MotoristaDaConta | null; temTelefone: boolean; aoPedir: () => void }) {
  const [f, setF] = useState({ aplicativo: "Uber", carro: "", regiao: "" });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  if (motorista?.status === "ativo") {
    return (
      <Cartao>
        <p className="text-xs font-bold uppercase tracking-wider text-grafite/50">Motorista parceiro</p>
        <p className="mt-1 text-2xl font-extrabold tracking-wider">{motorista.codigo}</p>
        <p className="mt-1 text-sm text-grafite/60">Seu código está ativo. Veja quantas pessoas vieram pelo seu QR e imprima o adesivo.</p>
        <Link href="/indicacoes" className={`${estiloBotao} mt-4 w-full`}>Minhas indicações</Link>
        <Link href={`/motorista?codigo=${motorista.codigo}`} className="mt-2 block text-center text-sm font-semibold text-grafite/70 underline">Meu QR e adesivo</Link>
      </Cartao>
    );
  }
  if (motorista) {
    return (
      <Cartao>
        <p className="text-xs font-bold uppercase tracking-wider text-grafite/50">Motorista parceiro</p>
        <p className="mt-2 text-sm text-grafite/70">
          {motorista.status === "pendente"
            ? `Pedido recebido. Vamos conferir e falar com você pelo WhatsApp. Seu código será ${motorista.codigo}.`
            : "Seu pedido não foi aprovado agora. Se quiser saber o motivo, fale com a equipe pelo WhatsApp."}
        </p>
      </Cartao>
    );
  }
  return (
    <Cartao>
      <h2 className="titulo-cartao">Seja motorista parceiro</h2>
      <p className="text-sm text-grafite/60">Coloque o QR do NaRota no seu carro e acompanhe quantos passageiros chegaram por você.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setEnviando(true);
          setErro("");
          const r = await enviar("/api/conta/motorista", { ...f, regiao: f.regiao || null });
          setEnviando(false);
          if (!r.ok) return setErro(r.erro);
          aoPedir();
        }}
        className="mt-4 grid gap-3"
      >
        <label className="text-sm font-semibold">
          Aplicativo
          <select value={f.aplicativo} onChange={(e) => setF({ ...f, aplicativo: e.target.value })} className={`${estiloCampo} mt-1`}>
            {["Uber", "99", "inDrive", "Mais de um", "Outro"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Carro
          <input value={f.carro} onChange={(e) => setF({ ...f, carro: e.target.value })} placeholder="Ex.: Onix prata" className={`${estiloCampo} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          Onde mais roda
          <select value={f.regiao} onChange={(e) => setF({ ...f, regiao: e.target.value })} className={`${estiloCampo} mt-1`}>
            <option value="">Vários lugares</option>
            <OpcoesRegiao />
          </select>
        </label>
        {!temTelefone && <p className="text-sm text-grafite/60">Antes, salve seu WhatsApp em “Meus dados”.</p>}
        <button disabled={!temTelefone || f.carro.trim().length < 2 || enviando} className={estiloBotaoEscuro}>
          {enviando ? "Enviando…" : "Quero ser parceiro"}
        </button>
        {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
      </form>
    </Cartao>
  );
}

/** Baixar e apagar dados (LGPD). Apagar pede que a pessoa digite APAGAR. */
function SeusDados() {
  const [confirmacao, setConfirmacao] = useState("");
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [apagando, setApagando] = useState(false);
  return (
    <Cartao>
      <h2 className="titulo-cartao">Seus dados</h2>
      <a href="/api/conta/dados" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">Baixar meus dados</a>
      {!aberto ? (
        <button type="button" onClick={() => setAberto(true)} className="mt-2 block text-sm text-red-700 underline underline-offset-4">
          Apagar minha conta
        </button>
      ) : (
        <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm">
          <p>Isso apaga seu anúncio, suas vagas e seu cadastro de motorista. Não dá para desfazer. Digite APAGAR para confirmar.</p>
          <input value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} className={`${estiloCampo} mt-2`} aria-label="Digite APAGAR" />
          <button
            type="button"
            disabled={confirmacao !== "APAGAR" || apagando}
            onClick={async () => {
              setApagando(true);
              const r = await enviar("/api/conta", { confirmacao }, "DELETE");
              if (!r.ok) {
                setApagando(false);
                return setErro(r.erro);
              }
              window.location.assign("/");
            }}
            className="mt-2 rounded-full bg-red-700 px-4 py-2 font-bold text-white disabled:opacity-40"
          >
            {apagando ? "Apagando…" : "Apagar de vez"}
          </button>
          {erro && <p role="alert" className="mt-2 font-semibold text-red-700">{erro}</p>}
        </div>
      )}
    </Cartao>
  );
}

/** Kit do profissional: cartão pronto (foto, QR do perfil e "Me chame pelo NaRota") para o status do WhatsApp. */
function KitProfissional({ id }: { id: string }) {
  const [tema, setTema] = useState<"claro" | "escuro">("claro");
  // Começa no tema do celular (modo escuro ligado = cartão escuro); a pessoa troca antes de baixar.
  useEffect(() => {
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) setTema("escuro");
  }, []);
  const base = `/profissional/${id}/cartao?tema=${tema}`;
  return (
    <div className="mt-5 rounded-2xl bg-nevoa p-4">
      <p className="font-bold">Kit do profissional</p>
      <p className="mt-1 text-sm text-grafite/70">
        Seu cartão com foto e QR do perfil. Poste no status do WhatsApp e no Instagram: quem ler o QR cai direto no seu anúncio.
      </p>
      <div className="mt-3 flex gap-2" role="group" aria-label="Cor do cartão">
        {(["claro", "escuro"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tema === t} onClick={() => setTema(t)} className={estiloPilula(tema === t)}>
            {t === "claro" ? "Claro" : "Escuro"}
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={base} alt="Prévia do seu cartão" loading="lazy" width={90} height={160} className="h-40 w-auto rounded-xl shadow-leve" />
        <div className="flex flex-col justify-center gap-2">
          <a href={`${base}&baixar=1`} download className={estiloBotaoEscuro}>Baixar para o status</a>
          <a href={`${base}&formato=post&baixar=1`} download className={estiloBotaoClaro}>Baixar para post</a>
        </div>
      </div>
    </div>
  );
}
