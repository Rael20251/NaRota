import Link from "next/link";
import { cookies } from "next/headers";
import { Logo } from "./Logo";

const links = [
  { href: "/buscar", t: "Buscar" },
  { href: "/procuro-trabalho", t: "Vagas" },
  { href: "/ofereco", t: "Anunciar" },
];

/** Moldura das telas internas: barra escura com logo, título e rodapé. */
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
  // Só olha se existe o cookie do login (sem consultar o servidor de login a cada página).
  const logado = (await cookies()).getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  return (
    <>
      <header className="bg-grafite text-white">
        <div className={`mx-auto ${largura} px-4`}>
          <div className="flex items-center justify-between gap-4 py-4">
            <Link href="/" aria-label="NaRota, início">
              <Logo />
            </Link>
            <nav className="flex items-center gap-4 text-sm font-semibold text-white/80">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hidden hover:text-limao sm:inline">
                  {l.t}
                </Link>
              ))}
              <Link href="/buscar" className="hover:text-limao sm:hidden">Buscar</Link>
              <Link href="/meus" aria-label="Meus profissionais" title="Meus profissionais" className="hover:text-limao">♡</Link>
              <Link href={logado ? "/conta" : "/entrar"} className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/20">
                {logado ? "Minha conta" : "Entrar"}
              </Link>
            </nav>
          </div>
          {titulo && (
            <div className="pb-8 pt-4">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{titulo}</h1>
              {sub && <p className="mt-2 max-w-2xl text-white/70">{sub}</p>}
            </div>
          )}
        </div>
      </header>
      <AvisoDemo />
      <main className={`mx-auto ${largura} px-4 py-8`}>{children}</main>
      <Rodape />
    </>
  );
}

export function AvisoDemo() {
  // Com o banco configurado, o aviso some. A chave nunca chega ao navegador: este componente roda no servidor.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return (
    <div className="bg-limao/30 text-center text-xs font-semibold text-grafite/80">
      <p className="mx-auto max-w-5xl px-4 py-1.5">Versão de demonstração: perfis, vagas e números são fictícios.</p>
    </div>
  );
}

export function Rodape() {
  return (
    <footer className="border-t border-black/5">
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
