"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nomeRegiao } from "@/lib/catalogo";
import { dias, type Dia } from "@/lib/dados";
import { EscolherRegioes } from "./EscolherRegioes";
import { OpcoesCategoria } from "./OpcoesCatalogo";
import { enviar } from "@/lib/enviar";
import type { PerfilSugerido } from "@/lib/estruturar";
import { ConfirmarTelefone } from "./ConfirmarTelefone";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloBotaoEscuro, estiloCampo } from "./ui";

type Etapa = "tipo" | "contar" | "revisar" | "contato" | "pronto";
type Tipo = "servicos" | "trabalho";

const passos: { id: Etapa; nome: string }[] = [
  { id: "tipo", nome: "Você" },
  { id: "contar", nome: "Conte" },
  { id: "revisar", nome: "Revise" },
  { id: "contato", nome: "Publique" },
];

// Tipos mínimos da API de reconhecimento de voz do navegador.
type Reconhecimento = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

/** Anúncio já publicado, para editar (vem de "Minha conta"). */
export type AnuncioEditavel = Omit<PerfilSugerido, "avisos" | "dias"> & { id: string; tipo: Tipo; dias: string[] };

export function CadastroProfissional({
  tipoInicial,
  inicial,
  editar,
  exigirCodigo = false,
}: {
  tipoInicial?: Tipo;
  inicial?: { nome: string; zap: string };
  editar?: AnuncioEditavel;
  /** Pede o código do WhatsApp antes de publicar (quando o envio automático está ligado). */
  exigirCodigo?: boolean;
}) {
  const [zapConfirmado, setZapConfirmado] = useState(false);
  const [etapa, setEtapa] = useState<Etapa>(editar ? "revisar" : tipoInicial ? "contar" : "tipo");
  const [tipo, setTipo] = useState<Tipo>(editar?.tipo ?? tipoInicial ?? "servicos");
  const isca = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [fonte, setFonte] = useState<"ia" | "local" | null>(null);
  const [perfil, setPerfil] = useState<PerfilSugerido | null>(
    editar ? { ...editar, dias: editar.dias as Dia[], avisos: [] } : null,
  );
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [zap, setZap] = useState(inicial?.zap ?? "");
  const [aceite, setAceite] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [salvoDeVerdade, setSalvoDeVerdade] = useState(false);
  const [perfilId, setPerfilId] = useState("");

  async function publicar() {
    if (!perfil) return;
    setPublicando(true);
    setErro("");
    const { avisos: _avisos, ...dados } = perfil;
    delete (dados as Partial<AnuncioEditavel>).id;
    delete (dados as Partial<AnuncioEditavel>).tipo;
    const r = await enviar<{ id: string }>("/api/perfis", {
      ...dados,
      nome: nome.trim(),
      telefone: zap,
      aceite,
      tipo,
      geradoPorIa: fonte === "ia",
      editarId: editar?.id,
      site: isca.current?.value,
    });
    setPublicando(false);
    if (!r.ok) return setErro(r.erro);
    setSalvoDeVerdade(r.dados.id !== "demo");
    setPerfilId(r.dados.id !== "demo" ? r.dados.id : "");
    setEtapa("pronto");
  }

  // Ditado por voz (quando o navegador permite).
  const [gravando, setGravando] = useState(false);
  const [vozDisponivel, setVozDisponivel] = useState(false);
  const rec = useRef<Reconhecimento | null>(null);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Reconhecimento; webkitSpeechRecognition?: new () => Reconhecimento };
    setVozDisponivel(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  function alternarVoz() {
    if (gravando) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Reconhecimento; webkitSpeechRecognition?: new () => Reconhecimento };
    const Classe = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Classe) return;
    const r = new Classe();
    r.lang = "pt-BR";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let novo = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) novo += e.results[i][0].transcript;
      if (novo) setTexto((t) => (t ? `${t} ${novo}` : novo).trim());
    };
    r.onend = () => setGravando(false);
    r.onerror = () => setGravando(false);
    rec.current = r;
    r.start();
    setGravando(true);
  }

  async function montar() {
    setErro("");
    setCarregando(true);
    try {
      const r = await fetch("/api/estruturar-perfil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const dados = (await r.json()) as { perfil?: PerfilSugerido; fonte?: "ia" | "local"; erro?: string };
      if (!r.ok || !dados.perfil) throw new Error(dados.erro ?? "Não deu para montar o perfil agora.");
      setPerfil(dados.perfil);
      setFonte(dados.fonte ?? null);
      setEtapa("revisar");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro inesperado.");
    } finally {
      setCarregando(false);
    }
  }

  const atualizar = (parcial: Partial<PerfilSugerido>) => setPerfil((p) => (p ? { ...p, ...parcial } : p));
  const alternar = <T,>(lista: T[], item: T) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);
  const zapValido = zap.replace(/\D/g, "").length >= 10;

  return (
    <div className="relative mx-auto max-w-2xl">
      <CampoIsca ref={isca} />
      {etapa !== "pronto" && (
        <ol className="mb-6 grid grid-cols-4 gap-2 text-center text-xs font-bold">
          {passos.map((p, i) => {
            const atual = passos.findIndex((x) => x.id === etapa);
            return (
              <li key={p.id}>
                <span className={`mb-1 block h-1.5 rounded-full ${i <= atual ? "bg-limao" : "bg-black/10"}`} />
                <span className={i <= atual ? "text-grafite" : "text-grafite/40"}>{p.nome}</span>
              </li>
            );
          })}
        </ol>
      )}

      {etapa === "tipo" && (
        <Cartao>
          <h2 className="text-xl font-extrabold">O que você quer fazer?</h2>
          <div className="mt-4 grid gap-3">
            {([
              ["servicos", "Ofereço meus serviços", "Diarista, eletricista, cuidador… Clientes te chamam no WhatsApp."],
              ["trabalho", "Procuro diárias e freelas", "Garçom, ajudante, auxiliar… Mostre que está disponível."],
            ] as const).map(([v, t, d]) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setTipo(v);
                  setEtapa("contar");
                }}
                className="rounded-2xl p-4 text-left ring-1 ring-black/10 transition hover:bg-limao/20 hover:ring-grafite"
              >
                <span className="block text-lg font-bold">{t}</span>
                <span className="text-sm text-grafite/60">{d}</span>
              </button>
            ))}
          </div>
        </Cartao>
      )}

      {etapa === "contar" && (
        <Cartao>
          <h2 className="text-xl font-extrabold">Conte, do seu jeito, o que você faz</h2>
          <p className="mt-1 text-grafite/60">
            Pode escrever ou falar. Diga o serviço, as cidades onde atende, os dias livres e quanto costuma cobrar. A gente organiza
            para você conferir.
          </p>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={7}
            className={`${estiloCampo} mt-4`}
            placeholder={
              tipo === "servicos"
                ? "Ex.: Sou diarista há 8 anos, faço faxina completa e passo roupa. Atendo em Águas Claras e Taguatinga, segunda, quarta e sexta. Cobro R$ 180 a diária."
                : "Ex.: Trabalho de garçom em festas e buffets. Tenho disponibilidade sexta e sábado à noite na Asa Norte e em Águas Claras. Cobro uns R$ 150 por evento."
            }
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {vozDisponivel && (
              <button type="button" onClick={alternarVoz} className={gravando ? estiloBotaoEscuro : estiloBotaoClaro}>
                <span aria-hidden="true">{gravando ? "■" : "🎙"}</span>
                {gravando ? "Parar de gravar" : "Falar em vez de escrever"}
              </button>
            )}
            <button type="button" onClick={montar} disabled={carregando || texto.trim().length < 15} className={estiloBotao}>
              {carregando ? "Montando seu perfil…" : "Montar meu perfil"}
            </button>
          </div>
          {erro && <p className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
          <p className="mt-4 text-xs text-grafite/50">
            A IA só organiza o que você disse. Ela não inventa curso, registro ou experiência, e nada é publicado sem você aprovar.
          </p>
        </Cartao>
      )}

      {etapa === "revisar" && perfil && (
        <Cartao>
          <h2 className="text-xl font-extrabold">{editar ? "Editar meu anúncio" : "Confira seu perfil"}</h2>
          <p className="mt-1 text-sm text-grafite/60">
            {editar
              ? "Mude o que quiser. Depois de salvar, o anúncio passa por uma revisão rápida antes de voltar para a busca."
              : `${fonte === "ia" ? "Montado pela IA a partir do que você contou." : "Organizado a partir do que você contou."} Mude o que quiser.`}
          </p>
          {perfil.avisos.length > 0 && (
            <ul className="mt-4 space-y-1 rounded-xl bg-limao/30 p-3 text-sm">
              {perfil.avisos.map((a) => (
                <li key={a}>• {a}</li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid gap-4">
            <label className="text-sm font-semibold">
              Nome que aparece no perfil
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Maria S." className={`${estiloCampo} mt-1`} />
              <span className="mt-1 block text-xs font-normal text-grafite/50">Pode ser só o primeiro nome e a inicial.</span>
            </label>
            <label className="text-sm font-semibold">
              Categoria
              <select value={perfil.categoria} onChange={(e) => atualizar({ categoria: e.target.value })} className={`${estiloCampo} mt-1`}>
                <OpcoesCategoria />
              </select>
            </label>
            <label className="text-sm font-semibold">
              Título
              <input value={perfil.titulo} onChange={(e) => atualizar({ titulo: e.target.value })} className={`${estiloCampo} mt-1`} />
            </label>
            <label className="text-sm font-semibold">
              Sobre você
              <textarea value={perfil.descricao} onChange={(e) => atualizar({ descricao: e.target.value })} rows={4} className={`${estiloCampo} mt-1`} />
            </label>
            <label className="text-sm font-semibold">
              Serviços <span className="font-normal text-grafite/50">(separe por vírgula)</span>
              <input
                value={perfil.servicos.join(", ")}
                onChange={(e) => atualizar({ servicos: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                className={`${estiloCampo} mt-1`}
              />
            </label>
            <fieldset>
              <legend className="text-sm font-semibold">Cidades onde atende</legend>
              <EscolherRegioes valor={perfil.regioes} mudar={(v) => atualizar({ regioes: v })} />
            </fieldset>
            <fieldset>
              <legend className="text-sm font-semibold">Dias disponíveis</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {dias.map((d) => (
                  <Chip key={d.slug} ativo={perfil.dias.includes(d.slug)} onClick={() => atualizar({ dias: alternar<Dia>(perfil.dias, d.slug) })}>
                    {d.curto}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="text-sm font-semibold">
                Preço de (R$)
                <input
                  inputMode="numeric"
                  value={perfil.precoMin ?? ""}
                  onChange={(e) => atualizar({ precoMin: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })}
                  className={`${estiloCampo} mt-1`}
                />
              </label>
              <label className="text-sm font-semibold">
                até (R$)
                <input
                  inputMode="numeric"
                  value={perfil.precoMax ?? ""}
                  onChange={(e) => atualizar({ precoMax: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })}
                  className={`${estiloCampo} mt-1`}
                />
              </label>
              <label className="col-span-2 text-sm font-semibold sm:col-span-1">
                Cobrança
                <select value={perfil.unidadePreco} onChange={(e) => atualizar({ unidadePreco: e.target.value })} className={`${estiloCampo} mt-1`}>
                  {["por diária", "por hora", "por visita", "por serviço", "por evento", "por plantão"].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {editar ? (
              <Link href="/conta" className={estiloBotaoClaro}>Cancelar</Link>
            ) : (
              <button type="button" onClick={() => setEtapa("contar")} className={estiloBotaoClaro}>Voltar</button>
            )}
            <button
              type="button"
              onClick={() => setEtapa("contato")}
              disabled={!nome.trim() || !perfil.regioes.length}
              className={estiloBotao}
            >
              Continuar
            </button>
          </div>
        </Cartao>
      )}

      {etapa === "contato" && (
        <Cartao>
          <h2 className="text-xl font-extrabold">Seu WhatsApp</h2>
          <p className="mt-1 text-grafite/60">
            É por ele que os clientes vão te chamar. Ele não aparece escrito no perfil: a pessoa toca no botão e abre a conversa.
          </p>
          <label className="mt-4 block text-sm font-semibold">
            Número com DDD
            <input
              inputMode="tel"
              value={zap}
              onChange={(e) => setZap(e.target.value)}
              placeholder="(61) 9 0000-0000"
              className={`${estiloCampo} mt-1`}
            />
          </label>
          {exigirCodigo && <ConfirmarTelefone telefone={zap} confirmado={zapConfirmado} onConfirmado={setZapConfirmado} />}
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-4 w-4 accent-grafite" />
            <span>
              Li e aceito os <Link href="/termos" className="underline" target="_blank">Termos de Uso</Link> e a{" "}
              <Link href="/privacidade" className="underline" target="_blank">Política de Privacidade</Link>. Entendo que o NaRota
              não intermedeia pagamentos e que eu combino preço e horário direto com quem me contratar.
            </span>
          </label>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={() => setEtapa("revisar")} className={estiloBotaoClaro}>Voltar</button>
            <button type="button" onClick={publicar} disabled={!zapValido || !aceite || publicando || (exigirCodigo && !zapConfirmado)} className={estiloBotao}>
              {publicando ? "Salvando…" : editar ? "Salvar alterações" : "Publicar meu perfil"}
            </button>
          </div>
          {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
          <p className="mt-4 text-xs text-grafite/50">
            {exigirCodigo
              ? "Com o número confirmado, seu perfil ganha o selo “Telefone confirmado”."
              : "Antes de publicar, a equipe pode chamar você nesse número para confirmar que é você mesmo."}
          </p>
        </Cartao>
      )}

      {etapa === "pronto" && perfil && (
        <Cartao className="text-center">
          <p className="text-5xl" aria-hidden="true">🎉</p>
          <h2 className="mt-2 text-2xl font-extrabold">{editar ? "Alterações enviadas" : "Perfil enviado"}, {nome.split(" ")[0]}!</h2>
          <p className="mx-auto mt-2 max-w-md text-grafite/70">
            {salvoDeVerdade
              ? "Recebemos seu perfil. Ele entra na busca depois de uma revisão rápida da equipe, e avisamos você pelo WhatsApp."
              : "Na versão de demonstração ele não é salvo. Na versão real, o perfil entra na busca depois de uma revisão rápida."}
          </p>
          <div className="mx-auto mt-6 max-w-md rounded-2xl bg-fundo p-4 text-left ring-1 ring-black/5">
            <p className="font-bold">{nome}</p>
            <p className="text-sm text-grafite/70">{perfil.titulo}</p>
            <p className="mt-1 text-sm">{perfil.regioes.map(nomeRegiao).join(", ")}</p>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href={perfilId ? `/destaque/pagar?plano=perfil_30d&perfil=${perfilId}` : "/destaque"} className={estiloBotao}>Aparecer em destaque</Link>
            <Link href={inicial ? "/conta" : "/"} className={estiloBotaoClaro}>{inicial ? "Ir para minha conta" : "Ir para o início"}</Link>
          </div>
        </Cartao>
      )}
    </div>
  );
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`rounded-full px-3 py-1.5 text-sm font-bold ring-1 transition ${
        ativo ? "bg-grafite text-limao ring-grafite" : "bg-white text-grafite ring-black/10 hover:ring-grafite"
      }`}
    >
      {children}
    </button>
  );
}
