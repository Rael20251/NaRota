"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { Cartao } from "./ui";
import type { ConteudoFila, HabilitacaoFila, ItemModeracao, MudancaFila } from "@/lib/repo";
import { AVISO_LOCAL, LINK_VALIDAR_PF } from "@/lib/regras";

type Estado = "pendente" | "aprovado" | "oculto";
type Item = {
  id: string; tipo: string; titulo: string; detalhe: string; estado: Estado; imagem?: string; codigo?: string; habilitacao?: HabilitacaoFila;
  conteudo?: ConteudoFila; mudancas?: MudancaFila[]; versao?: string; conta?: { id: string; nome: string }; resultado?: string;
};
export type ItemFila = ItemModeracao;
export type Numeros = { perfis: number; vagas: number; contatosSemana: number };

const nomeTipo = { perfil: "Perfil novo", edicao: "Anúncio editado", vaga: "Vaga nova", avaliacao: "Avaliação", denuncia: "Denúncia", motorista: "Motorista parceiro", foto: "Foto nova" } as const;
const tipoApi: Record<string, ItemFila["tipo"] | undefined> = { "Perfil novo": "perfil", "Anúncio editado": "edicao", "Vaga nova": "vaga", "Avaliação": "avaliacao", "Denúncia": "denuncia", "Motorista parceiro": "motorista", "Foto nova": "foto" };

const inicial: Item[] = [
  {
    id: "a1", tipo: "Perfil novo", titulo: "Joana R. · Diarista", detalhe: "Asa Sul e Asa Norte · telefone confirmado", estado: "pendente",
    conta: { id: "demo1", nome: "Joana R." },
    conteudo: {
      nome: "Joana R.", whatsapp: "5561900000001",
      descricao: "Faço faxina completa e passo roupa. Levo meus produtos se precisar. Tenho referências de clientes da Asa Sul.",
      servicos: ["Faxina completa", "Passar roupa", "Limpeza pós-obra"],
      linhas: [
        { rotulo: "Tipo", valor: "Oferece serviços" },
        { rotulo: "Profissão", valor: "Diarista" },
        { rotulo: "Preço", valor: "R$ 160 a R$ 200 por diária" },
        { rotulo: "Atende", valor: "Segunda, Terça, Quinta · Manhã" },
      ],
    },
  },
  {
    id: "a6", tipo: "Anúncio editado", titulo: "Carlos M. · Eletricista residencial", detalhe: "A versão aprovada continua no ar · verificação nível 1", estado: "pendente",
    conteudo: {
      nome: "Carlos M.", whatsapp: "5561900000002",
      descricao: "Instalo chuveiro, tomada e ventilador de teto. Atendo no mesmo dia.",
      servicos: ["Chuveiro", "Tomadas", "Ventilador de teto"],
      linhas: [
        { rotulo: "Tipo", valor: "Oferece serviços" },
        { rotulo: "Preço", valor: "R$ 80 por visita" },
      ],
    },
    mudancas: [
      { rotulo: "Descrição", antes: "Instalo chuveiro e tomada.", depois: "Instalo chuveiro, tomada e ventilador de teto. Atendo no mesmo dia." },
      { rotulo: "Cidades", antes: "Taguatinga", depois: "Ceilândia, Taguatinga" },
    ],
  },
  { id: "a2", tipo: "Perfil novo", titulo: "Rafael T. · Garçom", detalhe: "Águas Claras · sem documento", estado: "pendente" },
  { id: "a3", tipo: "Vaga nova", titulo: "Ajudante de obra · Taguatinga", detalhe: "R$ 120 por dia · obra particular", estado: "pendente" },
  { id: "a4", tipo: "Denúncia", titulo: "Vaga “Trabalhe em casa R$ 500/dia”", detalhe: "Motivo: pede dinheiro adiantado (3 denúncias)", estado: "pendente" },
  { id: "a5", tipo: "Documento", titulo: "Seu Antônio · selfie + RG", detalhe: "Conferir para nível 2", estado: "pendente" },
];

