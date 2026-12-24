import type { CSSProperties } from "react";
import { CORES, type Coluna, centralizar, colunasNome, colunasTexto, tracoFundo, tracos } from "@/lib/letreiro";

const PAD = 2;
const PONTO = 0.74;

/** Caixa do painel com os pontos apagados. O que vai aceso entra como filho. */
function Painel({ largura, noEscuro, className, titulo, children }: { largura: number; noEscuro?: boolean; className?: string; titulo?: string; children: React.ReactNode }) {
  const W = largura + PAD * 2;
  const H = 7 + PAD * 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <rect width={W} height={H} rx="1.6" fill={CORES.caixa} />
      <rect x=".2" y=".2" width={W - 0.4} height={H - 0.4} rx="1.45" fill="none" stroke={noEscuro ? CORES.bordaEscuro : CORES.borda} strokeWidth=".16" />
      <path d={tracoFundo(largura)} stroke={CORES.apagado} strokeWidth={PONTO} strokeLinecap="round" strokeDasharray="0 1" fill="none" />
      {children}
    </svg>
  );
}

function Acesos({ colunas }: { colunas: Coluna[] }) {
  return tracos(colunas, PAD).map(({ cor, d }) => <path key={cor} d={d} stroke={cor} strokeWidth={PONTO} strokeLinecap="round" fill="none" />);
}

type Props = {
  colunas?: Coluna[];
  /** Fundo escuro em volta: a borda fica um pouco mais clara. */
  noEscuro?: boolean;
  className?: string;
  titulo?: string;
  /** Acende da esquerda para a direita quando aparece na tela (precisa estar dentro de um data-cena). */
  acende?: boolean;
};

/** Letreiro de pontos em SVG (funciona no servidor, sem JavaScript). Sem colunas, mostra o nome NAROTA. */
export function Letreiro({ colunas = colunasNome(), noEscuro = false, className = "", titulo, acende = false }: Props) {
  return (
    <Painel largura={colunas.length} noEscuro={noEscuro} className={className} titulo={titulo}>
      <g className={acende ? "letreiro-acende" : undefined}><Acesos colunas={colunas} /></g>
    </Painel>
  );
}

/**
 * Letreiro que troca entre quatro textos, linha por linha, como o do ônibus. Só CSS (globals.css, .letreiro-troca).
 * Com "reduzir movimento", fica parado no primeiro.
 */
export function LetreiroTroca({ textos, className = "", titulo }: { textos: [string, string, string, string]; className?: string; titulo?: string }) {
  const brutas = textos.map((t) => colunasTexto(t));
  const largura = Math.max(...brutas.map((c) => c.length));
  return (
    <Painel largura={largura} className={className} titulo={titulo}>
      {/* A janela corta o que sobe e o que ainda vai subir. */}
      <svg x="0" y={PAD} width={largura + PAD * 2} height="7" viewBox={`0 ${PAD} ${largura + PAD * 2} 7`} overflow="hidden">
        {brutas.map((c, i) => (
          <g key={textos[i]} className="letreiro-troca" style={{ "--i": i } as CSSProperties}><Acesos colunas={centralizar(c, largura)} /></g>
        ))}
      </svg>
    </Painel>
  );
}
