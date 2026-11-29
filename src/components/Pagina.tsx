import Link from "next/link";
import { cookies } from "next/headers";
import { Heart } from "lucide-react";
import { BarraInferior } from "./BarraInferior";
import { Logo } from "./Logo";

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
export function Cabecalho({ logado, largura = "max-w-5xl" }: { logado: boolean; largura?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-linha bg-white/90 backdrop-blur">
      <div className={`mx-auto flex ${largura} items-center justify-between gap-4 px-4 py-3`}>
        <Link href="/" aria-label="NaRota, início" className="toque">
          <Logo claro={false} />
        </Link>
        <nav className="flex items-center gap-1 text-sm font-semibold text-grafite/70">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hidden rounded-full px-3 py-2 hover:bg-nevoa hover:text-grafite sm:inline">
              {l.t}
            </Link>
          ))}
          <Link href="/meus" aria-label="Profissionais salvos" title="Profissionais salvos" className="hidden rounded-full p-2 hover:bg-nevoa hover:text-grafite sm:inline-flex">
            <Heart aria-hidden="true" className="h-5 w-5" />
          </Link>
          <Link href={logado ? "/conta" : "/entrar"} className="toque rounded-full px-4 py-2 text-grafite ring-1 ring-linha hover:bg-nevoa">
            {logado ? "Minha conta" : "Entrar"}
          </Link>
        </nav>
      </div>
    </header>
  );
}

/** Moldura das telas internas: cabeçalho branco, título sobre um degradê limão bem claro, rodapé e barra do celular. */
export async function Pagina({
  titulo,
  sub,
  children,
  largura = "max-w-5xl",
}: {
  titulo?: string;
  sub?: string;
  children: React.ReactNode;
  largura?: string;
}) {
  const logado = await estaLogado();
  return (
    <>
      <Cabecalho logado={logado} largura={largura} />
      <AvisoDemo />
      {titulo && (
        <div className="bg-gradient-to-b from-limao-claro to-white">
          <div className={`mx-auto ${largura} px-4 pb-2 pt-8 sm:pt-10`}>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{titulo}</h1>
            {sub && <p className="mt-2 max-w-2xl text-grafite/60">{sub}</p>}
          </div>
        </div>
      )}
      <main className={`mx-auto ${largura} px-4 pb-24 pt-6 sm:pb-12`}>{children}</main>
      <Rodape />
      <BarraInferior logado={logado} />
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
  return (
    <footer className="mt-8 bg-nevoa pb-20 sm:pb-0">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-grafite/60 sm:flex-row sm:items-center sm:justify-between">
        <span>NaRota · Brasília, DF e Entorno</span>
        <nav className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/destaque" className="hover:text-grafite">Destaque</Link>
          <Link href="/motorista" className="hover:text-grafite">Motorista parceiro</Link>
          <Link href="/ajuda" className="hover:text-grafite">Ajuda e contato</Link>
          <Link href="/seguranca" className="hover:text-grafite">Segurança</Link>
          <Link href="/termos" className="hover:text-grafite">Termos</Link>
          <Link href="/privacidade" className="hover:text-grafite">Privacidade</Link>
        </nav>
      </div>
      <p className="mx-auto max-w-5xl px-4 pb-6 text-xs text-grafite/50">
        O NaRota não intermedeia pagamentos e não cobra por contato.
      </p>
    </footer>
  );
}
