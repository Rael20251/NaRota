"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nomeRegiao } from "@/lib/catalogo";
import { dias, faixaPreco, turnos, type Dia, type Turno } from "@/lib/dados";
import { categoriasOrdenadas, descricaoPadrao, filtrarProfissoes, servicosSugeridos, tituloPadrao } from "@/lib/servicos";
import { EscolherRegioes } from "./EscolherRegioes";
import { UsarLocalizacao } from "./UsarLocalizacao";
import { cnpjValido, cpfValido, formatarCnpj, formatarCpf } from "@/lib/documento";
import { UNIDADES_PRECO } from "@/lib/edicao";
import { enviar } from "@/lib/enviar";
import type { PerfilSugerido } from "@/lib/estruturar";
import type { SituacaoPublicacao } from "@/lib/repo";
import { ConfirmarTelefone } from "./ConfirmarTelefone";
import { Sucesso } from "./Sucesso";
import { IconeProfissao } from "./Profissao";
import { CampoIsca, Cartao, estiloBotao, estiloBotaoClaro, estiloCampo, Falta } from "./ui";
import {
  avisoDaProfissao, conselhos, conselhosExigidos, exigeAntecedentes, LINK_CERTIDAO_PF, LINK_CERTIDAO_TJ, REGISTRO_VALIDO, SERVICOS_ASSISTENTE_MEI,
  type Conselho,
} from "@/lib/regras";

type Etapa = "tipo" | "servico" | "onde" | "contato" | "pronto";
type Tipo = "servicos" | "trabalho";

const passos: { id: Etapa; nome: string }[] = [
  { id: "tipo", nome: "Você" },
  { id: "servico", nome: "Serviço" },
  { id: "onde", nome: "Onde e quando" },
  { id: "contato", nome: "Publique" },
];

/** Anúncio já publicado, para editar (vem de "Minha conta"). */
export type AnuncioEditavel = Omit<PerfilSugerido, "avisos" | "dias" | "turnos"> & { id: string; tipo: Tipo; dias: string[]; turnos?: string[] };

// Rascunho guardado no aparelho enquanto a pessoa entra na conta (vale 2 dias).
const CHAVE_RASCUNHO = "narota:rascunho-ofereco";
const VALIDADE_RASCUNHO = 2 * 24 * 60 * 60 * 1000;

const vazio: PerfilSugerido = {
  categoria: "",
  titulo: "",
  descricao: "",
  servicos: [],
  regioes: [],
  dias: [],
  turnos: [],
  precoMin: null,
  precoMax: null,
  unidadePreco: "por diária",
  avisos: [],
};

