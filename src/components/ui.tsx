import Link from "next/link";
import { BadgeCheck, ChevronRight, Phone } from "lucide-react";
import { IconeProfissao } from "./Profissao";
import {
  type Oportunidade,
  type Perfil,
  emDestaque,
  faixaPreco,
  mediaNotas,
  niveisVerificacao,
  nomeCategoria,
  nomeRegiao,
  reais,
} from "@/lib/dados";
import { nomeTipo } from "@/lib/quando";

export function Estrelas({ nota, tamanho = "text-base" }: { nota: number; tamanho?: string }) {
  const cheias = Math.round(nota);
  return (
    <span className={`${tamanho} tracking-tight`} aria-label={`${nota.toFixed(1)} de 5 estrelas`}>
      <span className="text-amber-500">{"★".repeat(cheias)}</span>
      <span className="text-grafite/15">{"★".repeat(5 - cheias)}</span>
    </span>
  );
}

/** Selo de verificação: um só estilo, texto verde com ícone. Sem verificação, não mostra nada chamativo. */
export function Selo({ nivel }: { nivel: number }) {
  const n = niveisVerificacao[nivel];
  if (nivel === 0) return <span className="text-xs text-grafite/60">{n.nome}</span>;
  const Icone = nivel >= 2 ? BadgeCheck : Phone;
  return (
    <span title={n.texto} className="inline-flex items-center gap-1 text-xs font-semibold text-verde">
      <Icone aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
      {n.nome}
    </span>
  );
}

/** Etiqueta pequena (ex.: "Destaque"). */
export function Etiqueta({ children, escura }: { children: React.ReactNode; escura?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
        escura ? "bg-grafite text-limao" : "bg-limao-claro text-verde"
      }`}
    >
      {children}
    </span>
  );
}

export function CartaoPerfil({ p }: { p: Perfil }) {
  const media = mediaNotas(p);
  return (
    <Link
      href={`/profissional/${p.id}`}
      className="cartao-profissao toque group relative flex w-full min-w-0 gap-4 rounded-3xl bg-white p-4 shadow-leve transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-flutua active:scale-[.98]"
    >
      <Avatar nome={p.nome} foto={p.fotos?.[0]} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-titulo text-base font-bold">{p.nome}</span>
          {emDestaque(p) && <Etiqueta>Destaque</Etiqueta>}
          {p.fundador && <Etiqueta escura>Fundador</Etiqueta>}
          {p.pausado && <span className="text-xs font-semibold text-grafite/60">Em pausa</span>}
        </div>
        <p className="truncate text-sm text-grafite/60">{p.titulo}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {media ? (
            <span className="flex items-center gap-1">
              <span className="text-amber-500" aria-hidden="true">★</span>
              <b>{media.toFixed(1).replace(".", ",")}</b>
              <span className="text-grafite/60">({p.avaliacoes.length})</span>
            </span>
          ) : (
            <span className="text-grafite/60">Novo no NaRota</span>
          )}
          <Selo nivel={p.verificacao} />
        </div>
        <p className="mt-1 truncate text-xs text-grafite/60">{p.regioes.map(nomeRegiao).join(", ")}</p>
        <p className="mt-1.5 font-semibold">{faixaPreco(p)}</p>
      </div>
      <ChevronRight aria-hidden="true" className="mt-1 hidden h-5 w-5 shrink-0 text-grafite/30 transition group-hover:translate-x-0.5 sm:block" />
    </Link>
  );
}

export function CartaoOportunidade({ o }: { o: Oportunidade }) {
  return (
    <Link
      href={`/oportunidade/${o.id}`}
      className="cartao-profissao toque relative flex items-start gap-4 rounded-3xl bg-white p-4 shadow-leve transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-flutua active:scale-[.98]"
    >
      <IconeProfissao slug={o.categoria} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-titulo text-base font-bold">{o.titulo}</span>
          {o.destaque && <Etiqueta>Destaque</Etiqueta>}
        </div>
        <p className="text-sm text-grafite/60">
          {o.contratante} · {nomeRegiao(o.regiao)}
        </p>
        <p className="mt-1.5 text-sm">{o.quando}</p>
        <p className="mt-1 text-xs text-grafite/60">
          {nomeTipo(o.tipo)} · {nomeCategoria(o.categoria)}
        </p>
      </div>
      {o.remuneracao && (
        <div className="shrink-0 text-right">
          <p className="font-titulo text-lg font-extrabold">{reais(o.remuneracao)}</p>
          <p className="text-xs text-grafite/60">{o.unidade}</p>
        </div>
      )}
    </Link>
  );
}

const tonsAvatar = ["#E6F5BE", "#DCEBFA", "#FCE6D6", "#FFE1D9", "#DDF3EC", "#F4EADF", "#FBE3EA", "#E0F2F7"];

/** Foto da pessoa (ou do trabalho) ou, sem foto, as iniciais num tom claro que é sempre o mesmo para o mesmo nome. */
export function Avatar({ nome, grande, foto }: { nome: string; grande?: boolean; foto?: string }) {
  const iniciais = nome
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  const tom = tonsAvatar[[...nome].reduce((a, c) => a + c.charCodeAt(0), 0) % tonsAvatar.length];
  const tamanho = grande ? "h-24 w-24 rounded-[28px] text-3xl" : "h-16 w-16 rounded-2xl text-xl";
  if (foto) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={foto} alt="" width={grande ? 96 : 64} height={grande ? 96 : 64} decoding="async" className={`${tamanho} shrink-0 object-cover`} loading="lazy" />;
  }
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center font-titulo font-extrabold text-grafite/70 ${tamanho}`} style={{ background: tom }}>
      {iniciais}
    </span>
  );
}

