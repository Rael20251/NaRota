"use client";

import { useEffect, useMemo, useState } from "react";
import { CORES, centralizar, colunasNome, colunasProfissao } from "@/lib/letreiro";

const PAD = 2;
const PASSOS = 9; // 7 linhas + 1 vazia + chegada
const PASSO_MS = 45;

/**
 * Letreiro que troca de texto como o do ônibus: NAROTA, depois "> DIARISTA", "> PEDREIRO"…
 * O texto sobe linha por linha. Com "reduzir movimento", fica parado no nome.
 */
export function LetreiroAnimado({ profissoes, className = "" }: { profissoes: string[]; className?: string }) {
  const telas = useMemo(() => {
    const brutas = [colunasNome(), ...profissoes.map(colunasProfissao)];
    const largura = Math.max(...brutas.map((c) => c.length));
    return brutas.map((c) => centralizar(c, largura));
  }, [profissoes]);
  const largura = telas[0].length;
  const [atual, setAtual] = useState(0);
  const [passo, setPasso] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vivo = true;
    let t: ReturnType<typeof setTimeout>;
    let i = 0;
    const segurar = () => {
      t = setTimeout(trocar, i === 0 ? 2200 : 1500);
    };
    const trocar = () => {
      let s = 0;
      const sobe = () => {
        if (!vivo) return;
        s++;
        if (s < PASSOS) {
          setPasso(s);
          t = setTimeout(sobe, PASSO_MS);
        } else {
          i = (i + 1) % telas.length;
          setAtual(i);
          setPasso(0);
          segurar();
        }
      };
      sobe();
    };
    segurar();
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [telas]);

  const de = telas[atual];
  const para = telas[(atual + 1) % telas.length];
  const W = largura + PAD * 2;
  const H = 7 + PAD * 2;
  const ponto = (x: number, y: number) => {
    const r = y + passo; // linha de origem: texto atual, uma linha vazia, depois o próximo
    if (r < 7) return de[x].bits[r] ? de[x].cor : null;
    if (r === 7) return null;
    return para[x].bits[r - 8] ? para[x].cor : null;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="NaRota: diaristas, pedreiros, pintores e outros profissionais perto de você">
      <rect width={W} height={H} rx="1.6" fill={CORES.caixa} />
      <rect x=".2" y=".2" width={W - 0.4} height={H - 0.4} rx="1.45" fill="none" stroke={CORES.bordaEscuro} strokeWidth=".16" />
      {Array.from({ length: largura }, (_, x) =>
        Array.from({ length: 7 }, (_, y) => {
          const cor = ponto(x, y);
          return <circle key={`${x}-${y}`} cx={PAD + x + 0.5} cy={PAD + y + 0.5} r=".37" fill={cor ?? CORES.apagado} />;
        }),
      )}
    </svg>
  );
}
