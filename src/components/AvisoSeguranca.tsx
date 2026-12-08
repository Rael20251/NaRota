import Link from "next/link";
import { dicaDaProfissao } from "@/lib/regras";

/** Lembrete curto de segurança nas páginas de perfil e de vaga. */
export function AvisoSeguranca({ para, categoria }: { para: "cliente" | "profissional"; categoria?: string }) {
  return (
    <div className="rounded-2xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
      <p className="font-bold">Dica de segurança</p>
      <p className="mt-1 text-grafite/80">
        {para === "cliente"
          ? categoria
            ? dicaDaProfissao(categoria)
            : "Nunca pague tudo adiantado e combine o preço por escrito no WhatsApp antes do serviço."
          : "Desconfie de quem pede dinheiro para liberar a vaga, uniforme ou cadastro. Vaga de verdade não cobra de quem trabalha."}{" "}
        <Link href="/seguranca" className="font-semibold underline underline-offset-4">Mais dicas</Link>
      </p>
    </div>
  );
}
