import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { naRegiao } from "@/lib/catalogo";
import { FUNDADORES_POR_CIDADE, MESES_PRO_FUNDADOR } from "@/lib/fundadores";

/** Convite para quem trabalha na área e caiu numa busca vazia: abre o cadastro já com a profissão e a cidade. */
export function ConviteProfissional({ categoria, regiao }: { categoria?: string; regiao?: string }) {
  const q = new URLSearchParams({ ...(categoria ? { categoria } : {}), ...(regiao ? { regiao } : {}) }).toString();
  const temNome = categoria && categoria !== "outros";
  return (
    <Link href={`/ofereco${q ? `?${q}` : ""}`} className="toque group flex items-center gap-4 rounded-[28px] p-5 text-left ring-1 ring-linha transition-shadow hover:shadow-flutua" style={{ background: "radial-gradient(90% 140% at 100% 0%, #E6FB9E 0%, #F6F8F1 60%)" }}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-grafite text-limao">
        <Sparkles aria-hidden="true" className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-titulo font-bold leading-snug">
          {temNome ? "Essa é a sua profissão?" : "Faz algum serviço?"}
        </span>
        <span className="mt-0.5 block text-sm text-grafite/70">
          Anuncie grátis{regiao ? ` ${naRegiao(regiao)}` : ""}. Os {FUNDADORES_POR_CIDADE} primeiros de cada profissão e cidade ganham o selo Fundador e {MESES_PRO_FUNDADOR} meses de plano Pro.
        </span>
      </span>
      <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform group-hover:rotate-45" />
    </Link>
  );
}
