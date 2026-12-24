"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, House, Search, UserRound } from "lucide-react";

/** Navegação fixa no pé da tela do celular, ao alcance do polegar. A pílula limão desliza até a aba ativa. Some no computador. */
export function BarraInferior({ logado }: { logado: boolean }) {
  const caminho = usePathname() ?? "/";
  const itens = [
    { href: "/", t: "Início", Icone: House, ativo: caminho === "/" },
    { href: "/buscar", t: "Buscar", Icone: Search, ativo: caminho.startsWith("/buscar") || caminho.startsWith("/profissional") },
    { href: "/meus", t: "Salvos", Icone: Heart, ativo: caminho.startsWith("/meus") },
    { href: logado ? "/conta" : "/entrar", t: logado ? "Conta" : "Entrar", Icone: UserRound, ativo: caminho.startsWith("/conta") || caminho.startsWith("/entrar") },
  ];
  const indice = itens.findIndex((i) => i.ativo);
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-linha bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden print:hidden"
    >
      <ul className="relative mx-auto grid max-w-md grid-cols-4">
        {indice >= 0 && (
          <span
            aria-hidden="true"
            className="absolute top-2 h-7 w-14 rounded-full bg-limao transition-[left] duration-300 ease-mola"
            style={{ left: `calc(${indice * 25}% + (25% - 3.5rem) / 2)` }}
          />
        )}
        {itens.map(({ href, t, Icone, ativo }) => (
          <li key={t} className="relative">
            <Link
              href={href}
              // A tela inicial não tem tela de espera: vem inteira antes do toque.
              prefetch={href === "/" ? true : undefined}
              aria-current={ativo ? "page" : undefined}
              className={`toque flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${ativo ? "text-grafite" : "text-grafite/60"}`}
            >
              <span className="grid h-7 w-14 place-items-center">
                <Icone aria-hidden="true" className="h-5 w-5" strokeWidth={ativo ? 2.4 : 2} />
              </span>
              {t}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