/** Sem `fila`, mostra a fila de demonstração e nada é salvo. */
export function Admin({ fila, numeros }: { fila?: ItemFila[]; numeros?: Numeros }) {
  const real = !!fila;
  const comeco: Item[] = fila ? fila.map((i) => ({ ...i, tipo: nomeTipo[i.tipo], estado: "pendente" })) : inicial;
  const [itens, setItens] = useState(comeco);
  const [filtro, setFiltro] = useState("Todos");
  const [erro, setErro] = useState("");
  // Código do motorista editável antes de aprovar (um curto, como RAEL, é mais fácil de falar e de imprimir).
  const [codigos, setCodigos] = useState<Record<string, string>>({});
  const tipos = ["Todos", ...Array.from(new Set(comeco.map((i) => i.tipo)))];
  // Recusar anúncio, edição ou vaga abre uma caixa para escrever o motivo; bloquear conta usa a mesma caixa.
  const [caixa, setCaixa] = useState<{ id: string; oque: "recusar" | "bloquear" } | null>(null);
  async function bloquear(item: Item, motivo: string) {
    setErro("");
    const r = real && item.conta ? await enviar("/api/admin/conta", { usuarioId: item.conta.id, bloquear: true, motivo }) : { ok: true as const };
    if (!r.ok) return setErro(r.erro);
    setCaixa(null);
    // Tudo dessa conta sai da fila junto.
    setItens((atual) => atual.map((i) => (i.id === item.id || (item.conta && i.conta?.id === item.conta.id) ? { ...i, estado: "oculto", resultado: "Conta bloqueada" } : i)));
    // A denúncia que levou ao bloqueio está resolvida.
    if (real && item.tipo === "Denúncia") await enviar("/api/admin/moderar", { tipo: "denuncia", id: item.id, aprovar: true });
  }
  async function marcar(id: string, estado: Estado, recusa?: { motivo: string; podeCorrigir: boolean }) {
    const item = itens.find((i) => i.id === id);
    const tipo = item && tipoApi[item.tipo];
    if (real && tipo) {
      setErro("");
      // Denúncia: "Ocultar anúncio" oculta o perfil ou a vaga e encerra; "Arquivar" só encerra.
      const codigo = tipo === "motorista" && estado === "aprovado" && codigos[id] && codigos[id] !== item.codigo ? codigos[id] : undefined;
      const r = await enviar("/api/admin/moderar", { tipo, id, aprovar: estado === "aprovado", codigo, versao: item.versao, ...recusa });
      if (!r.ok) return setErro(r.erro);
    }
    setCaixa(null);
    setItens((atual) => atual.map((i) => (i.id === id ? { ...i, estado, resultado: recusa ? (recusa.podeCorrigir ? "Pediu ajuste" : "Recusado") : undefined } : i)));
  }
  const pendentes = itens.filter((i) => i.estado === "pendente").length;

  return (
    <div className="space-y-4">
      {/* Uma linha só: o resumo grande fica no topo do painel. */}
      <p className="text-sm text-grafite/60">
        <b className="text-grafite">{pendentes}</b> pendentes · <b className="text-grafite">{numeros?.perfis ?? 6}</b> perfis no ar ·{" "}
        <b className="text-grafite">{numeros?.vagas ?? 4}</b> vagas abertas · <b className="text-grafite">{numeros?.contatosSemana ?? 14}</b> contatos na semana
      </p>
      <div className="flex flex-wrap gap-2">
        {tipos.map((t) => (
          <button
            key={t}
            onClick={() => setFiltro(t)}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${filtro === t ? "bg-grafite text-limao" : "bg-white ring-1 ring-linha"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
      {real && !itens.length && <Cartao className="text-center text-grafite/60">Nada para revisar agora.</Cartao>}
      <ul className="space-y-3">
        {itens
          .filter((i) => filtro === "Todos" || i.tipo === filtro)
          .map((i) => (
            <li key={i.id}>
              <Cartao className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  {i.imagem && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <a href={i.imagem} target="_blank" rel="noopener noreferrer"><img src={i.imagem} alt="" className="h-24 w-24 shrink-0 rounded-xl object-cover" /></a>
                  )}
                  <div className="min-w-0 break-words">
                  <p className="text-xs font-bold uppercase tracking-wider text-grafite/60">{i.tipo}</p>
                  <p className="font-bold">{i.titulo}</p>
                  <p className="text-sm text-grafite/60">{i.detalhe}</p>
                  {i.estado === "pendente" && i.mudancas && <Mudancas lista={i.mudancas} />}
                  {i.estado === "pendente" && i.conteudo && <Conteudo c={i.conteudo} tipo={i.tipo} aberto={!i.mudancas} />}
                  {i.habilitacao && i.estado === "pendente" && (
                    <Habilitacao
                      h={i.habilitacao}
                      conferir={async (oQue) => {
                        setErro("");
                        const r = real ? await enviar("/api/admin/habilitacao", { perfilId: i.id, oQue }) : { ok: true as const };
                        if (!r.ok) return setErro(r.erro);
                        setItens((atual) =>
                          atual.map((x) =>
                            x.id === i.id && x.habilitacao
                              ? {
                                  ...x,
                                  habilitacao:
                                    oQue === "registro"
                                      ? { ...x.habilitacao, registroConferido: true }
                                      : { ...x.habilitacao, antecedentesConferidos: true, certidaoPf: null, certidaoEstadual: null },
                                }
                              : x,
                          ),
                        );
                      }}
                    />
                  )}
                  {i.estado === "pendente" && caixa?.id === i.id && (
                    <CaixaMotivo
                      key={caixa.oque}
                      oque={caixa.oque}
                      tipo={i.tipo}
                      nome={i.conta?.nome ?? i.conteudo?.nome ?? ""}
                      cancelar={() => setCaixa(null)}
                      enviar={(motivo, podeCorrigir) => (caixa.oque === "bloquear" ? bloquear(i, motivo) : marcar(i.id, "oculto", { motivo, podeCorrigir }))}
                    />
                  )}
                  {i.codigo && i.estado === "pendente" && (
                    <label className="mt-2 flex items-center gap-2 text-sm">
                      <span className="font-semibold">Código no adesivo:</span>
                      <input
                        value={codigos[i.id] ?? i.codigo}
                        onChange={(e) => setCodigos({ ...codigos, [i.id]: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) })}
                        className="w-32 rounded-lg bg-nevoa px-2 py-1 font-mono uppercase ring-1 ring-linha"
                        aria-label="Código do motorista"
                      />
                    </label>
                  )}
                  {i.conta && i.estado === "pendente" && !caixa && (
                    <button type="button" onClick={() => setCaixa({ id: i.id, oque: "bloquear" })} className="mt-3 block text-sm font-semibold text-red-700 underline underline-offset-4">
                      Bloquear a conta
                    </button>
                  )}
                  </div>
                </div>
                {i.estado === "pendente" ? (
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => marcar(i.id, "aprovado")} className="rounded-full bg-limao px-4 py-2 text-sm font-bold">
                      {i.tipo === "Denúncia" ? "Ocultar anúncio" : "Aprovar"}
                    </button>
                    <button onClick={() => (COM_MOTIVO.has(i.tipo) ? setCaixa({ id: i.id, oque: "recusar" }) : marcar(i.id, "oculto"))} className="rounded-full bg-nevoa px-4 py-2 text-sm font-bold">
                      {i.tipo === "Denúncia" ? "Arquivar" : "Recusar"}
                    </button>
                  </div>
                ) : (
                  <span className="shrink-0 rounded-full bg-nevoa px-3 py-1.5 text-sm font-semibold">
                    {i.estado === "aprovado" ? "Feito ✓" : (i.resultado ?? "Recusado")}
                  </span>
                )}
              </Cartao>
            </li>
          ))}
      </ul>
    </div>
  );
}

const COM_MOTIVO = new Set(["Perfil novo", "Anúncio editado", "Vaga nova"]);
/** Motivos prontos: um toque preenche, e dá para mudar o texto antes de enviar. */
const motivosAjuste = [
  "Conte melhor o que você faz e há quanto tempo.",
  "Tire o telefone e os links do texto. O WhatsApp já aparece no botão.",
  "O preço não bate com o serviço. Confira o valor e a unidade.",
  "Não consegui falar com você no WhatsApp. Confira o número.",
];
const motivosRecusa = ["Este tipo de serviço não pode ser anunciado aqui.", "O anúncio pede dinheiro adiantado."];
const motivosBloqueio = ["Tentativa de golpe", "Ofendeu outras pessoas", "Anúncio falso"];

/** Caixa para escrever o motivo de uma recusa ou de um bloqueio. A pessoa recebe a recusa por e-mail; o motivo do bloqueio fica só com a equipe. */
function CaixaMotivo({ oque, tipo, nome, enviar, cancelar }: { oque: "recusar" | "bloquear"; tipo: string; nome: string; enviar: (motivo: string, podeCorrigir: boolean) => Promise<void>; cancelar: () => void }) {
  const [motivo, setMotivo] = useState("");
  const [podeCorrigir, setPodeCorrigir] = useState(true);
  const [mandando, setMandando] = useState(false);
  const prontos = oque === "bloquear" ? motivosBloqueio : podeCorrigir ? motivosAjuste : motivosRecusa;
  const opcao = (v: boolean, texto: string) => (
    <button type="button" aria-pressed={podeCorrigir === v} onClick={() => setPodeCorrigir(v)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${podeCorrigir === v ? "bg-grafite text-limao" : "bg-white ring-1 ring-linha"}`}>
      {texto}
    </button>
  );
  return (
    <form
      className="mt-3 grid gap-2.5 rounded-xl bg-nevoa p-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        setMandando(true);
        await enviar(motivo.trim(), podeCorrigir);
        setMandando(false);
      }}
    >
      {oque === "recusar" ? (
        <div className="flex flex-wrap gap-2">
          {opcao(true, "Pedir ajuste")}
          {opcao(false, "Recusar de vez")}
        </div>
      ) : (
        <p><b>Bloquear {nome || "esta conta"}?</b> Todos os anúncios e vagas da conta saem do ar, e ela não publica mais. Dá para desbloquear depois.</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {prontos.map((m) => (
          <button key={m} type="button" onClick={() => setMotivo(m)} className="rounded-2xl bg-white px-3 py-1.5 text-left text-xs font-semibold ring-1 ring-linha">{m}</button>
        ))}
      </div>
      <label className="grid gap-1">
        <span className="font-semibold">{oque === "bloquear" ? "Motivo (só a equipe vê)" : "Recado para a pessoa"}</span>
        <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} required minLength={3} maxLength={300} rows={3} className="w-full rounded-xl border border-linha bg-white px-3 py-2 text-base" />
      </label>
      {oque === "recusar" && <p className="text-xs text-grafite/60">{tipo === "Anúncio editado" ? "A versão aprovada continua no ar. " : ""}O recado vai por e-mail e aparece em Minha conta.</p>}
      <div className="flex flex-wrap gap-2">
        <button disabled={mandando || motivo.trim().length < 3} className={`rounded-full px-4 py-2 text-sm font-bold disabled:opacity-50 ${oque === "bloquear" ? "bg-red-700 text-white" : "bg-grafite text-white"}`}>
          {mandando ? "Enviando…" : oque === "bloquear" ? "Bloquear conta" : podeCorrigir ? "Enviar pedido de ajuste" : "Recusar"}
        </button>
        <button type="button" onClick={cancelar} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha">Cancelar</button>
      </div>
    </form>
  );
}

const assuntoWhatsapp: Record<string, string> = {
  "Perfil novo": "Recebemos seu anúncio e quero só confirmar que é você mesmo antes de publicar.",
  "Anúncio editado": "Recebemos a mudança no seu anúncio e quero confirmar com você antes de publicar.",
  "Vaga nova": "Recebemos sua vaga e quero só confirmar com você antes de publicar.",
};

/** O anúncio como o público vai ler, e o botão para confirmar com a pessoa antes de aprovar. */
function Conteudo({ c, tipo, aberto }: { c: ConteudoFila; tipo: string; aberto: boolean }) {
  const texto = `Oi, ${c.nome.split(" ")[0]}! Aqui é da equipe do NaRota. ${assuntoWhatsapp[tipo] ?? ""}`.trim();
  return (
    <>
      <details open={aberto} className="mt-2 rounded-xl bg-nevoa p-3 text-sm">
        <summary className="cursor-pointer font-bold">Anúncio completo</summary>
        <p className="mt-2 whitespace-pre-line">{c.descricao}</p>
        {c.servicos.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Serviços">
            {c.servicos.map((x) => <li key={x} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold ring-1 ring-linha">{x}</li>)}
          </ul>
        )}
        <dl className="mt-2 space-y-0.5">
          {c.linhas.map((l) => (
            <div key={l.rotulo} className="flex flex-wrap gap-x-1.5">
              <dt className="font-semibold">{l.rotulo}:</dt>
              <dd className="text-grafite/70">{l.valor}</dd>
            </div>
          ))}
        </dl>
      </details>
      {c.whatsapp ? (
        <a
          href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(texto)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha"
        >
          Confirmar no WhatsApp
        </a>
      ) : (
        <p className="mt-2 text-sm font-semibold text-red-700">Sem número de WhatsApp.</p>
      )}
    </>
  );
}

/** O que mudou em um anúncio que já está no ar. */
function Mudancas({ lista }: { lista: MudancaFila[] }) {
  if (!lista.length) return <p className="mt-2 text-sm">A mudança ficou igual ao que já está no ar. Pode aprovar.</p>;
  return (
    <dl className="mt-2 space-y-2 rounded-xl bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
      {lista.map((m) => (
        <div key={m.rotulo}>
          <dt className="font-bold">{m.rotulo}</dt>
          <dd className="whitespace-pre-line text-grafite/60"><span className="font-semibold">No ar:</span> {m.antes}</dd>
          <dd className="whitespace-pre-line"><span className="font-semibold">Vai ficar:</span> {m.depois}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Registro no conselho, certidões e palavras de atenção de um anúncio, com os botões de conferência. */
function Habilitacao({ h, conferir }: { h: HabilitacaoFila; conferir: (oQue: "registro" | "antecedentes") => void }) {
  const botao = "rounded-full bg-grafite px-3 py-1 text-xs font-bold text-limao";
  const palavras = h.atencao.filter((a) => a !== AVISO_LOCAL);
  if (!h.conselhos && !h.antecedentes && !h.atencao.length && !h.outros && !h.assistenteMei) return null;
  return (
    <div className="mt-2 space-y-1.5 rounded-xl bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
      {h.atencao.includes(AVISO_LOCAL) && <p><b>Localização não confirmada:</b> a internet mostrou outro estado e o GPS não confirmou. Pergunte se a pessoa atende mesmo no DF ou no Entorno.</p>}
      {palavras.length > 0 && <p><b>Atenção:</b> fala em {palavras.join(", ")}. Leia o anúncio com cuidado.</p>}
      {h.outros && <p><b>“Outros serviços”:</b> confira se não é profissão com registro ou proibida.</p>}
      {h.assistenteMei && <p><b>Ajuda com MEI</b> (disse que não é contador): confira se o texto não diz que é.</p>}
      {h.conselhos && (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <b>Registro ({h.conselhos.join(" ou ")}):</b> {h.registro ?? "não informado"}
          </span>
          {h.registroConferido ? (
            <span className="font-semibold text-verde">conferido ✓</span>
          ) : (
            h.registro && (
              <>
                {h.consultar && (
                  <a href={h.consultar} target="_blank" rel="noopener noreferrer" className="underline">consultar no conselho</a>
                )}
                <button type="button" onClick={() => conferir("registro")} className={botao}>Registro conferido</button>
              </>
            )
          )}
        </div>
      )}
      {h.antecedentes && (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <b>Antecedentes:</b>{" "}
            {h.antecedentesConferidos
              ? ""
              : h.certidaoPf || h.certidaoEstadual
                ? `PF ${h.certidaoPf ?? "—"} · Justiça estadual ${h.certidaoEstadual ?? "—"}`
                : "não mandou (peça pelo WhatsApp)"}
          </span>
          {h.antecedentesConferidos ? (
            <span className="font-semibold text-verde">conferidos ✓</span>
          ) : (
            <>
              <a href={LINK_VALIDAR_PF} target="_blank" rel="noopener noreferrer" className="underline">validar certidão da PF</a>
              <button type="button" onClick={() => conferir("antecedentes")} className={botao}>Antecedentes conferidos</button>
            </>
          )}
          <span className="w-full text-xs text-grafite/60">Também precisa da identidade conferida (nível 2). Os códigos são apagados ao conferir.</span>
        </div>
      )}
    </div>
  );
}
