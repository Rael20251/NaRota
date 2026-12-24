import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { nomeRegiao } from "@/lib/catalogo";
import { DIAS_DESTAQUE_FUNDADOR, FUNDADORES_POR_CIDADE } from "@/lib/fundadores";

/** Convite para quem trabalha na área e caiu numa busca vazia: abre o cadastro já com a profissão e a cidade. */
export function ConviteProfissional({ categoria, regiao }: { categoria?: string; regiao?: string }) {
  const q = new URLSearchParams({ ...(categoria ? { categoria } : {}), ...(regiao ? { regiao } : {}) }).toString();
  const temNome = categoria && categoria !== "outros";
  return (
    <Link href={`/ofereco${q ? `?${q}` : ""}`} className="toque group flex items-center gap-4 rounded-[28px] bg-grafite p-5 text-left text-white">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-limao text-grafite">
        <Sparkles aria-hidden="true" className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-titulo font-bold leading-snug">
          {temNome ? "Essa é a sua profissão?" : "Faz algum serviço?"}
        </span>
        <span className="mt-0.5 block text-sm text-white/70">
          Anuncie grátis{regiao ? ` em ${nomeRegiao(regiao)}` : ""}. Os {FUNDADORES_POR_CIDADE} primeiros de cada profissão e cidade ganham o selo Fundador e {DIAS_DESTAQUE_FUNDADOR} dias no topo da busca.
        </span>
      </span>
      <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-limao transition-transform group-hover:rotate-45" />
    </Link>
  );
}
