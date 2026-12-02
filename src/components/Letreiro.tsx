import { CORES, type Coluna, colunasNome } from "@/lib/letreiro";

type Props = {
  colunas?: Coluna[];
  /** Fundo escuro em volta: a borda fica um pouco mais clara. */
  noEscuro?: boolean;
  className?: string;
  titulo?: string;
};

/** Letreiro de pontos em SVG (funciona no servidor). Sem colunas, mostra o nome NAROTA. */
export function Letreiro({ colunas = colunasNome(), noEscuro = false, className = "", titulo }: Props) {
  const pad = 2;
  const W = colunas.length + pad * 2;
  const H = 7 + pad * 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <rect width={W} height={H} rx="1.6" fill={CORES.caixa} />
      <rect x=".2" y=".2" width={W - 0.4} height={H - 0.4} rx="1.45" fill="none" stroke={noEscuro ? CORES.bordaEscuro : CORES.borda} strokeWidth=".16" />
      {colunas.map((c, x) =>
        c.bits.map((b, y) => <circle key={`${x}-${y}`} cx={pad + x + 0.5} cy={pad + y + 0.5} r=".37" fill={b ? c.cor : CORES.apagado} />),
      )}
    </svg>
  );
}
