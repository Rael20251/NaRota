import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Pagina } from "@/components/Pagina";
import { IconeProfissao } from "@/components/Profissao";
import { nomeCategoria } from "@/lib/catalogo";
import { profissoesComPagina } from "@/lib/paginaServico";
import { servicosSugeridos } from "@/lib/servicos";

export const metadata = {
  title: "Todos os serviços · NaRota",
  description: "Diarista, eletricista, encanador, pintor e outras profissões no DF e no Entorno. Veja o que cada uma faz e peça orçamento de graça.",
};

const lista = [...profissoesComPagina].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

export default function Servicos() {
  return (
    <Pagina titulo="Todos os serviços" sub="Escolha a profissão, veja o que ela faz e peça orçamento de graça.">
      <ul data-holofote className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((c) => (
          <li key={c.slug}>
            <Link href={`/servicos/${c.slug}`} className="cartao-profissao toque group relative flex h-full items-center gap-4 rounded-3xl bg-white p-4 shadow-leve ring-1 ring-linha transition-shadow hover:shadow-flutua">
              <IconeProfissao slug={c.slug} />
              <span className="min-w-0 flex-1">
                <span className="block font-titulo font-bold leading-snug">{nomeCategoria(c.slug)}</span>
                <span className="block truncate text-sm text-grafite/60">{(servicosSugeridos[c.slug] ?? []).slice(0, 3).join(", ")}</span>
              </span>
              <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-grafite/30 transition-transform group-hover:rotate-45" />
            </Link>
          </li>
        ))}
      </ul>
    </Pagina>
  );
}
