import { Letreiro } from "./Letreiro";

type Props = { claro?: boolean; className?: string };

/** Logo NaRota: o letreiro de pontos com NAROTA aceso. `claro` = está sobre fundo escuro. */
export function Logo({ claro = true, className = "" }: Props) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <Letreiro noEscuro={claro} className="h-8 w-auto sm:h-9" />
      <span className="sr-only">NaRota</span>
    </span>
  );
}