export function CadastroProfissional({
  tipoInicial,
  inicial,
  editar,
  exigirCodigo = false,
  entrarAntes,
  retomar = false,
  identificacaoAtual = null,
  sugestao,
}: {
  tipoInicial?: Tipo;
  inicial?: { nome: string; zap: string };
  editar?: AnuncioEditavel;
  /** Pede o código do WhatsApp antes de publicar (quando o envio automático está ligado). */
  exigirCodigo?: boolean;
  /** Sem conta: a pessoa preenche tudo e só entra no fim. Caminho para voltar depois de entrar. */
  entrarAntes?: string;
  /** Voltou do login: recupera o rascunho guardado e abre na etapa final. */
  retomar?: boolean;
  /** MEI ou CPF que a conta já informou (o CPF vem escondido). */
  identificacaoAtual?: IdentificacaoAtual;
  /** Cadastro assistido: o link já traz a profissão, a cidade e o nome. */
  sugestao?: { categoria?: string; regiao?: string; nome?: string };
}) {
  const [zapConfirmado, setZapConfirmado] = useState(false);
  /** O GPS do aparelho mostrou que a pessoa está no DF ou no Entorno. */
  const [gpsConfirmado, setGpsConfirmado] = useState(false);
  const [etapa, setEtapa] = useState<Etapa>(editar || tipoInicial || sugestao?.categoria ? "servico" : "tipo");
  const [tipo, setTipo] = useState<Tipo>(editar?.tipo ?? tipoInicial ?? "servicos");
  const isca = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState("");
  const [perfil, setPerfil] = useState<PerfilSugerido>(
    editar
      ? { ...editar, dias: editar.dias as Dia[], turnos: (editar.turnos ?? []) as Turno[], avisos: [] }
      : { ...vazio, categoria: sugestao?.categoria ?? "", regioes: sugestao?.regiao ? [sugestao.regiao] : [] },
  );
  // Texto livre só é usado se a pessoa escrever; senão montamos um a partir do que ela marcou.
  const [sobre, setSobre] = useState(editar?.descricao ?? "");
  const [outroServico, setOutroServico] = useState("");
  const [buscaProfissao, setBuscaProfissao] = useState("");
  const achadas = filtrarProfissoes(buscaProfissao);
  // A profissão já escolhida continua visível mesmo que não combine com o que foi escrito.
  // Veio de um convite com a profissão escolhida: mostra só ela (com "Trocar profissão"), sem a lista inteira.
  const [soEscolhida, setSoEscolhida] = useState(!!sugestao?.categoria && !editar);
  const profissoesFiltradas = soEscolhida && perfil.categoria && !buscaProfissao.trim()
    ? categoriasOrdenadas.filter((c) => c.slug === perfil.categoria)
    : achadas.some((c) => c.slug === perfil.categoria) || !perfil.categoria
      ? achadas
      : [...categoriasOrdenadas.filter((c) => c.slug === perfil.categoria), ...achadas];
  const [aCombinar, setACombinar] = useState(editar ? editar.precoMin == null : true);
  const [nome, setNome] = useState(inicial?.nome ?? sugestao?.nome ?? "");
  const [zap, setZap] = useState(inicial?.zap ?? "");
  const [aceite, setAceite] = useState(false);
  // Regras por profissão (src/lib/regras.ts): 18+, registro no conselho e certidões.
  const [maiorIdade, setMaiorIdade] = useState(false);
  const [assistenteMei, setAssistenteMei] = useState(false);
  const [conselho, setConselho] = useState<Conselho | "">("");
  const [registro, setRegistro] = useState("");
  const [uf, setUf] = useState("DF");
  const [certidaoPf, setCertidaoPf] = useState("");
  const [certidaoEstadual, setCertidaoEstadual] = useState("");
  const [publicando, setPublicando] = useState(false);
  const [salvoDeVerdade, setSalvoDeVerdade] = useState(false);
  const [situacao, setSituacao] = useState<SituacaoPublicacao>("em_revisao");
  const [perfilId, setPerfilId] = useState("");
  // Identificação opcional: "manter" = deixar como já está na conta.
  const [identModo, setIdentModo] = useState<"manter" | "nenhum" | "mei" | "cpf">(identificacaoAtual ? "manter" : "nenhum");
  const [docNumero, setDocNumero] = useState("");
  const docOk = identModo === "mei" ? cnpjValido(docNumero) : identModo === "cpf" ? cpfValido(docNumero) : true;
  const identificacao =
    identModo === "mei" || identModo === "cpf"
      ? { tipo: identModo, numero: docNumero }
      : identModo === "nenhum" && identificacaoAtual
        ? { tipo: "nenhum" as const }
        : undefined;

  // Ao voltar do login, recupera o que a pessoa já tinha marcado.
  useEffect(() => {
    if (!retomar || editar) return;
    try {
      const r = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? "null");
      if (!r || typeof r !== "object" || Date.now() - Number(r.em) > VALIDADE_RASCUNHO) return;
      if (r.tipo === "servicos" || r.tipo === "trabalho") setTipo(r.tipo);
      const p: PerfilSugerido = { ...vazio, ...r.perfil };
      setPerfil(p);
      setSobre(String(r.sobre ?? ""));
      setACombinar(r.aCombinar !== false);
      if (r.nome) setNome(String(r.nome));
      if (r.zap) setZap(String(r.zap));
      setAceite(r.aceite === true);
      setGpsConfirmado(r.gpsConfirmado === true);
      setMaiorIdade(r.maiorIdade === true);
      setAssistenteMei(r.assistenteMei === true);
      if (typeof r.conselho === "string") setConselho(r.conselho as Conselho);
      if (r.registro) setRegistro(String(r.registro).slice(0, 20));
      if (r.uf) setUf(String(r.uf).slice(0, 2));
      // O CPF não fica guardado no aparelho: só o tipo, para a pessoa digitar de novo.
      if (r.identModo === "mei" || r.identModo === "cpf") setIdentModo(r.identModo);
      if (r.identModo === "mei" && r.docNumero) setDocNumero(String(r.docNumero));
      setEtapa(p.categoria && p.regioes.length ? "contato" : "servico");
    } catch {
      // Sem acesso ao armazenamento do navegador: a pessoa preenche de novo.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function entrarEPublicar() {
    try {
      localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ tipo, perfil, sobre, aCombinar, nome, zap, aceite, gpsConfirmado, maiorIdade, assistenteMei, conselho, registro, uf, identModo, docNumero: identModo === "mei" ? docNumero : "", em: Date.now() }));
    } catch {
      // Segue para o login mesmo assim.
    }
    window.location.assign(`/entrar?proximo=${encodeURIComponent(entrarAntes ?? "/ofereco")}`);
  }

  const atualizar = (parcial: Partial<PerfilSugerido>) => setPerfil((p) => ({ ...p, ...parcial }));
  const alternar = <T,>(lista: T[], item: T) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);
  const zapValido = zap.replace(/\D/g, "").length >= 10;
  const sugeridos = servicosSugeridos[perfil.categoria] ?? [];
  // Serviços que a pessoa digitou e não estão na lista de sugestões.
  const proprios = perfil.servicos.filter((s) => !sugeridos.includes(s));

  const exigidos = conselhosExigidos({ categoria: perfil.categoria, servicos: perfil.servicos, texto: sobre, assistenteMei: perfil.categoria === "contador" && assistenteMei });
  const conselhoEscolhido = exigidos?.includes(conselho as Conselho) ? (conselho as Conselho) : exigidos?.[0];
  const registroOk = !exigidos || (REGISTRO_VALIDO.test(registro.trim()) && /^[A-Z]{2}$/.test(uf));
  const podePublicar = maiorIdade && registroOk;
  const habilitacao = {
    ...(exigidos && conselhoEscolhido ? { conselho: conselhoEscolhido, registro: registro.trim(), uf } : {}),
    assistenteMei: perfil.categoria === "contador" && assistenteMei,
    ...(exigeAntecedentes(perfil.categoria) ? { certidaoPf: certidaoPf.trim() || undefined, certidaoEstadual: certidaoEstadual.trim() || undefined } : {}),
  };
  const tituloMostrado = (t: string) => (perfil.categoria === "contador" && assistenteMei ? t.replace(/^Contador/, "Ajuda com MEI") : t);

  function adicionarServico() {
    const s = outroServico.trim().slice(0, 40);
    if (s && !perfil.servicos.includes(s) && perfil.servicos.length < 10) atualizar({ servicos: [...perfil.servicos, s] });
    setOutroServico("");
  }

  function montado(): PerfilSugerido {
    const descricao = sobre.trim().length >= 10 ? sobre.trim() : descricaoPadrao({ tipo, ...perfil });
    return {
      ...perfil,
      titulo: tituloMostrado(tituloPadrao(perfil.categoria, perfil.servicos)),
      descricao,
      precoMin: aCombinar ? null : perfil.precoMin,
      precoMax: aCombinar ? null : perfil.precoMax,
    };
  }

  async function publicar() {
    setPublicando(true);
    setErro("");
    const final = montado();
    setPerfil(final);
    const { avisos: _avisos, ...dados } = final;
    delete (dados as Partial<AnuncioEditavel>).id;
    delete (dados as Partial<AnuncioEditavel>).tipo;
    const r = await enviar<{ id: string; situacao?: SituacaoPublicacao }>("/api/perfis", {
      ...dados,
      nome: nome.trim(),
      telefone: zap,
      aceite,
      tipo,
      geradoPorIa: false,
      editarId: editar?.id,
      site: isca.current?.value,
      identificacao,
      maiorIdade,
      habilitacao,
      local: gpsConfirmado ? "gps" : "cidade",
    });
    setPublicando(false);
    if (!r.ok) return setErro(r.erro);
    try {
      localStorage.removeItem(CHAVE_RASCUNHO);
    } catch {
      // nada a limpar
    }
    setSalvoDeVerdade(r.dados.id !== "demo");
    setPerfilId(r.dados.id !== "demo" ? r.dados.id : "");
    setSituacao(r.dados.situacao ?? "em_revisao");
    setEtapa("pronto");
  }

  const precoOk = aCombinar || perfil.precoMin != null;

  return (
    <div className="relative ">
      <CampoIsca ref={isca} />
      {etapa !== "pronto" && (
        <ol className="mb-6 grid grid-cols-4 gap-2 text-center text-xs font-bold">
          {passos.map((p, i) => {
            const atual = passos.findIndex((x) => x.id === etapa);
            return (
              <li key={p.id}>
                <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-linha">
                  <span className={`block h-full rounded-full bg-limao transition-[width] duration-500 ease-mola ${i <= atual ? "w-full" : "w-0"}`} />
                </span>
                <span className={i <= atual ? "text-grafite" : "text-grafite/60"}>{p.nome}</span>
              </li>
            );
          })}
        </ol>
      )}

      {etapa === "tipo" && (
        <Cartao>
          <h2 className="titulo-cartao">O que você quer fazer?</h2>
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
                  setEtapa("servico");
                }}
                className="rounded-2xl p-4 text-left ring-1 ring-linha transition hover:bg-limao/20 hover:ring-grafite"
              >
                <span className="block text-lg font-bold">{t}</span>
                <span className="text-sm text-grafite/60">{d}</span>
              </button>
            ))}
          </div>
        </Cartao>
      )}

      {etapa === "servico" && (
        <Cartao>
          <h2 className="titulo-cartao">{tipo === "servicos" ? "Qual é o seu trabalho?" : "Em que você quer trabalhar?"}</h2>
          <p className="mt-1 text-grafite/60">Escreva ou toque na sua profissão.</p>
          <input
            type="search"
            value={buscaProfissao}
            onChange={(e) => setBuscaProfissao(e.target.value)}
            placeholder="Digite sua profissão: diarista, pintor…"
            aria-label="Digite sua profissão"
            className={`${estiloCampo} mt-4`}
          />
          {buscaProfissao.trim() && achadas.length === 1 && (
            <p className="mt-2 text-sm text-grafite/60">Não achamos “{buscaProfissao.trim()}”. Toque em Outros serviços e escreva o que você faz.</p>
          )}
          <div data-holofote className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {profissoesFiltradas.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={perfil.categoria === c.slug}
                onClick={() => atualizar({ categoria: c.slug, servicos: perfil.categoria === c.slug ? perfil.servicos : [] })}
                className={`cartao-profissao toque relative flex items-center gap-3 rounded-2xl p-2 pr-4 text-left text-sm font-bold ring-1 transition-[background-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-flutua ${
                  perfil.categoria === c.slug ? "bg-limao-claro text-grafite ring-2 ring-limao-escuro" : "bg-white ring-linha"
                }`}
              >
                <IconeProfissao slug={c.slug} tamanho="sm" />
                {c.nome}
              </button>
            ))}
          </div>
          {soEscolhida && perfil.categoria && !buscaProfissao.trim() && (
            <button type="button" onClick={() => setSoEscolhida(false)} className="mt-2 text-sm font-semibold underline underline-offset-4">
              Trocar profissão
            </button>
          )}

          {perfil.categoria && avisoDaProfissao(perfil.categoria) && (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm ring-1 ring-amber-200">{avisoDaProfissao(perfil.categoria)}</p>
          )}
          {perfil.categoria && (
            <fieldset className="mt-6">
              <legend className="text-sm font-semibold">O que você faz? <span className="font-normal text-grafite/60">(marque quantos quiser)</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[...sugeridos, ...proprios].map((s) => (
                  <Chip key={s} ativo={perfil.servicos.includes(s)} onClick={() => atualizar({ servicos: alternar(perfil.servicos, s).slice(0, 10) })}>
                    {s}
                  </Chip>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={outroServico}
                  onChange={(e) => setOutroServico(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      adicionarServico();
                    }
                  }}
                  maxLength={40}
                  placeholder={sugeridos.length ? "Outro serviço (opcional)" : "Escreva o que você faz"}
                  aria-label="Outro serviço"
                  className={estiloCampo}
                />
                <button type="button" onClick={adicionarServico} disabled={!outroServico.trim()} className={estiloBotaoClaro}>
                  Adicionar
                </button>
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {editar ? (
              <Link href="/conta" className={estiloBotaoClaro}>Cancelar</Link>
            ) : (
              <button type="button" onClick={() => setEtapa("tipo")} className={estiloBotaoClaro}>Voltar</button>
            )}
            <button
              type="button"
              onClick={() => setEtapa("onde")}
              disabled={!perfil.categoria || (perfil.categoria === "outros" && !perfil.servicos.length)}
              className={estiloBotao}
            >
              Continuar
            </button>
          </div>
          {perfil.categoria === "outros" && !perfil.servicos.length && (
            <p className="mt-3 text-sm text-grafite/60">Escreva o que você faz e toque em Adicionar.</p>
          )}
        </Cartao>
      )}

      {etapa === "onde" && (
        <Cartao>
          <h2 className="titulo-cartao">Onde e quando você atende?</h2>
          <div className="mt-4 grid gap-6">
            <fieldset>
              <legend className="text-sm font-semibold">Cidades <span className="font-normal text-grafite/60">(pelo menos uma)</span></legend>
              <UsarLocalizacao
                aoAchar={(slug) => {
                  setGpsConfirmado(true);
                  setPerfil((p) => (p.regioes.includes(slug) || p.regioes.length >= 15 ? p : { ...p, regioes: [...p.regioes, slug] }));
                }}
              />
              <EscolherRegioes valor={perfil.regioes} mudar={(v) => atualizar({ regioes: v })} />
            </fieldset>
            <fieldset>
              <legend className="text-sm font-semibold">Dias que você pode</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {dias.map((d) => (
                  <Chip key={d.slug} ativo={perfil.dias.includes(d.slug)} onClick={() => atualizar({ dias: alternar<Dia>(perfil.dias, d.slug) })}>
                    {d.curto}
                  </Chip>
                ))}
                <Chip
                  ativo={perfil.dias.length === 7}
                  onClick={() => atualizar({ dias: perfil.dias.length === 7 ? [] : dias.map((d) => d.slug) })}
                >
                  Todos os dias
                </Chip>
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-semibold">Em que turnos? <span className="font-normal text-grafite/60">(pode marcar mais de um)</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {turnos.map((t) => (
                  <Chip key={t.slug} ativo={!!perfil.turnos?.includes(t.slug)} onClick={() => atualizar({ turnos: alternar<Turno>(perfil.turnos ?? [], t.slug) })}>
                    {t.nome}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-semibold">Quanto você cobra?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <Chip ativo={aCombinar} onClick={() => setACombinar(true)}>A combinar</Chip>
                <Chip ativo={!aCombinar} onClick={() => setACombinar(false)}>Quero informar o valor</Chip>
              </div>
              {!aCombinar && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <label className="text-sm font-semibold">
                    A partir de (R$)
                    <input
                      inputMode="numeric"
                      value={perfil.precoMin ?? ""}
                      onChange={(e) => atualizar({ precoMin: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })}
                      placeholder="150"
                      className={`${estiloCampo} mt-1`}
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Até (R$) <span className="font-normal text-grafite/60">opcional</span>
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
                      {(UNIDADES_PRECO.includes(perfil.unidadePreco) ? UNIDADES_PRECO : [perfil.unidadePreco, ...UNIDADES_PRECO]).map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </fieldset>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={() => setEtapa("servico")} className={estiloBotaoClaro}>Voltar</button>
            <button type="button" onClick={() => setEtapa("contato")} disabled={!perfil.regioes.length || !precoOk} className={estiloBotao}>
              Continuar
            </button>
          </div>
          {!perfil.regioes.length && <p className="mt-3 text-sm text-grafite/60">Escolha pelo menos uma cidade para continuar.</p>}
        </Cartao>
      )}

      {etapa === "contato" && (
        <Cartao>
          <h2 className="titulo-cartao">Seu nome e WhatsApp</h2>
          <label className="mt-4 block text-sm font-semibold">
            Nome que aparece no anúncio
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Maria S." maxLength={60} className={`${estiloCampo} mt-1`} />
            <span className="mt-1 block text-xs font-normal text-grafite/60">Pode ser só o primeiro nome e a inicial.</span>
          </label>
          <label className="mt-4 block text-sm font-semibold">
            WhatsApp com DDD
            <span className="block text-xs font-normal text-grafite/60">
              É por ele que os clientes vão te chamar. O número não aparece escrito: a pessoa toca no botão e abre a conversa.
            </span>
            <input
              inputMode="tel"
              value={zap}
              onChange={(e) => setZap(e.target.value)}
              placeholder="(61) 9 0000-0000"
              className={`${estiloCampo} mt-1`}
            />
          </label>
          {exigirCodigo && !entrarAntes && <ConfirmarTelefone telefone={zap} confirmado={zapConfirmado} onConfirmado={setZapConfirmado} />}
          <Identificacao atual={identificacaoAtual} modo={identModo} mudarModo={(m) => { setIdentModo(m); setDocNumero(""); }} numero={docNumero} mudarNumero={setDocNumero} ok={docOk} />
          <RegrasDaProfissao
            categoria={perfil.categoria}
            exigidos={exigidos}
            conselho={conselhoEscolhido}
            mudarConselho={setConselho}
            registro={registro}
            mudarRegistro={setRegistro}
            uf={uf}
            mudarUf={setUf}
            assistenteMei={assistenteMei}
            mudarAssistenteMei={(v) => {
              setAssistenteMei(v);
              if (v) atualizar({ servicos: perfil.servicos.filter((x) => SERVICOS_ASSISTENTE_MEI.includes(x)) });
            }}
            certidaoPf={certidaoPf}
            mudarCertidaoPf={setCertidaoPf}
            certidaoEstadual={certidaoEstadual}
            mudarCertidaoEstadual={setCertidaoEstadual}
          />
          <label className="mt-4 block text-sm font-semibold">
            Quer contar algo sobre você? <span className="font-normal text-grafite/60">(opcional)</span>
            <textarea
              value={sobre}
              onChange={(e) => setSobre(e.target.value)}
              rows={3}
              maxLength={1200}
              placeholder={descricaoPadrao({ tipo, ...perfil })}
              className={`${estiloCampo} mt-1`}
            />
            <span className="mt-1 block text-xs font-normal text-grafite/60">Se deixar em branco, usamos o texto de exemplo acima.</span>
          </label>
          <div className="mt-4 rounded-2xl bg-nevoa p-4 text-sm ring-1 ring-linha">
            <p className="text-xs font-bold uppercase tracking-wide text-grafite/60">Como vai aparecer</p>
            <p className="mt-1 font-bold">{nome.trim() || "Seu nome"}</p>
            <p className="text-grafite/70">{tituloMostrado(tituloPadrao(perfil.categoria, perfil.servicos))}</p>
            <p className="mt-1">{perfil.regioes.map(nomeRegiao).join(", ")}</p>
            <p className="mt-1 text-grafite/70">{faixaPreco({ precoMin: aCombinar ? undefined : (perfil.precoMin ?? undefined), precoMax: perfil.precoMax ?? undefined, unidadePreco: perfil.unidadePreco })}</p>
            {identModo === "mei" && cnpjValido(docNumero) && <p className="mt-1 text-xs font-semibold text-verde">MEI · CNPJ {formatarCnpj(docNumero)}</p>}
            {identModo === "manter" && identificacaoAtual?.tipo === "mei" && <p className="mt-1 text-xs font-semibold text-verde">MEI · CNPJ {formatarCnpj(identificacaoAtual.cnpj)}</p>}
            {(identModo === "cpf" || (identModo === "manter" && identificacaoAtual?.tipo === "cpf")) && <p className="mt-1 text-xs font-semibold text-verde">CPF informado à equipe (o número não aparece)</p>}
          </div>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={maiorIdade} onChange={(e) => setMaiorIdade(e.target.checked)} className="mt-1 h-4 w-4 accent-grafite" />
            <span>Tenho 18 anos ou mais e tenho os registros e licenças que a minha profissão exige.</span>
          </label>
          <label className="mt-3 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-4 w-4 accent-grafite" />
            <span>
              Li e aceito os <Link href="/termos" className="underline" target="_blank">Termos de Uso</Link> e a{" "}
              <Link href="/privacidade" className="underline" target="_blank">Política de Privacidade</Link>. Entendo que o NaRota
              não intermedeia pagamentos e que eu combino preço e horário direto com quem me contratar.
            </span>
          </label>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={() => setEtapa("onde")} className={estiloBotaoClaro}>Voltar</button>
            {entrarAntes ? (
              <button type="button" onClick={entrarEPublicar} disabled={nome.trim().length < 2 || !zapValido || !aceite || !docOk || !podePublicar} className={estiloBotao}>
                Entrar e publicar
              </button>
            ) : (
              <button type="button" onClick={publicar} disabled={nome.trim().length < 2 || !zapValido || !aceite || !docOk || !podePublicar || publicando || (exigirCodigo && !zapConfirmado)} className={estiloBotao}>
                {publicando ? "Salvando…" : editar ? "Salvar alterações" : "Publicar meu perfil"}
              </button>
            )}
          </div>
          <Falta itens={[nome.trim().length < 2 && "seu nome", !zapValido && "WhatsApp com DDD", exigirCodigo && !entrarAntes && zapValido && !zapConfirmado && "confirmar o WhatsApp", !docOk && "conferir o MEI ou CPF", !maiorIdade && "marcar que tem 18 anos ou mais", !registroOk && "número do registro e UF", !aceite && "aceitar os Termos"]} />
          {entrarAntes && (
            <p className="mt-3 rounded-xl bg-limao-claro p-3 text-sm">
              Falta só entrar, sem senha: com o Google ou com um código no seu e-mail. Tudo o que você marcou fica guardado, e depois é só tocar em
              Publicar.
            </p>
          )}
          {erro && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{erro}</p>}
          <p className="mt-4 text-xs text-grafite/60">
            {exigirCodigo
              ? "Com o número confirmado, seu perfil ganha o selo “Telefone confirmado”."
              : "Antes de publicar, a equipe pode chamar você nesse número para confirmar que é você mesmo."}
          </p>
        </Cartao>
      )}

      {etapa === "pronto" && (
        <Cartao className="text-center">
          <Sucesso />
          <h2 className="mt-2 titulo-destaque">{situacao === "no_ar" ? "Anúncio atualizado" : editar ? "Alterações enviadas" : "Perfil enviado"}, {nome.split(" ")[0]}!</h2>
          <p className="mx-auto mt-2 max-w-md text-grafite/70">
            {salvoDeVerdade
              ? situacao === "no_ar"
                ? "A mudança já está no ar. Seu anúncio não saiu da busca."
                : situacao === "mudanca_em_revisao"
                  ? "Seu anúncio continua no ar como estava. O texto novo entra depois de uma revisão rápida da equipe, e avisamos você por e-mail. Preço, dias e turnos já mudaram."
                  : "Recebemos seu perfil. Ele entra na busca depois de uma revisão rápida da equipe, e avisamos você por e-mail. A equipe também pode te chamar no WhatsApp."
              : "Na versão de demonstração ele não é salvo. Na versão real, o perfil entra na busca depois de uma revisão rápida."}
          </p>
          <div className="mx-auto mt-6 max-w-md rounded-2xl bg-nevoa p-4 text-left ring-1 ring-linha">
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

export type IdentificacaoAtual = { tipo: "mei"; cnpj: string } | { tipo: "cpf"; cpfMascarado: string } | null;

/** MEI ou CPF, opcional. O CNPJ do MEI aparece no perfil; o CPF fica só com a equipe. */
function Identificacao({
  atual,
  modo,
  mudarModo,
  numero,
  mudarNumero,
  ok,
}: {
  atual: IdentificacaoAtual;
  modo: "manter" | "nenhum" | "mei" | "cpf";
  mudarModo: (m: "manter" | "nenhum" | "mei" | "cpf") => void;
  numero: string;
  mudarNumero: (v: string) => void;
  ok: boolean;
}) {
  const digitos = numero.replace(/\D/g, "").length;
  const completo = modo === "mei" ? digitos === 14 : digitos === 11;
  return (
    <fieldset className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-linha">
      <legend className="sr-only">Identificação</legend>
      <p className="text-sm font-semibold">
        Quer se identificar? <span className="font-normal text-grafite/60">(opcional, passa mais confiança)</span>
      </p>
      {modo === "manter" && atual ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-limao-claro px-3 py-1.5 font-semibold text-verde">
            {atual.tipo === "mei" ? `MEI · CNPJ ${formatarCnpj(atual.cnpj)}` : `CPF ${atual.cpfMascarado}`}
          </span>
          <button type="button" onClick={() => mudarModo(atual.tipo)} className="font-semibold underline underline-offset-4">Trocar</button>
          <button type="button" onClick={() => mudarModo("nenhum")} className="text-grafite/60 underline underline-offset-4">Tirar</button>
        </div>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip ativo={modo === "nenhum"} onClick={() => mudarModo("nenhum")}>Agora não</Chip>
            <Chip ativo={modo === "mei"} onClick={() => mudarModo("mei")}>Tenho MEI</Chip>
            <Chip ativo={modo === "cpf"} onClick={() => mudarModo("cpf")}>Pelo CPF</Chip>
          </div>
          {(modo === "mei" || modo === "cpf") && (
            <label className="mt-3 block text-sm font-semibold">
              {modo === "mei" ? "CNPJ do seu MEI" : "Seu CPF"}
              <input
                inputMode="numeric"
                autoComplete="off"
                value={numero}
                onChange={(e) => mudarNumero(modo === "mei" ? formatarCnpj(e.target.value) : formatarCpf(e.target.value))}
                placeholder={modo === "mei" ? "00.000.000/0001-00" : "000.000.000-00"}
                aria-invalid={completo && !ok}
                className={`${estiloCampo} mt-1`}
              />
              {completo && !ok && <span role="alert" className="mt-1 block text-xs font-semibold text-red-700">Algum número está errado. Confira e digite de novo.</span>}
              <span className="mt-1 block text-xs font-normal text-grafite/60">
                {modo === "mei"
                  ? "O CNPJ do MEI é público e aparece no seu perfil. Conferimos na Receita Federal se ele está ativo. Quem contrata ganha mais segurança."
                  : "Seu CPF nunca aparece no site. Só a equipe do NaRota vê, para conferir com seu documento. No perfil aparece só “CPF informado”."}
              </span>
            </label>
          )}
        </>
      )}
    </fieldset>
  );
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`toque rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-colors ${
        ativo ? "bg-limao-claro text-grafite ring-2 ring-limao-escuro" : "bg-white text-grafite ring-linha hover:ring-grafite/40"
      }`}
    >
      {children}
    </button>
  );
}

/** Registro no conselho (contador, saúde, enfermagem), "só ajudo com MEI" e certidões (cuidador e babá). */
function RegrasDaProfissao(p: {
  categoria: string;
  exigidos: Conselho[] | null;
  conselho?: Conselho;
  mudarConselho: (c: Conselho) => void;
  registro: string;
  mudarRegistro: (v: string) => void;
  uf: string;
  mudarUf: (v: string) => void;
  assistenteMei: boolean;
  mudarAssistenteMei: (v: boolean) => void;
  certidaoPf: string;
  mudarCertidaoPf: (v: string) => void;
  certidaoEstadual: string;
  mudarCertidaoEstadual: (v: string) => void;
}) {
  const antecedentes = exigeAntecedentes(p.categoria);
  if (!p.exigidos && !antecedentes && p.categoria !== "contador") return null;
  return (
    <fieldset className="mt-4 space-y-3 rounded-2xl bg-white p-4 ring-1 ring-linha">
      <legend className="sr-only">Regras da sua profissão</legend>
      <p className="text-sm font-semibold">Regras da sua profissão</p>
      {p.categoria === "contador" && (
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={p.assistenteMei} onChange={(e) => p.mudarAssistenteMei(e.target.checked)} className="mt-1 h-4 w-4 accent-grafite" />
          <span>
            Não sou contador(a): só ajudo com MEI ({SERVICOS_ASSISTENTE_MEI.join(", ").toLowerCase()}). Meu anúncio vai aparecer como “Ajuda com MEI”.
          </span>
        </label>
      )}
      {p.exigidos && (
        <div className="text-sm">
          <p className="text-grafite/70">
            Para publicar, informe seu registro. A equipe confere no site do conselho e seu perfil ganha a marca “Registro conferido”.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.exigidos.length > 1 && (
              <select
                value={p.conselho}
                onChange={(e) => p.mudarConselho(e.target.value as Conselho)}
                aria-label="Conselho"
                className={`${estiloCampo} w-auto`}
              >
                {p.exigidos.map((c) => (
                  <option key={c} value={c}>{c} ({conselhos[c].profissao})</option>
                ))}
              </select>
            )}
            <input
              value={p.registro}
              onChange={(e) => p.mudarRegistro(e.target.value.slice(0, 20))}
              placeholder={`Número no ${p.conselho ?? p.exigidos[0]}`}
              aria-label={`Número do registro no ${p.conselho ?? p.exigidos[0]}`}
              className={`${estiloCampo} w-44`}
            />
            <select value={p.uf} onChange={(e) => p.mudarUf(e.target.value)} aria-label="Estado do registro" className={`${estiloCampo} w-auto`}>
              {["DF", "GO", "MG", "BA", "SP", "RJ", "TO", "MT", "MS", "PR", "SC", "RS", "ES", "PE", "CE", "MA", "PI", "PB", "RN", "AL", "SE", "PA", "AM", "AP", "RR", "RO", "AC"].map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      {antecedentes && (
        <div className="text-sm">
          <p className="text-grafite/70">
            Quem cuida de crianças ou idosos só vai ao ar com a <b>certidão de antecedentes</b> e a <b>identidade conferida</b> (em “Minha conta”, depois de publicar).
            As certidões são grátis pela internet. Cole o código de validação de cada uma; ele é apagado depois da conferência.
          </p>
          <label className="mt-2 block font-semibold">
            Certidão da Polícia Federal{" "}
            <a href={LINK_CERTIDAO_PF} target="_blank" rel="noopener noreferrer" className="font-normal underline">(emitir)</a>
            <input value={p.certidaoPf} onChange={(e) => p.mudarCertidaoPf(e.target.value.slice(0, 60))} placeholder="Código de validação" className={`${estiloCampo} mt-1`} />
          </label>
          <label className="mt-2 block font-semibold">
            Certidão criminal do TJDFT (ou do TJGO, se mora em Goiás){" "}
            <a href={LINK_CERTIDAO_TJ} target="_blank" rel="noopener noreferrer" className="font-normal underline">(como emitir)</a>
            <input value={p.certidaoEstadual} onChange={(e) => p.mudarCertidaoEstadual(e.target.value.slice(0, 60))} placeholder="Código de validação" className={`${estiloCampo} mt-1`} />
          </label>
          <p className="mt-1 text-xs text-grafite/60">Se preferir, publique agora e mande as certidões depois pelo WhatsApp da equipe.</p>
        </div>
      )}
    </fieldset>
  );
}
