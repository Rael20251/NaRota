import Link from "next/link";
import { cookies } from "next/headers";
import { Heart } from "lucide-react";
import { BarraInferior } from "./BarraInferior";
import { Letreiro } from "./Letreiro";
import { Logo } from "./Logo";
import { Palavras } from "./movimento/Palavras";
import { MovimentoPagina } from "./movimento/MovimentoGlobal";

const links = [
  { href: "/buscar", t: "Buscar" },
  { href: "/procuro-trabalho", t: "Vagas" },
  { href: "/ofereco", t: "Anunciar" },
];

/** Só olha se existe o cookie do login (sem consultar o servidor de login a cada página). */
export async function estaLogado() {
  return (await cookies()).getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
}

/** Cabeçalho branco e fino, igual em todas as telas. */
export function Cabecalho({ logado, largura = "max-w-5xl", escuro = false }: { logado: boolean; largura?: string; escuro?: boolean }) {
  const passa = escuro ? "hover:bg-white/10 hover:text-white" : "hover:bg-nevoa hover:text-grafite";
  return (
    // Vidro fosco; ao rolar (html.rolou) a logo encolhe um pouco e a sombra aparece. Só transform/opacity: nada abaixo se mexe.
    <header className={`cabecalho sticky top-0 print:hidden z-30 border-b backdrop-blur-xl backdrop-saturate-150 ${escuro ? "border-white/10 bg-grafite/75 text-white" : "cabecalho-claro border-linha bg-white/80"}`}>
      <div className={`mx-auto flex ${largura} items-center justify-between gap-4 px-4 py-2.5 sm:py-3`}>
        <Link href="/" aria-label="NaRota, início" className="cabecalho-logo toque">
          <Logo claro={escuro} />
        </Link>
        <nav className={`flex items-center gap-1 text-sm font-semibold ${escuro ? "text-white/70" : "text-grafite/70"}`}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`hidden rounded-full px-3 py-2 sm:inline ${passa}`}>
              {l.t}
            </Link>
          ))}
          <Link href="/meus" aria-label="Profissionais salvos" title="Profissionais salvos" className={`hidden rounded-full p-2 sm:inline-flex ${passa}`}>
            <Heart aria-hidden="true" className="h-5 w-5" />
          </Link>
          <Link href={logado ? "/conta" : "/entrar"} className={`toque rounded-full px-4 py-2 ring-1 ${escuro ? "bg-limao text-grafite ring-limao hover:bg-white" : "text-grafite ring-linha hover:bg-nevoa"}`}>
            {logado ? "Minha conta" : "Entrar"}
          </Link>
        </nav>
      </div>
    </header>
  );
}

/** Moldura das telas internas: cabeçalho branco, título sobre um degradê limão bem claro, rodapé e barra do celular. */
/**
 * Só três larguras no site inteiro. O título e o conteúdo usam a MESMA coluna, então começam na mesma linha.
 * larga: listas e painéis · media: formulários longos e textos · estreita: formulários curtos e telas de aviso.
 */
export const LARGURAS = { larga: "max-w-5xl", media: "max-w-3xl", estreita: "max-w-xl" } as const;
export type Largura = keyof typeof LARGURAS;

export async function Pagina({
  titulo,
  sub,
  placa,
  children,
  coluna = "larga",
}: {
  titulo?: string;
  sub?: string;
  /** Desenho acima do título (ex.: o letreiro com o nome da profissão). */
  placa?: React.ReactNode;
  children: React.ReactNode;
  coluna?: Largura;
}) {
  const logado = await estaLogado();
  const largura = LARGURAS[coluna];
  return (
    <>
      <Cabecalho logado={logado} />
      <AvisoDemo />
      {titulo && (
        // Mesmo jeito do topo da tela inicial: fundo branco com brilho limão, título grande e centralizado.
        <div className="relative overflow-hidden" style={{ background: "radial-gradient(70% 90% at 50% 0%, #F1FBD3 0%, #FFFFFF 70%)" }}>
          <div className={`relative mx-auto ${largura} px-4 pb-6 pt-10 text-center sm:pb-8 sm:pt-16`}>
            {placa && <div data-cena className="mx-auto mb-7 w-full max-w-md sm:mb-9" aria-hidden="true">{placa}</div>}
            <h1 data-revela-texto data-agora className="titulo-pagina"><Palavras>{titulo}</Palavras></h1>
            {sub && <p data-revela data-agora className="mx-auto mt-3 max-w-2xl text-base text-grafite/60 sm:text-lg">{sub}</p>}
          </div>
        </div>
      )}
      <main id="conteudo" tabIndex={-1} className={`mx-auto ${largura} px-4 pb-24 pt-6 outline-none sm:pb-12`}>{children}</main>
      <Rodape />
      <BarraInferior logado={logado} />
      <MovimentoPagina />
    </>
  );
}

export function AvisoDemo() {
  // Com o banco configurado, o aviso some. A chave nunca chega ao navegador: este componente roda no servidor.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return (
    <div className="bg-limao-claro text-center text-xs font-semibold text-verde">
      <p className="mx-auto max-w-5xl px-4 py-1.5">Versão de demonstração: perfis, vagas e números são fictícios.</p>
    </div>
  );
}

export function Rodape() {
  const links = [
    { href: "/servicos", t: "Todos os serviços" },
    { href: "/profissionais", t: "Para profissionais" },
    { href: "/lojas", t: "Para lojas" },
    { href: "/destaque", t: "Destaque" },
    { href: "/motorista", t: "Motorista parceiro" },
    { href: "/ajuda", t: "Ajuda e contato" },
    { href: "/seguranca", t: "Segurança" },
    { href: "/termos", t: "Termos" },
    { href: "/privacidade", t: "Privacidade" },
  ];
  return (
    <footer className="relative mt-8 print:hidden overflow-hidden bg-grafite pb-24 text-white sm:pb-0">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 pt-12 sm:grid-cols-[1fr_auto]">
        <div data-revela>
          <p className="font-titulo text-2xl font-extrabold leading-tight sm:text-3xl">
            Quem resolve aí <span className="text-limao">na sua região.</span>
          </p>
          <p className="mt-2 text-sm text-white/60">Brasília, DF e Entorno · sem taxa por contato</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm text-white/60" data-revela-grupo>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="group inline-flex items-center gap-1 hover:text-limao">
              <span className="h-px w-0 bg-limao transition-all duration-300 group-hover:w-3" aria-hidden="true" />
              {l.t}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mx-auto max-w-5xl px-4 pt-8 text-xs text-white/60">O NaRota não intermedeia pagamentos e não cobra por contato.</p>
      {/* O letreiro da marca, de ponta a ponta da coluna: acende quando a pessoa chega ao fim da página. */}
      <div data-cena className="pointer-events-none mx-auto max-w-5xl select-none px-4 pb-8 pt-8 sm:pb-12" aria-hidden="true">
        <Letreiro noEscuro acende className="block h-auto w-full" />
      </div>
    </footer>
  );
}