/** Bloco de conteúdo: fundo branco e sombra leve, sem borda. */
export function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 shadow-leve sm:p-6 ${className}`}>{children}</section>;
}

export const estiloCampo =
  "w-full rounded-2xl border border-linha bg-white px-4 py-3 text-base font-normal outline-none transition placeholder:text-grafite/40 focus:border-grafite focus:ring-4 focus:ring-limao/40";

export const estiloBotao =
  "toque inline-flex items-center justify-center gap-2 rounded-full bg-limao px-6 py-3 font-bold text-grafite shadow-leve transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

export const estiloBotaoEscuro =
  "toque inline-flex items-center justify-center gap-2 rounded-full bg-grafite px-6 py-3 font-bold text-white transition hover:bg-grafite-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

export const estiloBotaoClaro =
  "toque inline-flex items-center justify-center gap-2 rounded-full bg-nevoa px-6 py-3 font-bold text-grafite transition hover:bg-linha";

/** Pílula de filtro ou opção (cidade, dia, serviço). */
export const estiloPilula = (ativa: boolean) =>
  `toque inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-colors ${
    ativa ? "bg-limao-claro text-grafite ring-2 ring-limao-escuro" : "bg-white text-grafite ring-linha hover:ring-grafite/40"
  }`;

/** Campo escondido que só robôs preenchem (anti-spam). Quem usa o site nunca vê. */
export function CampoIsca({ ref }: { ref: React.Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      name="site"
      type="text"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      className="pointer-events-none absolute -left-[9999px] h-px w-px opacity-0"
    />
  );
}

/** Ao lado de um botão que ainda não libera: diz o que falta preencher. Some quando está tudo certo. */
export function Falta({ itens }: { itens: (string | false)[] }) {
  const falta = itens.filter(Boolean) as string[];
  if (!falta.length) return null;
  const lista = falta.length > 1 ? `${falta.slice(0, -1).join(", ")} e ${falta.at(-1)}` : falta[0];
  return <p className="mt-2 text-sm text-grafite/60">Falta: {lista}.</p>;
}
