import { categorias } from "@/lib/catalogo";
import { servicosSugeridos } from "@/lib/servicos";

export const ID_SUGESTOES = "sugestoes-busca";

const opcoes = [
  ...new Set(categorias.filter((c) => c.slug !== "outros").flatMap((c) => [c.nome.split(/ e | \(/)[0], ...(servicosSugeridos[c.slug] ?? []).slice(0, 3)])),
];

/** Profissões e serviços que o próprio navegador sugere enquanto a pessoa digita (`list` no campo). Sem JavaScript. */
export function SugestoesBusca() {
  return (
    <datalist id={ID_SUGESTOES}>
      {opcoes.map((o) => (
        <option key={o} value={o} />
      ))}
    </datalist>
  );
}
