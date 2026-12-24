"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Store } from "lucide-react";
import { nomeRegiao } from "@/lib/catalogo";
import { enviar } from "@/lib/enviar";
import { nomeRamo, OFERTA_LOJA, ramos, reaisLoja, urlLogoLoja } from "@/lib/lojas";
import type { LojaAdmin } from "@/lib/lojasBanco";
import { reduzirImagem } from "@/lib/reduzirImagem";
import { formatarTelefone } from "@/lib/telefone";
import { EscolherRegioes } from "./EscolherRegioes";
import { Avatar, Cartao, Etiqueta, estiloBotaoClaro, estiloBotaoEscuro, estiloCampo } from "./ui";

const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const diasAte = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
const GRUPOS = [
  { status: "interesse", titulo: "Querem ser parceiras" },
  { status: "ativa", titulo: "Ativas" },
  { status: "pausada", titulo: "Pausadas" },
  { status: "encerrada", titulo: "Encerradas" },
] as const;

/** Lojas parceiras: quem se interessou, quem está no ar, e o cadastro de cada uma. */
export function LojasAdmin({ lojas, site }: { lojas: LojaAdmin[]; site: string }) {
  const [nova, setNova] = useState(false);
  return (
    <Cartao>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 titulo-cartao"><Store aria-hidden="true" className="h-5 w-5" /> Lojas parceiras</h2>
          <p className="mt-1 text-sm text-grafite/60">
            Para colocar no ar: complete o cadastro, toque em Ativar (começa o mês grátis) e mande o painel para a loja.
          </p>
        </div>
        {!nova && <button type="button" onClick={() => setNova(true)} className={estiloBotaoClaro}>Nova loja</button>}
      </div>
      {lojas.length > 0 && <Resumo lojas={lojas} />}
      {nova && <FormLoja fechar={() => setNova(false)} />}
      {!lojas.length && !nova && <p className="mt-4 rounded-2xl bg-nevoa p-4 text-sm text-grafite/70">Nenhuma loja ainda. Mande {site}/lojas para as lojas da região.</p>}
      {GRUPOS.map((g) => {
        const daqui = lojas.filter((l) => l.status === g.status);
        if (!daqui.length) return null;
        return (
          <section key={g.status} className="mt-6">
            <h3 className="sobretitulo">{g.titulo} ({daqui.length})</h3>
            <ul className="mt-2 space-y-3">{daqui.map((l) => <Linha key={l.id} l={l} site={site} />)}</ul>
          </section>
        );
      })}
    </Cartao>
  );
}

