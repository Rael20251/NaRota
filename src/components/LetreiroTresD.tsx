"use client";

import { useEffect, useRef, useState } from "react";
import { LetreiroAnimado } from "@/components/LetreiroAnimado";

/**
 * O letreiro da marca como um objeto 3D: a placa de destino do ônibus, com luz, reflexo e sombra.
 * Cai na tela, gira devagar, segue o dedo/mouse e troca de profissão acendendo os pontos da esquerda para a direita.
 * Ao rolar a página, sai girando. Só visual: não tem clique nem texto para leitor de tela.
 * Sem WebGL, mostra o letreiro plano de sempre. Com "reduzir movimento", fica parado.
 */
export function LetreiroTresD({ profissoes, className = "" }: { profissoes: string[]; className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [plano, setPlano] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    let parar = () => {};
    let vivo = true;
    let demora: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      const teste = document.createElement("canvas");
      if (!teste.getContext("webgl2") && !teste.getContext("webgl")) {
        setPlano(true);
        return;
      }
      // Economia de dados ligada ou rede 2G: fica o letreiro plano, sem baixar o 3D.
      const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (rede?.saveData || /2g$/.test(rede?.effectiveType ?? "")) {
        setPlano(true);
        return;
      }
      // Internet lenta: mostra o letreiro plano enquanto o 3D não chega, para o topo não ficar vazio.
      demora = setTimeout(() => setPlano(true), 1800);
      // Primeiro a página responde ao toque; o 3D vem quando o navegador estiver livre.
      await new Promise<void>((ok) => (document.readyState === "complete" ? ok() : addEventListener("load", () => ok(), { once: true })));
      await new Promise<void>((ok) => ("requestIdleCallback" in window ? requestIdleCallback(() => ok(), { timeout: 1000 }) : setTimeout(ok, 200)));
      if (!vivo) return;
      const { montarLetreiro } = await import("./letreiro3d");
      if (!vivo) return;
      parar = montarLetreiro(el, profissoes, () => {
        clearTimeout(demora);
        setPlano(false);
      });
    })().catch(() => setPlano(true));

    return () => {
      vivo = false;
      clearTimeout(demora);
      parar();
    };
  }, [profissoes]);

  return (
    <div ref={caixa} className={`relative ${className}`} aria-hidden="true">
      {plano && (
        <div className="absolute inset-0 grid animate-entra place-items-center px-4">
          <LetreiroAnimado profissoes={profissoes} className="block h-auto w-full max-w-md" />
        </div>
      )}
    </div>
  );
}
