import Link from "next/link";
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
      <span className="text-grafite/20">{"★".repeat(5 - cheias)}</span>
    </span>
  );
}

export function Selo({ nivel }: { nivel: number }) {
  const n = niveisVerificacao[nivel];
  const cor =
    nivel >= 2 ? "bg-grafite text-limao" : nivel === 1 ? "bg-grafite/10 text-grafite" : "bg-black/5 text-grafite/60";
  return (
    <span title={n.texto} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${cor}`}>
      {nivel >= 1 && <span aria-hidden="true">✓</span>}
      {n.nome}
    </span>
  );
}

export function Etiqueta({ children, escura }: { children: React.ReactNode; escura?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${
        escura ? "bg-grafite text-limao" : "bg-limao text-grafite"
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
      className={`block rounded-2xl bg-white p-5 ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${
        emDestaque(p) ? "ring-2 ring-limao" : "ring-black/5"
      }`}
    >
      <div className="flex items-start gap-4">
        <Avatar nome={p.nome} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold">{p.nome}</span>
            {emDestaque(p) && <Etiqueta>Patrocinado</Etiqueta>}
          </div>
          <p className="text-sm text-grafite/70">{p.titulo}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {media ? (
              <span className="flex items-center gap-1">
                <Estrelas nota={media} tamanho="text-sm" />
                <b>{media.toFixed(1)}</b>
                <span className="text-grafite/50">({p.avaliacoes.length})</span>
              </span>
            ) : (
              <span className="text-grafite/50">Novo no NaRota</span>
            )}
            <span className="text-grafite/50">·</span>
            <span>{p.regioes.map(nomeRegiao).join(", ")}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Selo nivel={p.verificacao} />
            {p.comparecimento && (
              <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold">
                Compareceu {p.comparecimento.foi} de {p.comparecimento.total}
              </span>
            )}
          </div>
          <p className="mt-3 font-semibold">{faixaPreco(p)}</p>
        </div>
      </div>
    </Link>
  );
}

export function CartaoOportunidade({ o }: { o: Oportunidade }) {
  return (
    <Link
      href={`/oportunidade/${o.id}`}
      className={`block rounded-2xl bg-white p-5 ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${
        o.destaque ? "ring-2 ring-limao" : "ring-black/5"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold">{o.titulo}</span>
            {o.destaque && <Etiqueta>Patrocinado</Etiqueta>}
          </div>
          <p className="text-sm text-grafite/70">
            {o.contratante} · {nomeRegiao(o.regiao)}
          </p>
          <p className="mt-2 text-sm">{o.quando}</p>
          <p className="mt-1 text-xs text-grafite/50">
            {nomeTipo(o.tipo)} · {nomeCategoria(o.categoria)}
          </p>
        </div>
        {o.remuneracao && (
          <div className="shrink-0 text-right">
            <p className="text-xl font-extrabold">{reais(o.remuneracao)}</p>
            <p className="text-xs text-grafite/60">{o.unidade}</p>
          </div>
        )}
      </div>
    </Link>
  );
}

export function Avatar({ nome, grande }: { nome: string; grande?: boolean }) {
  const iniciais = nome
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-grafite font-extrabold text-limao ${
        grande ? "h-20 w-20 text-2xl" : "h-12 w-12"
      }`}
    >
      {iniciais}
    </span>
  );
}

export function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-5 ring-1 ring-black/5 sm:p-6 ${className}`}>{children}</section>;
}

export const estiloCampo =
  "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-base outline-none focus:border-grafite focus:ring-2 focus:ring-limao";

export const estiloBotao =
  "inline-flex items-center justify-center gap-2 rounded-full bg-limao px-5 py-3 font-bold text-grafite transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50";

export const estiloBotaoEscuro =
  "inline-flex items-center justify-center gap-2 rounded-full bg-grafite px-5 py-3 font-bold text-white transition hover:bg-grafite-800 disabled:cursor-not-allowed disabled:opacity-50";

export const estiloBotaoClaro =
  "inline-flex items-center justify-center gap-2 rounded-full bg-black/5 px-5 py-3 font-bold text-grafite transition hover:bg-black/10";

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