/** Quatro números que dizem o que fazer hoje. */
function Resumo({ lojas }: { lojas: LojaAdmin[] }) {
  const noAr = lojas.filter((l) => l.status === "ativa" && l.ativaAte && diasAte(l.ativaAte) > 0);
  const itens = [
    { n: String(lojas.filter((l) => l.status === "interesse").length), t: "esperando você chamar" },
    { n: String(noAr.length), t: "no ar agora" },
    { n: String(noAr.filter((l) => diasAte(l.ativaAte!) <= 7).length), t: "vencem em 7 dias" },
    { n: reaisLoja(noAr.reduce((s, l) => s + l.precoCentavos, 0)), t: "por mês, se todas renovarem" },
  ];
  return (
    <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {itens.map((i) => (
        <div key={i.t} className="flex flex-col-reverse justify-end rounded-2xl bg-nevoa p-3">
          <dt className="mt-1 text-xs font-semibold leading-snug text-grafite/60">{i.t}</dt>
          <dd className="font-titulo text-2xl font-extrabold leading-none tabular-nums">{i.n}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Quanto falta do mês da loja. Fica âmbar na última semana, que é a hora de lembrar do Pix. */
function Prazo({ ate }: { ate: string }) {
  const d = Math.max(0, diasAte(ate));
  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-linha" aria-hidden="true">
        <div className={`h-full rounded-full ${d <= 7 ? "bg-amber-400" : "bg-limao"}`} style={{ width: `${Math.min(100, (d / 30) * 100)}%` }} />
      </div>
      <span className="text-xs font-bold tabular-nums">{d === 0 ? "venceu" : d === 1 ? "falta 1 dia" : `faltam ${d} dias`}</span>
    </div>
  );
}

function Linha({ l, site }: { l: LojaAdmin; site: string }) {
  const router = useRouter();
  const [editar, setEditar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const arquivo = useRef<HTMLInputElement>(null);
  const vencida = !!l.ativaAte && new Date(l.ativaAte) <= new Date();
  const painel = `${site}/parceiro/${l.token}`;
  const quem = (l.responsavel ?? l.nome).split(" ")[0];
  const msg =
    l.status === "interesse"
      ? `Oi, ${quem}! Aqui é do NaRota. Vi que a ${l.nome} quer ser loja parceira. O primeiro mês é grátis. Para montar a página, me manda o endereço, o logo, uma frase sobre a loja e uma oferta para os profissionais?`
      : `Oi, ${quem}! Este é o painel da ${l.nome} no NaRota, com os números, o cartaz e o pagamento: ${painel} (o link é só seu)`;

  async function status(novo: "ativa" | "pausada" | "encerrada") {
    setOcupado(true);
    setErro("");
    const r = await enviar("/api/admin/lojas", { acao: "status", id: l.id, status: novo });
    setOcupado(false);
    if (!r.ok) return setErro(r.erro);
    router.refresh();
  }

  async function logo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setOcupado(true);
    setErro("");
    try {
      const corpo = new FormData();
      corpo.append("id", l.id);
      corpo.append("logo", await reduzirImagem(f, 512, 480 * 1024), "logo.jpg");
      const r = await fetch("/api/admin/lojas/logo", { method: "POST", body: corpo });
      if (!r.ok) setErro(((await r.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não deu para enviar o logo.");
      else router.refresh();
    } catch {
      setErro("Não deu para usar esta imagem. Tente outra.");
    }
    setOcupado(false);
  }

  if (editar) return <li><FormLoja loja={l} fechar={() => setEditar(false)} /></li>;
  const botao = "rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha disabled:opacity-50";
  return (
    <li className="rounded-3xl bg-nevoa p-4">
      <div className="flex gap-3">
        <Avatar nome={l.nome} foto={urlLogoLoja(l.logo) ?? undefined} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-bold">
            {l.nome} {l.status === "ativa" && vencida && <Etiqueta escura>Venceu</Etiqueta>}
          </p>
          <p className="text-sm text-grafite/70">{nomeRamo(l.ramo)} · {l.regioes.map(nomeRegiao).join(", ")}</p>
          <p className="text-sm text-grafite/70">
            {l.responsavel ? `${l.responsavel} · ` : ""}{formatarTelefone(l.telefone)}
            {l.origem ? ` · veio de ${l.origem}` : ""}
          </p>
          <p className="text-sm text-grafite/70">
            {l.ativaAte ? `${vencida ? "Saiu do ar em" : "No ar até"} ${dia(l.ativaAte)}` : `Pediu em ${dia(l.em)}`} · {reaisLoja(l.precoCentavos)} por mês
          </p>
        </div>
      </div>
      {l.status === "ativa" && l.ativaAte && <Prazo ate={l.ativaAte} />}
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`https://wa.me/${l.telefone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="w-full rounded-full bg-limao px-4 py-2.5 text-center text-sm font-bold sm:w-auto sm:py-2">
          {l.status === "interesse" ? "Chamar no WhatsApp" : "Mandar o painel"}
        </a>
        <button type="button" onClick={() => setEditar(true)} className={botao}>Editar</button>
        <input ref={arquivo} type="file" accept="image/*" hidden onChange={logo} />
        <button type="button" disabled={ocupado} onClick={() => arquivo.current?.click()} className={botao}>{l.logo ? "Trocar logo" : "Pôr logo"}</button>
        {l.slug && <a href={painel} target="_blank" rel="noopener noreferrer" className={botao}>Ver painel</a>}
        {l.status !== "ativa" && <button type="button" disabled={ocupado} onClick={() => status("ativa")} className={botao}>Ativar</button>}
        {l.status === "ativa" && <button type="button" disabled={ocupado} onClick={() => status("pausada")} className={botao}>Pausar</button>}
        {l.status !== "encerrada" && <button type="button" disabled={ocupado} onClick={() => status("encerrada")} className={botao}>{l.status === "interesse" ? "Descartar" : "Encerrar"}</button>}
      </div>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{erro}</p>}
    </li>
  );
}

function FormLoja({ loja, fechar }: { loja?: LojaAdmin; fechar: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({
    nome: loja?.nome ?? "", responsavel: loja?.responsavel ?? "", telefone: formatarTelefone(loja?.telefone), email: loja?.email ?? "", ramo: loja?.ramo ?? "",
    endereco: loja?.endereco ?? "", descricao: loja?.descricao ?? "", oferta: loja?.oferta ?? "", preco: String((loja?.precoCentavos ?? OFERTA_LOJA.precoLancamentoCentavos) / 100).replace(".", ","),
  });
  const [regioes, setRegioes] = useState(loja?.regioes ?? []);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const campo = (k: keyof typeof f, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-semibold">
      {rotulo}
      <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} className={`${estiloCampo} mt-1`} />
    </label>
  );
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const precoCentavos = Math.round(Number(f.preco.replace(/\./g, "").replace(",", ".")) * 100);
    if (!regioes.length) return setErro("Escolha pelo menos uma região.");
    if (!(precoCentavos >= 100)) return setErro("Confira o preço.");
    setEnviando(true);
    setErro("");
    const { preco: _preco, ...resto } = f;
    const r = await enviar("/api/admin/lojas", { acao: "salvar", id: loja?.id, dados: { ...resto, regioes, precoCentavos } });
    setEnviando(false);
    if (!r.ok) return setErro(r.erro);
    fechar();
    router.refresh();
  }
  return (
    <form onSubmit={salvar} className="mt-4 space-y-3 rounded-2xl bg-nevoa p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {campo("nome", "Nome da loja", { required: true, maxLength: 60 })}
        <label className="block text-sm font-semibold">
          Ramo
          <select required value={f.ramo} onChange={(e) => setF({ ...f, ramo: e.target.value })} className={`${estiloCampo} mt-1`}>
            <option value="">Escolha</option>
            {ramos.map((r) => <option key={r.slug} value={r.slug}>{r.nome}</option>)}
          </select>
        </label>
        {campo("responsavel", "Responsável", { maxLength: 60 })}
        {campo("telefone", "WhatsApp", { required: true, inputMode: "tel" })}
        {campo("email", "E-mail (para o aviso de fim)", { type: "email", maxLength: 120 })}
        {campo("preco", "Preço por mês (R$)", { required: true, inputMode: "decimal" })}
      </div>
      {campo("endereco", "Endereço", { maxLength: 140 })}
      {campo("descricao", "Frase sobre a loja", { maxLength: 240 })}
      {campo("oferta", "Oferta para profissionais", { maxLength: 120, placeholder: "Ex.: 10% de desconto para profissional do NaRota" })}
      <fieldset className="rounded-2xl bg-white p-3">
        <legend className="sr-only">Regiões</legend>
        <p className="text-sm font-semibold">Regiões (até {OFERTA_LOJA.maxRegioes})</p>
        <EscolherRegioes valor={regioes} mudar={setRegioes} maximo={OFERTA_LOJA.maxRegioes} />
      </fieldset>
      {erro && <p role="alert" className="text-sm font-semibold text-red-700">{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <button disabled={enviando} className={estiloBotaoEscuro}>{enviando ? "Salvando…" : "Salvar"}</button>
        <button type="button" onClick={fechar} className={estiloBotaoClaro}>Cancelar</button>
      </div>
    </form>
  );
}
